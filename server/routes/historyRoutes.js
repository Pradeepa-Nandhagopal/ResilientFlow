
const express = require("express");
const { getRequestHistory } = require("../controllers/historyController");

const router = express.Router();

router.get("/", getRequestHistory);

module.exports = router;
