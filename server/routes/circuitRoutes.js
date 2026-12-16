
const express = require("express");

const parseNonJsonBody = express.raw({
    type: (req) => !req.is("application/json")
});

const {
    executeRequest,
    getCircuitStatus,
    enableFailure,
    disableFailure,
    configureSimulation
} = require("../controllers/circuitController");

const {
    noQueryParameters,
    noRequestBody,
    validateSimulationConfig
} = require("../middleware/validateRequest");

const router = express.Router();

router.get("/execute", noQueryParameters, executeRequest);
router.get("/status", noQueryParameters, getCircuitStatus);

router.post(
    "/failure/on",
    noQueryParameters,
    parseNonJsonBody,
    noRequestBody,
    enableFailure
);

router.post(
    "/failure/off",
    noQueryParameters,
    parseNonJsonBody,
    noRequestBody,
    disableFailure
);

router.put(
    "/simulation",
    noQueryParameters,
    validateSimulationConfig,
    configureSimulation
);

module.exports = router;
