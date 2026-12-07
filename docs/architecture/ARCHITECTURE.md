# FindIt System & Multi-Tenant Architecture

## 1. Container Architecture

FindIt runs across three isolated Docker containers communicating exclusively over a private bridge network (`findit_net`). Only the Nginx `web` container exposes host port `8080`. MongoDB is never exposed to the host by default.

```mermaid
flowchart TB
  subgraph Host["Host Machine"]
    Port8080["http://localhost:8080"]
  end

  subgraph Net["Docker Private Network (findit_net)"]
    Web["Container 1: web (Nginx 1.27 Alpine)\n- Static React bundle + Prerendered SEO HTML\n- SPA fallback & gzip\n- Reverse proxy /api/* -> api:5000"]
    Api["Container 2: api (Node 20 + Express + TS)\n- JWT + CSRF + RBAC + Tenant Isolation\n- Weighted Smart Matching Engine\n- Atomic Claims & Local Image Uploads"]
    Mongo["Container 3: mongo (MongoDB 7.0)\n- Database: findit (9 collections)\n- Compound & Text Indexes\n- Aggregation Pipelines"]
  end

  Vol1[("mongo_data volume")]
  Vol2[("uploads_data volume")]

  Port8080 --> Web
  Web -->|"/api/v1/*"| Api
  Api -->|"mongodb://mongo:27017/findit"| Mongo
  Api --> Vol2
  Mongo --> Vol1
```

## 2. Request & Security Flow

```mermaid
sequenceDiagram
  participant U as Browser
  participant N as Nginx (web)
  participant A as Express API (api)
  participant M as MongoDB (mongo)

  U->>N: POST /api/v1/reports (HttpOnly JWT Cookie + X-CSRF-Token)
  N->>A: Proxy to http://api:5000/api/v1/reports
  A->>A: Helmet -> CORS -> NoSQL Sanitize -> RateLimit -> CSRF Check
  A->>A: requireAuth (Verify JWT & Active User/College)
  A->>A: requireTenant (Bind req.auth.tenantId; block spoofing)
  A->>A: validateBody (Zod schema)
  A->>M: Insert Report with verified tenantId
  A->>M: Query opposite-type OPEN reports in same tenantId
  A->>A: Weighted Matching Engine (normalize & rank top 5)
  A->>M: Upsert Match docs & Insert Notifications
  A-->>N: 201 Created { report, matchesGenerated }
  N-->>U: JSON Response
```

## 3. Multi-Tenant Isolation Model

FindIt uses the **Shared Database, Shared Collections with Discriminator (`tenantId`)** pattern:
- The `colleges` collection acts as the tenant registry (`_id` is the `tenantId`).
- Every college-owned collection (`users`, `locations`, `reports`, `matches`, `claims`, `notifications`, `auditlogs`) stores `tenantId: ObjectId`.
- `requireTenant` rejects any request where client-supplied `x-tenant-id`, `req.body.tenantId`, or `req.query.tenantId` differs from the authenticated JWT's `tenantId`.
- All queries construct filters using `tenantScope(req, filter)` so omitting a tenant filter is structurally avoided.

## 4. Three-Tier Role-Based Access Control (RBAC)

- **Platform Admin (`scope: 'PLATFORM'`):** Stored in a dedicated `platformadmins` collection with a separate `/auth/platform-login` endpoint. Cannot be escalated from a college user account.
- **College Admin (`scope: 'COLLEGE', role: 'COLLEGE_ADMIN'`):** Scoped strictly to their own `tenantId`. Reviews claims, views private verification clues, moderates reports, manages campus locations and users, and views college analytics.
- **Campus User (`scope: 'COLLEGE', role: 'CAMPUS_USER'`):** Scoped strictly to their own `tenantId`. Files lost/found reports, browses campus reports, inspects match score breakdowns, and submits ownership claims.
