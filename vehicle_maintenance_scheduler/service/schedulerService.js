const vehicleRepo = require("../repository/vehicleRepository");

function cleanVehicles(vehiclesBadMaybe) {
  var box = [];
    for (let i = 0; i < vehiclesBadMaybe.length; i++) {
      let v = vehiclesBadMaybe[i];
      var dur = Number(v.Duration);
      let imp = Number(v.Impact)

      if (v.TaskID && dur > 0 && imp >= 0) {
        let one = new Object();
        one.TaskID = v.TaskID;
        one.Duration = dur;
        one.Impact = imp;
        box.push(one)
      }
    }
  return box;
}

const solveTruckThing = (cars, maxHours) => {
  var n = cars.length;
  let dp = [];

  for (var a = 0; a <= n; a++) {
    dp[a] = [];
    for (let b = 0; b <= maxHours; b++) {
        dp[a][b] = 0
    }
  }

  for (let i = 1; i <= n; i++) {
    var carNow = cars[i - 1];
    for (var cap = 0; cap <= maxHours; cap++) {
      let skipIt = dp[i - 1][cap];
      var takeIt = -1;

      if (carNow.Duration <= cap) {
        let oldCapacity = cap - carNow.Duration;
        takeIt = dp[i - 1][oldCapacity] + carNow.Impact
      }

      if (takeIt > skipIt) {
        dp[i][cap] = takeIt;
      } else {
        dp[i][cap] = skipIt
      }
    }
  }

  var pickedList = [];
  let usedHours = 0;
  var totalImpact = dp[n][maxHours];
  let c = maxHours;

  for (var z = n; z > 0; z--) {
    var thisOne = cars[z - 1];
    let sameAsUp = dp[z - 1][c];
    if (dp[z][c] !== sameAsUp) {
        pickedList.push(thisOne);
        c = c - thisOne.Duration;
        usedHours = usedHours + thisOne.Duration
    }
  }

  var reversed = [];
  for (let q = pickedList.length - 1; q >= 0; q--) {
    reversed.push(pickedList[q])
  }

  var finalThing = new Object();
  finalThing.totalImpact = totalImpact;
  finalThing.totalDuration = usedHours;
  finalThing.tasks = reversed;
  finalThing.notUsedHours = maxHours - usedHours

  return finalThing;
}

async function makeSchedule() {
    var depots = await vehicleRepo.getDepots();
    const rawVehicles = await vehicleRepo.getVehicles()

    var vehicles = cleanVehicles(rawVehicles);
    let answerDepotWise = [];

    for (var i = 0; i < depots.length; i++) {
      var d = depots[i];
      let hoursX = Number(d.MechanicHours);
      if (!hoursX || hoursX < 0) {
        hoursX = 0
      }

      var got = solveTruckThing(vehicles, hoursX);
      let obj = new Object();
      obj.depotId = d.ID;
      obj.mechanicHours = hoursX;
      obj.usedHours = got.totalDuration;
      obj.leftHours = got.notUsedHours;
      obj.maxImpact = got.totalImpact
      obj.selectedTasks = got.tasks;

      answerDepotWise.push(obj)
    }

    var allAns = new Object();
    allAns.depotCount = depots.length;
    allAns.vehicleTaskCount = vehicles.length;
    allAns.schedules = answerDepotWise;
    return allAns
}

module.exports = {
  makeSchedule
}
