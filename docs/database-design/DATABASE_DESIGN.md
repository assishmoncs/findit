# FindIt MongoDB Database Design

**Database Name:** `findit`  
**Total Collections:** 9 (`colleges`, `platformadmins`, `users`, `locations`, `reports`, `matches`, `claims`, `notifications`, `auditlogs`)

## 1. Normalization vs. Denormalization Decisions

| Data Relationship | Strategy | Rationale |
|---|---|---|
| `Report.item` (name, category, colour, brand, model, description, tags) | **Embedded** | Always read/written together with the report; avoids `$lookup` on every browse and matching query. |
| `Report.images` (storagePath, originalName, mimeType) | **Embedded Array** | Bounded (max 5 images/report); stores metadata and local Docker volume path — never binary blobs. |
| `Report.privateVerification` | **Embedded** | Tightly coupled to report lifecycle; excluded via `.select('-privateVerification')` on public endpoints. |
| `Report.statusHistory` | **Embedded Array** | Bounded audit trail of status transitions (`OPEN -> RESERVED -> RETURNED`). |
| `Report.locationId`, `Report.reporterId` | **Referenced (`ObjectId`)** | Locations and users are shared across many reports and updated independently. |
| `Match.scoreBreakdown` | **Embedded** | Immutable snapshot of why two reports matched at scoring time for explainability. |
| `Claims` & `Matches` | **Separate Collections** | Independent lifecycles, status transitions, and reviewer workflows. |

## 2. Collection Schemas & Indexes

### `colleges`
- Fields: `_id`, `name`, `slug`, `collegeCode`, `emailDomains[]`, `logoUrl`, `campusInfo{}`, `registrationPolicy`, `status`, `createdAt`, `updatedAt`.
- Indexes: `{ slug: 1 }` (unique), `{ collegeCode: 1 }` (unique).

### `platformadmins`
- Fields: `_id`, `name`, `email`, `passwordHash`, `status`, `lastLoginAt`, `createdAt`, `updatedAt`.
- Indexes: `{ email: 1 }` (unique).

### `users`
- Fields: `_id`, `tenantId`, `name`, `email`, `passwordHash`, `role`, `department`, `campusIdNumber`, `phone`, `status`, `resetPasswordTokenHash`, `resetPasswordExpiresAt`, `createdAt`, `updatedAt`.
- Indexes:
  - `{ tenantId: 1, email: 1 }` (**unique** — allows same email across distinct colleges while enforcing uniqueness within a college)
  - `{ tenantId: 1, role: 1, status: 1 }`

### `locations`
- Fields: `_id`, `tenantId`, `campusName`, `building`, `area`, `parentLocationId`, `isActive`.
- Indexes: `{ tenantId: 1, campusName: 1, building: 1 }`, `{ tenantId: 1, parentLocationId: 1 }`.

### `reports`
- Indexes:
  - `{ tenantId: 1, type: 1, status: 1 }` — powers dashboard & browse filtering
  - `{ tenantId: 1, "item.category": 1, eventDate: -1 }` — powers matching candidate retrieval
  - `{ tenantId: 1, reporterId: 1, createdAt: -1 }` — powers "My Reports"
  - `{ tenantId: 1, locationId: 1 }` — powers location filtering & aggregation
  - Text Index (`reports_item_text_idx`): `item.name` (weight 10), `item.tags` (6), `item.brand` (4), `item.description` (2).

### `matches`
- Indexes:
  - `{ tenantId: 1, lostReportId: 1, foundReportId: 1 }` (**unique** — prevents duplicate pairs)
  - `{ tenantId: 1, score: -1, status: 1 }` — powers top-5 ranked suggestion retrieval.

### `claims`
- Indexes:
  - `{ tenantId: 1, claimantId: 1, createdAt: -1 }`
  - `{ tenantId: 1, foundReportId: 1, status: 1 }`

### `notifications`
- Indexes: `{ tenantId: 1, userId: 1, isRead: 1, createdAt: -1 }`.

### `auditlogs`
- Indexes: `{ tenantId: 1, createdAt: -1 }`, `{ createdAt: -1 }`.

## 3. Aggregation Pipelines

Implemented in `server/src/controllers/analyticsController.ts`:
1. **Lost vs Found, Open & Recovery Rate:** `$match` by `tenantId` -> `$group` with conditional `$cond` sums.
2. **Category-Wise Distribution:** `$match` -> `$group` by `$item.category` -> `$project` -> `$sort`.
3. **Location Hotspots:** `$match` -> `$group` by `$locationId` -> `$lookup` from `locations` -> `$unwind` -> `$project` formatted building/area label.
4. **30-Day Recovery Trends:** `$match` (last 30 days) -> `$group` by `$dateToString` (`%Y-%m-%d`) -> `$sort` chronologically.

## 4. Query Optimization (`explain("executionStats")`)

Run `npm run explain:queries` against a running MongoDB instance to execute `server/src/scripts/explainQueries.ts`, which inspects `IXSCAN` winning plans, `totalKeysExamined`, and `totalDocsExamined` for matching candidate selection, open tenant reports, and top-ranked match queries.
