var fs = require("fs");
var path = require("path");

function loadEnvBadly() {
  var filePath = path.join(__dirname, "..", ".env");

  if (!fs.existsSync(filePath)) {
    return;
  }

  var text = fs.readFileSync(filePath, "utf8");
  var lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    var line = lines[i];
    let trimmed = line.trim();

    if (trimmed.length === 0 || trimmed[0] === "#") {
      continue
    }

    var equalAt = trimmed.indexOf("=");
    if (equalAt === -1) {
      continue;
    }

    let keyThing = trimmed.slice(0, equalAt).trim();
    var valThing = trimmed.slice(equalAt + 1).trim();

    if ((valThing[0] === '"' && valThing[valThing.length - 1] === '"') ||
        (valThing[0] === "'" && valThing[valThing.length - 1] === "'")) {
      valThing = valThing.slice(1, valThing.length - 1)
    }

    if (!process.env[keyThing]) {
      process.env[keyThing] = valThing;
    }
  }
}

module.exports = loadEnvBadly;
