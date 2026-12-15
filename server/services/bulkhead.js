
const MAX_CONCURRENT_CALLS = 5;
const MAX_WAIT_TIME = 5000;

let activeRequests = 0;
let peakActiveRequests = 0;

const waitingRequests = [];

// Release an active request and allow the next waiting request
function createRelease() {
    let released = false;

    return () => {
        if (released) return;

        released = true;

        const next = waitingRequests.shift();

        if (next) {
            clearTimeout(next.timer);
            next.resolve(createRelease());
        } else {
            activeRequests--;
        }
    };
}

// Acquire permission to execute a request
function acquire() {
    if (activeRequests < MAX_CONCURRENT_CALLS) {
        activeRequests++;

        peakActiveRequests = Math.max(
            peakActiveRequests,
            activeRequests
        );

        return Promise.resolve(createRelease());
    }

    // Wait if all five slots are occupied
    return new Promise((resolve, reject) => {
        const request = {
            resolve,
            reject,
            timer: null
        };

        request.timer = setTimeout(() => {
            const index = waitingRequests.indexOf(request);

            if (index !== -1) {
                waitingRequests.splice(index, 1);

                reject(
                    new Error(
                        "Bulkhead limit exceeded: wait time expired"
                    )
                );
            }
        }, MAX_WAIT_TIME);

        waitingRequests.push(request);
    });
}

// Execute a task within the Bulkhead limit
async function execute(task) {
    const release = await acquire();

    try {
        return await task();
    } finally {
        release();
    }
}

// Get current Bulkhead statistics
function getStats() {
    return {
        activeRequests,
        peakActiveRequests,
        waitingRequests: waitingRequests.length,
        maxConcurrentCalls: MAX_CONCURRENT_CALLS,
        maxWaitTime: MAX_WAIT_TIME
    };
}

module.exports = {
    execute,
    getStats
};
