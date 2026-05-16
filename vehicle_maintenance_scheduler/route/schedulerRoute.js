var express = require("express");
const schedulerController = require("../controller/schedulerController");

var router = express.Router();

router.get("/schedule", schedulerController.getSchedule)

module.exports = router;
