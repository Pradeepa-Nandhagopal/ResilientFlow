
const test = require("node:test");
const assert = require("node:assert/strict");

const bulkhead = require("../services/bulkhead");

test("Bulkhead should allow requests within concurrency limit", async () => {
    const result = await bulkhead.execute(async () => {
        return "Request successful";
    });

    assert.equal(result, "Request successful");
});

test("Bulkhead should allow only 5 concurrent requests", async () => {
    let releaseTasks;
    const taskGate = new Promise(resolve => {
        releaseTasks = resolve;
    });
    let activeTasks = 0;
    let peakActiveTasks = 0;
    let notifyFiveStarted;
    const fiveStarted = new Promise(resolve => {
        notifyFiveStarted = resolve;
    });

    const tasks = Array.from({ length: 7 }, (_, index) =>
        bulkhead.execute(async () => {
            activeTasks++;
            peakActiveTasks = Math.max(peakActiveTasks, activeTasks);
            if (peakActiveTasks === 5) notifyFiveStarted();

            try {
                await taskGate;
                return index;
            } finally {
                activeTasks--;
            }
        })
    );

    try {
        await fiveStarted;
        assert.equal(peakActiveTasks, 5);
        assert.equal(bulkhead.getStats().activeRequests, 5);
        assert.equal(bulkhead.getStats().waitingRequests, 2);
    } finally {
        releaseTasks();
    }

    const results = await Promise.all(tasks);
    const stats = bulkhead.getStats();

    assert.equal(results.length, 7);
    assert.equal(peakActiveTasks, 5);
    assert.equal(stats.peakActiveRequests, 5);
    assert.equal(stats.maxConcurrentCalls, 5);
    assert.equal(stats.waitingRequests, 0);
});

test("Bulkhead should remove timed-out requests from the waiting queue", async () => {
    let releaseTasks;
    const taskGate = new Promise(resolve => {
        releaseTasks = resolve;
    });
    const activeTasks = Array.from({ length: 5 }, () =>
        bulkhead.execute(() => taskGate)
    );
    let timedOutTaskRan = false;
    const queuedTask = bulkhead.execute(() => {
        timedOutTaskRan = true;
    });

    assert.equal(bulkhead.getStats().activeRequests, 5);
    assert.equal(bulkhead.getStats().waitingRequests, 1);

    try {
        await assert.rejects(
            queuedTask,
            /Bulkhead limit exceeded: wait time expired/
        );
        assert.equal(bulkhead.getStats().waitingRequests, 0);
    } finally {
        releaseTasks();
    }

    await Promise.all(activeTasks);
    assert.equal(timedOutTaskRan, false);
    assert.equal(
        await bulkhead.execute(() => "Fresh request successful"),
        "Fresh request successful"
    );
    assert.equal(bulkhead.getStats().waitingRequests, 0);
});

test("Bulkhead should release its slot when a task throws an error", async () => {
    await assert.rejects(
        bulkhead.execute(async () => {
            throw new Error("Inventory processing failed");
        }),
        /Inventory processing failed/
    );

    const stats = bulkhead.getStats();

    assert.equal(stats.activeRequests, 0);
    assert.equal(stats.waitingRequests, 0);

    const result = await bulkhead.execute(
        async () => "Fresh request successful"
    );

    assert.equal(result, "Fresh request successful");
    assert.equal(bulkhead.getStats().activeRequests, 0);
});
