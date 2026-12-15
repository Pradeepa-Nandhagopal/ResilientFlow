
const express = require("express");
const { getRequestHistory } = require("../controllers/historyController");
const { noQueryParameters } = require("../middleware/validateRequest");

const router = express.Router();

router.get("/", noQueryParameters, getRequestHistory);

module.exports = router;
