const schedulerService = require("../service/schedulerService");

const getSchedule = async (req, res) => {
  try {
    var finalAns = await schedulerService.makeSchedule();
    res.json(finalAns)
  } catch (err) {
    console.log("bad thing happened", err.message);
    res.status(500).json({
      error: "could not make schedule",
      detail: err.message
    })
  }
}

module.exports = {
  getSchedule
}
