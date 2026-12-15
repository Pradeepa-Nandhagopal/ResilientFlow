
const test = require("node:test");
const assert = require("node:assert/strict");

const bulkhead = require("../services/bulkhead");

test("Bulkhead should allow requests within concurrency limit", async () => {
    const result = await bulkhead.execute(async () => {
        return "Request successful";
    });

    assert.equal(result, "Request successful");
});

test("Bulkhead should not exceed 5 concurrent requests", async () => {
    const tasks = Array.from({ length: 10 }, () =>
        bulkhead.execute(async () => {
            await new Promise(resolve => setTimeout(resolve, 100));
            return true;
        })
    );

    const results = await Promise.all(tasks);
    const stats = bulkhead.getStats();

    assert.equal(results.length, 10);
    assert.ok(stats.peakActiveRequests <= 5);
    assert.equal(stats.maxConcurrentCalls, 5);
});
