# FindIt – A Multi-College Smart Lost and Found Management Platform
## Academic Project Report (NoSQL Databases)

---

## 1. Introduction
FindIt is a multi-tenant, Dockerized full-stack web application designed to modernize campus lost-and-found management across multiple educational institutions using a single MongoDB-backed platform. Each institution operates in a logically isolated environment with its own students, campus locations, lost/found reports, automated match recommendations, claim verification workflows, and analytics.

## 2. Problem Statement
Educational campuses typically manage lost and found belongings through informal WhatsApp groups, physical notice boards, or paper logbooks. These ad-hoc channels suffer from:
1. Poor searchability and rapid message burial.
2. Lack of structured item attributes or automated matching.
3. Public exposure of identifying details, enabling fraudulent claims.
4. No centralized institutional analytics or auditability.

## 3. Objectives
1. Design a practical multi-tenant NoSQL schema in MongoDB (`findit`) with strict `tenantId` isolation across 9 collections.
2. Implement a deterministic, explainable weighted matching engine comparing opposite-type open reports within a college.
3. Build a secure, atomic ownership claim and physical handover verification workflow.
4. Demonstrate MongoDB CRUD, compound/text indexing, `explain("executionStats")`, and aggregation pipelines.
5. Package the complete application in a self-hosted 3-container Docker Compose stack with persistent volumes and SEO-ready public pages.

## 4. Existing System
Existing campus approaches consist of unstructured chat groups, email broadcasts, or isolated single-college CRUD spreadsheets. None provide multi-tenant governance, explainable automated matching, private verification clues, or atomic handover locking.

## 5. Proposed System
FindIt introduces a centralized multi-college SaaS architecture:
- **Shared Database, Shared Collections (`tenantId`):** Efficient scaling across colleges without database-per-tenant operational overhead.
- **Three-Tier RBAC:** Separate `PlatformAdmin` identity collection, `COLLEGE_ADMIN` governance, and `CAMPUS_USER` self-service.
- **Explainable Smart Matching:** 6-criterion weighted scoring with missing-field denominator normalization.
- **Atomic State Transitions:** Conditional MongoDB `findOneAndUpdate` guards prevent double-reservation and duplicate handovers.

## 6. Requirements Analysis
- **Functional:** College onboarding, code/domain/approval registration, lost & found reporting with local image uploads, multi-facet search & pagination, automated matching, private claim verification, in-app notifications, and aggregation analytics.
- **Non-Functional:** Strict tenant isolation, bcrypt password hashing, HttpOnly JWT cookies + double-submit CSRF, NoSQL injection sanitization, magic-byte file verification, responsive design, and SEO prerendering.

## 7. Architecture
FindIt deploys three containers on a private bridge network (`findit_net`): `web` (Nginx + React production build on port `8080`), `api` (Node.js + Express + TypeScript on internal port `5000`), and `mongo` (MongoDB 7.0, unexposed to host). See `docs/architecture/ARCHITECTURE.md` for full Mermaid diagrams.

## 8. Database Design
Nine MongoDB collections (`colleges`, `platformadmins`, `users`, `locations`, `reports`, `matches`, `claims`, `notifications`, `auditlogs`) demonstrate strategic embedding (`item`, `images`, `privateVerification`, `statusHistory`, `scoreBreakdown`) alongside normalized `ObjectId` references (`tenantId`, `reporterId`, `locationId`, `lostReportId`, `foundReportId`). See `docs/database-design/DATABASE_DESIGN.md`.

## 9. Matching Algorithm
Six weighted criteria total 100 points: Category (25), Name & Fuzzy Keywords (25), Hierarchical Location (20), Date Proximity (15), Colour (10), and Brand/Model (5). Optional missing fields are excluded from `maxPossible` and normalized to 100. Scores 80–100 are classified `STRONG`, 60–79 `POSSIBLE`, and <60 discarded. See `docs/matching-algorithm/MATCHING_ALGORITHM.md`.

## 10. Implementation
- **Backend (`server/`):** Modular Express TypeScript architecture with Mongoose models, Zod validators, Multer + magic-byte upload service, matching engine, atomic claim service, and idempotent demo seeder (`VIT Chennai`, `CUSAT`, `Amrita University`).
- **Frontend (`client/`):** React 18 + Vite + Tailwind CSS + TanStack Query + Recharts + lazy-loaded React Three Fiber 3D hero + GSAP/ScrollTrigger + Lenis smooth scroll + post-build SEO prerenderer.

## 11. Testing Methodology
1. **Unit Tests:** Controlled tests on `matchingEngine` covering exact, fuzzy, weak, non-matching, date window, category mismatch, missing optional fields, same-type, and cross-tenant scenarios.
2. **Integration Tests (Vitest + Supertest + MongoDB Memory Server):** Authentication, RBAC, tenant isolation spoofing attacks, report CRUD, match deduplication, and atomic claim/handover concurrency.
3. **End-to-End & Docker Tests:** Playwright browser verification and `scripts/verify-docker.sh` container/volume persistence checks.

## 12. Results

### Table 12.1: Query Execution Performance (`explain("executionStats")`)
*(Populate with actual local Docker execution measurements by running `npm run explain:queries`.)*

| Query Pattern | Index Used | Stage (`IXSCAN`/`COLLSCAN`) | `totalKeysExamined` | `totalDocsExamined` | Execution Time (ms) |
|---|---|---|---|---|---|
| Matching Candidate Retrieval | `{ tenantId: 1, "item.category": 1, eventDate: -1 }` | *(Run locally)* | *(Run locally)* | *(Run locally)* | *(Run locally)* |
| Tenant Open Lost Reports | `{ tenantId: 1, type: 1, status: 1 }` | *(Run locally)* | *(Run locally)* | *(Run locally)* | *(Run locally)* |
| Top-5 Ranked Matches | `{ tenantId: 1, score: -1, status: 1 }` | *(Run locally)* | *(Run locally)* | *(Run locally)* | *(Run locally)* |

## 13. Conclusion
FindIt demonstrates that a well-structured NoSQL document model with compound indexing, strict backend tenant enforcement, deterministic weighted matching, and atomic conditional updates can deliver a fast, private, and auditable multi-college lost-and-found platform without external cloud dependencies.

## 14. Future Enhancements
- Optional SMTP/email verification and push notifications for production deployments.
- Visual similarity scoring via local ONNX image embeddings as an optional tie-breaker.
- Scheduled expiration jobs for unrecovered reports older than 90 days.
- QR-code printable handover receipts at campus security desks.

## 15. References
1. MongoDB Documentation — Data Modeling, Compound Indexes & Aggregation Pipeline (`mongodb.com/docs`).
2. Express.js Security Best Practices (`expressjs.com/en/advanced/best-practice-security.html`).
3. OWASP Cheat Sheet Series — Multi-Tenant Architecture, CSRF Prevention, and File Upload Security.
4. Docker Compose Specification (`docs.docker.com/compose`).
