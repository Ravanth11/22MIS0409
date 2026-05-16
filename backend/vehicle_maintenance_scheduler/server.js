var express = require("express");
require("./config/loadEnv")();
const schedulerRoutes = require("./route/schedulerRoute");
const logMiddleware = require("./middleware/logMiddleware");

const app = express()
var PORT = process.env.PORT || 5050;

app.use(express.json());
app.use(logMiddleware);

app.use(function(req, res, next) {
  var nowThing = new Date();
  let uglyTime = nowThing.toLocaleString()
  console.log("request came " + uglyTime + " -> " + req.method + " " + req.url);
  next()
});

app.get("/", function(req, res) {
    var msg = new Object();
    msg.message = "vehicle maintenance scheduler running";
    msg.tryThis = "/schedule";
    msg.packageStyle = "route controller service repository";
    res.json(msg)
})

app.use("/", schedulerRoutes);

var runningServer = app.listen(PORT, () => {
  console.log("vehicle scheduler started on " + PORT)
});

runningServer.on("error", function(err) {
  console.log("server error happened " + err.message)
});
