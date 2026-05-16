# Vehicle Maintenance Scheduler

Express.js microservice for the maintenance scheduling question.

It fetches:

- `GET http://4.224.186.213/evaluation-service/depots`
- `GET http://4.224.186.213/evaluation-service/vehicles`

Then it uses 0/1 knapsack logic where:

- duration = weight
- impact = value
- mechanic hours = capacity

## Run

First create a `.env` file in this same folder:

```text
PORT=5050
EVALUATION_TOKEN=Bearer your_actual_token_here
LOG_API_URL=http://4.224.186.213/evaluation-service/logs
```

If your token value is only the token without `Bearer`, that also works:

```text
EVALUATION_TOKEN=your_actual_token_here
```

Then run:

```powershell
cd C:\Users\Asus\Desktop\test\backend\vehicle_maintenance_scheduler
npm start
```

Open:

```text
http://localhost:5050/schedule
```

## Output Screenshots

Put output screenshots in:

```text
backend/vehicle_maintenance_scheduler/screenshots
```

The service needs the protected API token to return real results.

## Backend Package Use

```text
vehicle_maintenance_scheduler/
├── cache/
├── controller/
│   └── schedulerController.js
├── cron_job/
├── db/
├── domain/
├── handler/
├── repository/
│   └── vehicleRepository.js
├── route/
│   └── schedulerRoute.js
├── service/
│   └── schedulerService.js
├── screenshots/
├── server.js
└── package.json
```

`route` has the `/schedule` endpoint.

`controller` handles request and response.

`service` runs the knapsack scheduling logic.

`repository` calls the protected depot and vehicle APIs.
