const express = require("express");
const { getAnalytics } = require("../controllers/analyticsController");
const { noQueryParameters } = require("../middleware/validateRequest");

const router = express.Router();

router.get("/", noQueryParameters, getAnalytics);

module.exports = router;