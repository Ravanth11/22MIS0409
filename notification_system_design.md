# Stage 1

## REST API Design

The platform exposes REST APIs under `/api/v1`. Resource names are plural, lowercase, and noun-based. State-changing actions are represented as sub-resources only when they are not simple CRUD updates.

### Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/notifications` | List notifications for the authenticated student |
| `GET` | `/api/v1/notifications/:notificationId` | Fetch one notification |
| `POST` | `/api/v1/notifications` | Create a notification, admin/system only |
| `PATCH` | `/api/v1/notifications/:notificationId/read` | Mark one notification as read |
| `PATCH` | `/api/v1/notifications/read-all` | Mark all current student's notifications as read |
| `DELETE` | `/api/v1/notifications/:notificationId` | Archive/delete a notification |
| `GET` | `/api/v1/notifications/unread-count` | Return unread count by notification type |
| `GET` | `/api/v1/notifications/stream` | Server-Sent Events stream for real-time delivery |
| `POST` | `/api/v1/admin/notification-campaigns` | Create bulk notification campaign |
| `GET` | `/api/v1/admin/notification-campaigns/:campaignId` | Campaign delivery status |

### Request/Response Contracts

Create notification:

```json
{
  "type": "Placement",
  "title": "Campus placement drive",
  "message": "Company visit scheduled tomorrow at 10 AM",
  "audience": {
    "department": "CSE",
    "year": 3,
    "studentIds": [1042, 1051]
  },
  "channels": ["in_app", "email"],
  "expiresAt": "2026-05-30T18:30:00.000Z",
  "metadata": {
    "company": "Affordmed"
  }
}
```

Notification response:

```json
{
  "id": "ntf_01HX",
  "studentId": 1042,
  "type": "Placement",
  "title": "Campus placement drive",
  "message": "Company visit scheduled tomorrow at 10 AM",
  "isRead": false,
  "status": "delivered",
  "channels": ["in_app", "email"],
  "createdAt": "2026-05-16T10:00:00.000Z",
  "readAt": null
}
```

List response:

```json
{
  "data": [],
  "page": {
    "limit": 20,
    "nextCursor": "2026-05-16T10:00:00.000Z|ntf_01HX"
  }
}
```

### Notification Actions and Events

Actions: `created`, `queued`, `delivered`, `read`, `archived`, `expired`, `failed`, `retried`.

Events:

```json
{
  "event": "notification.delivered",
  "notificationId": "ntf_01HX",
  "studentId": 1042,
  "type": "Placement",
  "occurredAt": "2026-05-16T10:00:00.000Z"
}
```

### Real-Time Mechanism

Use Server-Sent Events for the student inbox because the server pushes updates to clients, but students do not need high-frequency two-way communication. SSE is simpler than WebSocket, works over HTTP, supports automatic reconnects, and is enough for placements, events, and result notifications. Push notifications can be added later for mobile/web push, while SSE remains the authenticated web session stream.

### Lifecycle

1. Admin or system creates a notification/campaign.
2. Service validates type, audience, message, expiry, and channels.
3. Notification records are persisted as unread.
4. Delivery jobs are queued per channel.
5. Workers deliver in-app/SSE/email/push messages.
6. Student opens inbox and reads notifications.
7. Read/archive/expiry updates lifecycle state.
8. Failed deliveries are retried and moved to a dead letter queue after retry exhaustion.

### Status Codes

`200 OK`, `201 Created`, `202 Accepted`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `422 Unprocessable Entity`, `429 Too Many Requests`, `500 Internal Server Error`, `502 Bad Gateway`.

### Sequence Flow

Admin creates campaign -> controller validates request -> service resolves audience -> repository creates notification rows -> queue receives delivery jobs -> worker delivers through channel adapters -> DB records delivery status -> SSE stream emits real-time event -> student marks notification as read.

# Stage 2

## Database Choice

Use PostgreSQL. Campus notifications need transactional integrity, indexed queries, strong relationships between students, campaigns, notification rows, and delivery attempts, plus predictable filtering by student, unread state, type, and time. SQL also fits reporting requirements such as campaign success rates and unread counts. NoSQL can scale writes, but this domain benefits more from relational constraints and composite indexes.

## Schema

### students

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `BIGINT PRIMARY KEY` | Student ID |
| `email` | `VARCHAR(255) UNIQUE NOT NULL` | Email channel |
| `department` | `VARCHAR(64) NOT NULL` | Audience filter |
| `year` | `SMALLINT NOT NULL` | Audience filter |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | Audit |

### notification_campaigns

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `UUID PRIMARY KEY` | Campaign ID |
| `type` | `notification_type NOT NULL` | `Event`, `Result`, `Placement` |
| `title` | `VARCHAR(160) NOT NULL` | Short title |
| `message` | `TEXT NOT NULL` | Body |
| `created_by` | `VARCHAR(128) NOT NULL` | Admin/system |
| `metadata` | `JSONB NOT NULL DEFAULT '{}'` | Flexible data |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | Audit |
| `expires_at` | `TIMESTAMPTZ NULL` | Optional expiry |

### notifications

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `UUID PRIMARY KEY` | Notification row |
| `campaign_id` | `UUID REFERENCES notification_campaigns(id)` | Source campaign |
| `student_id` | `BIGINT REFERENCES students(id)` | Owner |
| `notification_type` | `notification_type NOT NULL` | Query filter |
| `message` | `TEXT NOT NULL` | Denormalized snapshot |
| `is_read` | `BOOLEAN NOT NULL DEFAULT false` | Inbox state |
| `status` | `VARCHAR(32) NOT NULL DEFAULT 'created'` | Delivery lifecycle |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | Sort key |
| `read_at` | `TIMESTAMPTZ NULL` | Read timestamp |
| `archived_at` | `TIMESTAMPTZ NULL` | Soft delete |

### notification_delivery_attempts

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `UUID PRIMARY KEY` | Attempt ID |
| `notification_id` | `UUID REFERENCES notifications(id)` | Parent |
| `channel` | `VARCHAR(32) NOT NULL` | `in_app`, `email`, `push` |
| `attempt_no` | `INT NOT NULL` | Retry count |
| `status` | `VARCHAR(32) NOT NULL` | `pending`, `sent`, `failed` |
| `error_message` | `TEXT NULL` | Failure reason |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | Audit |

Create enum:

```sql
CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');
```

## ER Explanation

One student has many notifications. One campaign has many notifications. One notification can have many delivery attempts across channels. The `notifications` table is the inbox source of truth; delivery attempts are operational history.

## Indexes and Relationships

```sql
CREATE INDEX idx_notifications_student_unread_created
ON notifications (student_id, is_read, created_at DESC, id DESC);

CREATE INDEX idx_notifications_student_type_created
ON notifications (student_id, notification_type, created_at DESC, id DESC);

CREATE INDEX idx_notifications_campaign_id
ON notifications (campaign_id);

CREATE INDEX idx_delivery_attempts_notification
ON notification_delivery_attempts (notification_id, channel, created_at DESC);
```

## Storage Model

Each student's inbox item is stored as one row in `notifications`. Campaign-level content is stored once in `notification_campaigns`, while important display fields are denormalized into `notifications` to preserve historical message text if the campaign changes later.

## Scaling and Growth

Partition `notifications` by month or semester on `created_at` once rows become very large. Archive old read notifications to cold storage after a retention period. Use batch inserts for campaigns, queue workers for delivery, and read replicas for inbox reads.

## Query Optimization

Use keyset pagination, covering composite indexes, partial indexes for unread data, and avoid `SELECT *` in hot paths. Keep rows narrow and move large metadata to campaign-level JSONB.

## Stage 1 Revisions

The list API should support `type`, `isRead`, `limit`, and cursor parameters:

```http
GET /api/v1/notifications?isRead=false&type=Placement&limit=20&cursor=...
```

# Stage 3

## Slow Query

```sql
SELECT * FROM notifications
WHERE studentID = 1042
AND isRead = false
ORDER BY createdAt DESC;
```

## Why It Is Slow

The query is slow if there is no composite index matching `studentID`, `isRead`, and `createdAt`. The database may scan many rows for the student or all unread rows, then sort them by `createdAt`. `SELECT *` also reads unnecessary columns and increases I/O.

## Accuracy

The logic is mostly accurate for fetching unread notifications for one student, but names should follow consistent snake_case, and the enum constraint must use `notification_type` with allowed values `Event`, `Result`, and `Placement`. It also lacks `archived_at IS NULL` and pagination, so it can return too many rows.

## Index Strategy

```sql
CREATE INDEX idx_notifications_unread_inbox
ON notifications (student_id, created_at DESC, id DESC)
WHERE is_read = false AND archived_at IS NULL;
```

This partial index is smaller because it only stores active unread notifications.

## Computational Cost

Without index: filter cost is close to `O(N)` plus sort cost `O(K log K)`, where `N` is total notifications and `K` is matching unread rows.

With index: lookup is close to `O(log N)` and top-N retrieval is `O(limit)` because rows are already ordered.

## Optimized Query

```sql
SELECT id, notification_type, message, created_at
FROM notifications
WHERE student_id = 1042
  AND is_read = false
  AND archived_at IS NULL
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

## Schema Improvements

Use `student_id`, `is_read`, `created_at`, `archived_at`, and `notification_type notification_type NOT NULL`. Add a partial unread index and a separate type index for category filters.

## Top Unread Fetch

Fetch top unread notifications with the partial index and `LIMIT`. For priority inbox ordering, add computed priority in application code or a generated column:

```sql
CASE notification_type
  WHEN 'Placement' THEN 3
  WHEN 'Result' THEN 2
  WHEN 'Event' THEN 1
END
```

## Pagination

Use keyset pagination:

```sql
SELECT id, notification_type, message, created_at
FROM notifications
WHERE student_id = 1042
  AND is_read = false
  AND archived_at IS NULL
  AND (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

# Stage 4

## Better Architecture

Do not fetch all notifications from the database on every page load. Use an inbox read path backed by Redis cache, keyset pagination, and real-time invalidation. The database remains source of truth; Redis stores hot unread counts and first-page inbox data.

## Redis Strategy

Keys:

```text
student:{studentId}:unread_count
student:{studentId}:inbox:first_page
student:{studentId}:notification:{notificationId}
```

Use short TTLs such as 60-300 seconds for inbox pages. On new notification, update unread count and first-page cache. On read/archive, decrement unread count and invalidate the first page.

## Pagination and Lazy Loading

Load the first 10 or 20 notifications immediately. Fetch older pages only when the user scrolls or clicks next. Use keyset cursors rather than offsets to avoid slow deep pagination.

## Background Sync and Push

Queue workers process delivery in the background. SSE pushes new notification events to online students. Offline students receive the latest state on next page load from Redis or DB.

## Tradeoffs

Redis improves latency and reduces database load, but introduces cache invalidation complexity and possible short-lived stale data. Since notifications are not financial transactions, a small delay in count consistency is acceptable if the DB remains authoritative.

## Scalable Walkthrough

New campaign -> DB insert -> Redis first page invalidated/updated -> queue delivery -> SSE event emitted -> browser inserts new item without full reload -> unread count updated from Redis -> older pages loaded lazily from DB using cursor.

# Stage 5

## Shortcomings in Current Implementation

```text
function notify_all(student_ids, message) {
    for student_id in student_ids:
        send_email(student_id, message)
        save_to_db(student_id, message)
        push_to_app(student_id, message)
}
```

Problems:

- Synchronous loop blocks the request.
- One email failure stops later students.
- DB save happens after email, so delivered emails may have no inbox record.
- No retry, idempotency, dead letter queue, batching, rate limiting, or delivery audit.
- Email and push are coupled to persistence.
- No monitoring for partial failures.

## Atomicity

DB save and email should not be one distributed atomic transaction. The notification record should be saved atomically in the database first. Email and push should be eventually consistent asynchronous side effects. This avoids losing the source-of-truth inbox record when an external provider fails.

## Queue-Based Redesign

Use BullMQ with Redis for this microservice scale. It is simple for Node.js, supports delayed retries, concurrency, job IDs for idempotency, and dead letter handling. RabbitMQ is also strong for general messaging, and Kafka is best for high-volume event streaming, but BullMQ is sufficient and pragmatic here.

## Retry and DLQ

Each delivery job retries with exponential backoff. After max attempts, move the job to a dead letter queue and mark delivery status as `failed`. Operators can inspect and replay DLQ jobs.

## Revised Pseudocode

```text
function create_campaign(audience, message, channels):
    campaign = db.transaction:
        save_campaign(message)
        students = resolve_audience(audience)
        notifications = bulk_insert_notifications(campaign.id, students)
    for notification in notifications:
        for channel in channels:
            enqueue_delivery_job(notification.id, channel, job_id=notification.id + channel)
    return campaign.id

worker process_delivery_job(job):
    notification = db.find_notification(job.notification_id)
    if delivery_already_sent(notification.id, job.channel):
        return
    try:
        send_via_channel(job.channel, notification)
        save_delivery_attempt(notification.id, job.channel, "sent")
        mark_channel_delivered(notification.id, job.channel)
    catch error:
        save_delivery_attempt(notification.id, job.channel, "failed", error.message)
        if job.attempts_left:
            retry_with_backoff(job)
        else:
            move_to_dead_letter_queue(job)
```

## Scalable Architecture

API servers only validate and persist campaigns. Queue workers scale horizontally by channel. Email workers can be rate limited separately from push workers. The DB stores state, Redis/BullMQ coordinates jobs, and logs/metrics track failures.

# Stage 6

## Coding Task Implementation

The TypeScript microservice is implemented in `campus_notifications_microservice/` using clean architecture:

```text
src/
  app.ts
  server.ts
  config/appConfig.ts
  controllers/priorityInboxController.ts
  middleware/errorHandler.ts
  middleware/requestLogger.ts
  routes/priorityInboxRoutes.ts
  services/affordmedAuthService.ts
  services/notificationApiService.ts
  services/priorityInboxService.ts
  types/notification.ts
  utils/httpError.ts
  utils/priorityRanker.ts
```

API:

```http
GET /api/priority-inbox?limit=10
```

The service fetches:

```http
GET http://4.224.186.213/evaluation-service/notifications
Authorization: Bearer <token>
```

Ranking:

```text
Placement = 3
Result = 2
Event = 1
```

Algorithm:

1. Fetch notifications from the protected API.
2. Filter unread notifications. Because the provided API sample does not include `isRead`, missing `isRead` is treated as unread.
3. Sort by type priority descending.
4. Sort equal priority notifications by parsed timestamp descending.
5. Return top `N`, where `N` is configurable as `10`, `15`, or `20`.

Complexity: filtering is `O(n)`, sorting is `O(n log n)`, and slicing top `N` is `O(N)`. For very large responses, this can be improved with a min-heap of size `N` for `O(n log N)`.

Logging:

The reusable `Log(stack, level, package, message)` function lives in `logging_middleware/src/logger.ts`. The microservice uses it in middleware, controller, service, route startup, and error handling.

