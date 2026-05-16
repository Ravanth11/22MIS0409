const logClient = require("../utils/logClient");

function logMiddleware(req, res, next) {
  var start = Date.now();
  var pathBit = req.method + " " + req.originalUrl;

  res.on("finish", function() {
    let spent = Date.now() - start;
    var lvl = "info";
    if (res.statusCode >= 500) {
      lvl = "error"
    } else if (res.statusCode >= 400) {
      lvl = "warn";
    }

    var msg = pathBit + " gave " + res.statusCode + " in " + spent + "ms";
    logClient.sendLog(lvl, "route", msg);
  });

  next()
}

module.exports = logMiddleware;
