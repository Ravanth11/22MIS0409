const mainApiThing = "http://4.224.186.213/evaluation-service";

function makeHeaders() {
    let headersMade = new Object();
    headersMade["Content-Type"] = "application/json";

    var tokenMaybe = process.env.EVALUATION_TOKEN || process.env.API_TOKEN || "";
    tokenMaybe = tokenMaybe.trim();
    if (tokenMaybe.length > 0) {
      var low = tokenMaybe.toLowerCase();
      if (low.indexOf("bearer ") === 0) {
        headersMade["Authorization"] = tokenMaybe
      } else {
        headersMade["Authorization"] = "Bearer " + tokenMaybe
      }
    }
    return headersMade;
}

const getStuffFromApi = async (smallUrl) => {
    var wholeThing = mainApiThing + smallUrl;
    let responseThing = await fetch(wholeThing, { headers: makeHeaders() });

    if (!responseThing.ok) {
      var textErr = "";
      try {
        textErr = await responseThing.text()
      } catch (e) {
        textErr = "no error body";
      }
      throw new Error("api failed " + responseThing.status + " " + textErr);
    }

    const jsonData = await responseThing.json();
    return jsonData
}

async function getDepots() {
  var depotPayload = await getStuffFromApi("/depots");
  var depotList = depotPayload.depots || [];
  return depotList
}

const getVehicles = async function() {
    let vehiclePayload = await getStuffFromApi("/vehicles")
    var vehicleList = vehiclePayload.vehicles || [];
    return vehicleList;
}

module.exports = {
  getDepots,
  getVehicles
}
