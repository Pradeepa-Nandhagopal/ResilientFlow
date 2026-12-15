const express = require("express");

const {
    executeRequest,
    getCircuitStatus,
    enableFailure,
    disableFailure
} = require("../controllers/circuitController");

const router = express.Router();

router.get("/execute", executeRequest);
router.get("/status", getCircuitStatus);

router.post("/failure/on", enableFailure);
router.post("/failure/off", disableFailure);

module.exports = router;