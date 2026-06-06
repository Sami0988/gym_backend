# Pagination API Contract

All list-returning `GET` endpoints now return a paginated envelope. Use `?page=` and `?limit=` query params to paginate. Live Swagger spec is at `/api/docs`.

## Response shape

Every paginated endpoint returns:

```json
{
  "data": [ ...items... ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 137,
    "totalPages": 7
  }
}
```

- `page` — current page (1-based)
- `limit` — page size
- `total` — total matching rows across all pages
- `totalPages` — `Math.ceil(total / limit)`

## Query params

| Param   | Type   | Default | Range  | Notes                       |
| ------- | ------ | ------- | ------ | --------------------------- |
| `page`  | number | `1`     | `>= 1` | Omit to use default         |
| `limit` | number | `20`    | `1–100` | Values above 100 are rejected |

Send them as standard query string params. No request body, no header.

## Endpoints (paginated)

### Members — `GET /members`
Filters: `status` (`active` | `expired` | `suspended`), `search` (name `ILIKE`)

```
GET /members?page=1&limit=20&status=active&search=abel
```

### Inventory — `GET /inventory`
Filters: `category`, `condition` (`good` | `needs_repair` | `broken`)

```
GET /inventory?page=1&limit=20&condition=needs_repair
```

### Inventory maintenance due — `GET /inventory/maintenance/due`
No filters.

```
GET /inventory/maintenance/due?page=1&limit=20
```

### Staff — `GET /staff`
No filters exposed (server-side only).

```
GET /staff?page=1&limit=20
```

### Staff salary history — `GET /staff/:id/salary`

```
GET /staff/<uuid>?page=1&limit=12
```

### Payments — `GET /payments`
Filters: `memberId` (uuid), `method` (`cash` | `cbe` | `telebirr`), `startDate` (ISO date), `endDate` (ISO date)

```
GET /payments?page=1&limit=20&method=cbe&startDate=2026-01-01&endDate=2026-01-31
```

### Payments by member — `GET /payments/member/:memberId`

```
GET /payments/member/<uuid>?page=1&limit=20
```

### Membership plans — `GET /membership-plans`

```
GET /membership-plans?page=1&limit=20
```

### Attendance — `GET /attendance`
Filters: `memberId` (uuid), `date` (ISO date)

```
GET /attendance?page=1&limit=20&date=2026-06-06
```

### Attendance today — `GET /attendance/today`

```
GET /attendance/today?page=1&limit=20
```

### Attendance currently inside — `GET /attendance/inside`

```
GET /attendance/inside?page=1&limit=20
```

### Attendance by member — `GET /attendance/member/:memberId`

```
GET /attendance/member/<uuid>?page=1&limit=20
```

### Notifications — `GET /notifications`
Ordered by `createdAt DESC`.

```
GET /notifications?page=1&limit=20
```

### Reports — expiring members — `GET /reports/members/expiring`
Extra filter: `days` (default `7`).

```
GET /reports/members/expiring?days=7&page=1&limit=20
```

### Reports — attendance trends — `GET /reports/attendance/trends`
Extra filters: `startDate`, `endDate` (ISO date; default = last 30 days).

```
GET /reports/attendance/trends?startDate=2026-05-01&endDate=2026-06-06&page=1&limit=20
```

## Endpoints (NOT paginated — single resource or aggregate)

These are unchanged: keep calling them without `page`/`limit`.

- `GET /members/:id`
- `GET /members/:id/qr-code`
- `GET /inventory/:id`
- `GET /staff/:id`
- `GET /payments/:id`
- `GET /membership-plans/:id`
- `GET /payments/reports/daily` — `{ date, total }`
- `GET /payments/reports/monthly` — `{ month, year, total }`
- `GET /reports/members/active` — count
- `GET /reports/revenue` — `{ currentMonth, previousMonth }`
- `GET /reports/plans/popular` — `{ planId, count } | null`
- `GET /reports/export/members` — CSV download
- `GET /reports/export/payments` — CSV download
- `GET /gym-profile`
- `GET /health`, `GET /health/detailed`

## Frontend integration notes

1. Always read `data` and `meta` — the raw array shape is gone.
2. To go to page N, call the same URL with `?page=N`. To change page size, send `?limit=M`.
3. Filters/search live in the same query string as pagination. Combining is fine: `?search=abel&status=active&page=2&limit=50`. Filters are independent of page — `total` always reflects the filtered count.
4. To disable paging for a one-off export-style view, set `limit=100` (the max). For full exports, use the `/reports/export/*` CSV endpoints.
5. TypeScript shape:

```ts
interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

## Example (fetch)

```ts
const res = await fetch(`/api/members?page=1&limit=20&search=${encodeURIComponent(q)}`, {
  headers: { Authorization: `Bearer ${token}` },
});
const body: PaginatedResponse<Member> = await res.json();
console.log(body.data, body.meta);
```
