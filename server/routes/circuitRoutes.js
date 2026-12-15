const express = require("express");
const parseNonJsonBody = express.raw({
    type: (req) => !req.is("application/json")
});

const {
    executeRequest,
    getCircuitStatus,
    enableFailure,
    disableFailure
} = require("../controllers/circuitController");
const {
    noQueryParameters,
    noRequestBody
} = require("../middleware/validateRequest");

const router = express.Router();

router.get("/execute", noQueryParameters, executeRequest);
router.get("/status", noQueryParameters, getCircuitStatus);

router.post("/failure/on", noQueryParameters, parseNonJsonBody, noRequestBody, enableFailure);
router.post("/failure/off", noQueryParameters, parseNonJsonBody, noRequestBody, disableFailure);

module.exports = router;