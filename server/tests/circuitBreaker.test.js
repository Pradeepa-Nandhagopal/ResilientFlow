
const test = require("node:test");
const assert = require("node:assert/strict");

const CircuitBreaker = require("opossum");

test("Circuit breaker should execute a successful request", async () => {
    const service = async () => {
        return "Inventory service available";
    };

    const breaker = new CircuitBreaker(service, {
        timeout: 5000,
        errorThresholdPercentage: 50,
        resetTimeout: 10000,
        volumeThreshold: 5
    });

    const result = await breaker.fire();

    assert.equal(result, "Inventory service available");
    assert.equal(breaker.opened, false);

    breaker.shutdown();
});

test("Circuit breaker should open after repeated failures", async () => {
    const service = async () => {
        throw new Error("Inventory service unavailable");
    };

    const breaker = new CircuitBreaker(service, {
        timeout: 5000,
        errorThresholdPercentage: 50,
        resetTimeout: 30000,
        volumeThreshold: 5
    });

    for (let i = 0; i < 5; i++) {
        await assert.rejects(breaker.fire());
    }

    assert.equal(breaker.opened, true);

    breaker.shutdown();
});
