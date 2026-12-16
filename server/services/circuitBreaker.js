

const CircuitBreaker = require("opossum");

let failureEnabled = false;
let failureRate = 100;
let responseDelay = 3000;

// Simulated inventory service
async function inventoryService() {
    console.log("Failure simulation:", {
        enabled: failureEnabled,
        failureRate,
        responseDelay
    });

    await new Promise(resolve => setTimeout(resolve, responseDelay));

    if (
        failureEnabled &&
        Math.random() * 100 < failureRate
    ) {
        throw new Error("Inventory service unavailable");
    }

    return {
        status: "SUCCESS",
        inventory: [
            { productId: 1, quantity: 20 },
            { productId: 2, quantity: 15 }
        ]
    };
}

// Circuit breaker configuration
const options = {
    timeout: 5000,
    errorThresholdPercentage: 50,
    resetTimeout: 10000,
    volumeThreshold: 5,
    rollingCountTimeout: 60000,
    rollingCountBuckets: 10
};

const breaker = new CircuitBreaker(inventoryService, options);

// Existing event logging
breaker.on("fire", () => {
    console.log("OPOSSUM: Request received");
});

breaker.on("failure", error => {
    console.log("OPOSSUM: FAILURE EVENT:", error.message);
});

breaker.on("success", () => {
    console.log("OPOSSUM: SUCCESS EVENT");
});

breaker.on("reject", () => {
    console.log("OPOSSUM: REQUEST REJECTED");
});

breaker.on("open", () => {
    console.log("CIRCUIT BREAKER: OPEN");
});

breaker.on("halfOpen", () => {
    console.log("CIRCUIT BREAKER: HALF-OPEN");
});

breaker.on("close", () => {
    console.log("CIRCUIT BREAKER: CLOSED");
});

// Configure failure simulation
breaker.configureSimulation = ({ enabled, failureRate: rate, responseDelay: delay }) => {
    if (typeof enabled !== "boolean") {
        throw new TypeError("enabled must be a boolean");
    }

    if (
        rate !== undefined &&
        (!Number.isFinite(rate) || rate < 0 || rate > 100)
    ) {
        throw new RangeError("failureRate must be between 0 and 100");
    }

    if (
        delay !== undefined &&
        (!Number.isInteger(delay) || delay < 0 || delay > 4000)
    ) {
        throw new RangeError("responseDelay must be an integer between 0 and 4000");
    }

    failureEnabled = enabled;

    if (rate !== undefined) failureRate = rate;
    if (delay !== undefined) responseDelay = delay;
};

// Backward compatibility with existing API
breaker.setFailureMode = value => {
    breaker.configureSimulation({ enabled: value });
};

breaker.getFailureMode = () => failureEnabled;

breaker.getSimulationConfig = () => ({
    enabled: failureEnabled,
    failureRate,
    responseDelay
});

module.exports = breaker;
