

const CircuitBreaker = require("opossum");

let shouldFail = false;

// Simulated inventory service

async function inventoryService() {
    console.log("Failure mode:", shouldFail);

    await new Promise(resolve => setTimeout(resolve, 3000));

    if (shouldFail) {
        console.log("Inventory service: SIMULATED FAILURE");
        throw new Error("Inventory service unavailable");
    }

    console.log("Inventory service: SUCCESS");

    return {
        status: "SUCCESS",
        inventory: [
            { productId: 1, quantity: 20 },
            { productId: 2, quantity: 15 }
        ]
    };
}

// Circuit Breaker configuration
const options = {
    timeout: 5000,
    errorThresholdPercentage: 50,
    resetTimeout: 10000,
    volumeThreshold: 5,
    rollingCountTimeout: 60000,
    rollingCountBuckets: 10
};

// Create circuit breaker
const breaker = new CircuitBreaker(inventoryService, options);

// Debug Opossum events
breaker.on("fire", () => {
    console.log("OPOSSUM: Request received");
});

breaker.on("failure", (error) => {
    console.log("OPOSSUM: FAILURE EVENT:", error.message);
});

breaker.on("success", () => {
    console.log("OPOSSUM: SUCCESS EVENT");
});

breaker.on("reject", () => {
    console.log("OPOSSUM: REQUEST REJECTED");
});

// Enable or disable failure simulation
breaker.setFailureMode = (value) => {
    shouldFail = value;
};

breaker.getFailureMode = () => {
    return shouldFail;
};

// Circuit Breaker events
breaker.on("open", () => {
    console.log("CIRCUIT BREAKER: OPEN");
});

breaker.on("halfOpen", () => {
    console.log("CIRCUIT BREAKER: HALF-OPEN");
});

breaker.on("close", () => {
    console.log("CIRCUIT BREAKER: CLOSED");
});

module.exports = breaker;
