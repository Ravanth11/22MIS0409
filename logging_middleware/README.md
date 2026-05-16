# Logging Middleware

Reusable logging function for the backend/full-stack question.

Function format:

```js
Log(stack, level, package, message)
```

Example:

```js
const Log = require("../logging_middleware");

await Log("backend", "info", "service", "schedule calculated");
```

The auth token is read from environment variables:

```text
EVALUATION_TOKEN=your_token_here
LOG_API_URL=http://4.224.186.213/evaluation-service/logs
```

Do not hardcode the token in this file.
