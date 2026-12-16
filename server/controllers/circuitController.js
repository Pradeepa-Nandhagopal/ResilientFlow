

const breaker = require("../services/circuitBreaker");
const bulkhead = require("../services/bulkhead");
const Request = require("../models/Request");

// Get current circuit state
const getState = () => {
    if (breaker.opened) return "OPEN";
    if (breaker.halfOpen) return "HALF-OPEN";
    return "CLOSED";
};

// Save request history in MongoDB
const saveRequest = async (data) => {
    try {
        await Request.create(data);
    } catch (error) {
        console.error("Request history save failed:", error.message);
    }
};

// Execute inventory request
const executeRequest = async (req, res, next) => {
    const startTime = Date.now();

    try {
        const result = await bulkhead.execute(() => breaker.fire());

        const responseTime = Date.now() - startTime;
        const circuitState = getState();

        await saveRequest({
            endpoint: req.originalUrl,
            method: req.method,
            status: "SUCCESS",
            statusCode: 200,
            responseTime,
            circuitState,
            errorMessage: null
        });

        res.status(200).json({
            success: true,
            message: "Inventory request successful",
            circuitState,
            responseTime,
            data: result,
            bulkhead: bulkhead.getStats()
        });

    } catch (error) {
        const responseTime = Date.now() - startTime;
        const circuitState = getState();

        await saveRequest({
            endpoint: req.originalUrl,
            method: req.method,
            status: "FAILED",
            statusCode: 503,
            responseTime,
            circuitState,
            errorMessage: error.message
        });

        res.status(503).json({
            success: false,
            message: error.message,
            circuitState,
            responseTime,
            fallback: {
                inventory: "Inventory service temporarily unavailable"
            },
            bulkhead: bulkhead.getStats()
        });
    }
};

// Get circuit breaker status
const getCircuitStatus = (req, res) => {
    res.status(200).json({
        state: getState(),
        stats: breaker.stats,
        bulkhead: bulkhead.getStats(),
        simulation: breaker.getSimulationConfig()
    });
};

// Enable failure simulation
const enableFailure = (req, res) => {
    breaker.setFailureMode(true);

    res.status(200).json({
        success: true,
        message: "Failure simulation ENABLED",
        simulation: breaker.getSimulationConfig()
    });
};

// Disable failure simulation
const disableFailure = (req, res) => {
    breaker.setFailureMode(false);

    res.status(200).json({
        success: true,
        message: "Failure simulation DISABLED",
        simulation: breaker.getSimulationConfig()
    });
};

// Configure failure simulation
const configureSimulation = (req, res, next) => {
    try {
        const { enabled, failureRate, responseDelay } = req.body;

        breaker.configureSimulation({
            enabled,
            failureRate,
            responseDelay
        });

        res.status(200).json({
            success: true,
            message: "Simulation configuration updated",
            simulation: breaker.getSimulationConfig()
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    executeRequest,
    getCircuitStatus,
    enableFailure,
    disableFailure,
    configureSimulation
};
