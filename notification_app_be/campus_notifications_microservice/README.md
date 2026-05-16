# Campus Notifications Microservice

Priority Inbox service for ranking campus notifications by business priority and recency.

## Install

```bash
npm install
```

## Configure

Use a valid Affordmed bearer token:

```bash
set AFFORDMED_ACCESS_TOKEN=your_token_here
```

Optional:

```bash
set PORT=3000
set AFFORDMED_BASE_URL=http://4.224.186.213/evaluation-service
set AFFORDMED_CLIENT_ID=8b61f3be-1ae5-4b02-a7fe-984d9b16bacf
set AFFORDMED_CLIENT_SECRET=wdZuFmbcdXeQnCax
```

## Run

```bash
npm run dev
```

This command compiles TypeScript and starts the built server.

## Build and start

```bash
npm run build
npm start
```

## Endpoints

```http
GET /health
GET /api/priority-inbox?limit=10
```

Valid limits: `10`, `15`, `20`.

The ranking algorithm uses:

1. Notification type priority: `Placement > Result > Event`
2. Newest `Timestamp` first
3. Stable `ID` fallback for deterministic ordering
