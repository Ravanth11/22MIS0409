var logUrl = "http://4.224.186.213/evaluation-service/logs";

var allowedStacks = ["backend", "frontend"];
var allowedLevels = ["debug", "info", "warn", "error", "fatal"];
var allowedPackages = [
  "cache", "controller", "cron_job", "db", "domain",
  "handler", "repository", "route", "service",
  "api", "component", "hook", "page", "state", "style",
  "auth", "config", "middleware", "utils"
];

function getTokenThing(extra) {
  var token = "";

  if (extra && extra.token) {
    token = extra.token
  } else if (typeof process !== "undefined" && process.env) {
    token = process.env.EVALUATION_TOKEN || process.env.API_TOKEN || "";
  }

  token = String(token).trim();
  return token;
}

function makeHeaders(extra) {
  var h = new Object();
  h["Content-Type"] = "application/json";

  let token = getTokenThing(extra);
  if (token.length > 0) {
    if (token.toLowerCase().indexOf("bearer ") === 0) {
      h["Authorization"] = token
    } else {
      h["Authorization"] = "Bearer " + token;
    }
  }

  return h;
}

function isInside(arr, val) {
  var found = false;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === val) {
      found = true
    }
  }
  return found;
}

async function Log(stack, level, packageName, message, extra) {
  var st = String(stack || "").toLowerCase();
  let lvl = String(level || "").toLowerCase();
  var pack = String(packageName || "").toLowerCase();
  let msg = String(message || "");

  if (!isInside(allowedStacks, st)) {
    throw new Error("bad stack value");
  }
  if (!isInside(allowedLevels, lvl)) {
    throw new Error("bad level value");
  }
  if (!isInside(allowedPackages, pack)) {
    throw new Error("bad package value");
  }

  var obj = new Object();
  obj.stack = st;
  obj.level = lvl;
  obj.package = pack;
  obj.message = msg;

  var urlNow = logUrl;
  if (extra && extra.url) {
    urlNow = extra.url
  } else if (typeof process !== "undefined" && process.env && process.env.LOG_API_URL) {
    urlNow = process.env.LOG_API_URL;
  }

  const res = await fetch(urlNow, {
    method: "POST",
    headers: makeHeaders(extra),
    body: JSON.stringify(obj)
  });

  var data;
  try {
    data = await res.json()
  } catch (e) {
    data = { message: "log response was not json" }
  }

  if (!res.ok) {
    throw new Error("log failed " + res.status + " " + JSON.stringify(data));
  }

  return data;
}

module.exports = Log;
module.exports.Log = Log;
