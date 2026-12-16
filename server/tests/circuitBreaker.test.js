
const test = require("node:test");
const assert = require("node:assert/strict");

const CircuitBreaker = require("opossum");
const simulationBreaker = require("../services/circuitBreaker");

// Test 1: Successful circuit breaker request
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

    try {
        const result = await breaker.fire();

        assert.equal(result, "Inventory service available");
        assert.equal(breaker.opened, false);
    } finally {
        breaker.shutdown();
    }
});

// Test 2: Circuit breaker should open after repeated failures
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

    try {
        for (let i = 0; i < 5; i++) {
            await assert.rejects(breaker.fire());
        }

        assert.equal(breaker.opened, true);
    } finally {
        breaker.shutdown();
    }
});

// Test 3: Accept valid simulation configuration
test("Simulation should accept valid configuration", () => {
    simulationBreaker.configureSimulation({
        enabled: true,
        failureRate: 70,
        responseDelay: 1000
    });

    assert.deepEqual(
        simulationBreaker.getSimulationConfig(),
        {
            enabled: true,
            failureRate: 70,
            responseDelay: 1000
        }
    );

    simulationBreaker.configureSimulation({ enabled: false });
});

// Test 4: Reject invalid failure rate
test("Simulation should reject invalid failure rate", () => {
    assert.throws(
        () => simulationBreaker.configureSimulation({
            enabled: true,
            failureRate: 150
        }),
        /failureRate must be between 0 and 100/
    );
});

// Test 5: Reject invalid response delay
test("Simulation should reject invalid response delay", () => {
    assert.throws(
        () => simulationBreaker.configureSimulation({
            enabled: true,
            responseDelay: 6000
        }),
        /responseDelay must be an integer between 0 and 4000/
    );
});

// Test 6: Preserve backward-compatible failure controls
test("Simulation should preserve backward-compatible failure controls", () => {
    simulationBreaker.setFailureMode(true);

    assert.equal(simulationBreaker.getFailureMode(), true);

    simulationBreaker.setFailureMode(false);

    assert.equal(simulationBreaker.getFailureMode(), false);
});
