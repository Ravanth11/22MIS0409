const Log = require("../../../logging_middleware");

async function sendLog(level, packageName, msg) {
  try {
    await Log("backend", level || "info", packageName || "handler", String(msg || "some log happened"));
  } catch (err) {
    console.log("log api skipped " + err.message)
  }
}

module.exports = {
  sendLog
}
