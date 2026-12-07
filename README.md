# FindIt – A Multi-College Smart Lost and Found Management Platform

> **"One platform. Multiple colleges. Lost things found."**

FindIt is a production-quality, Dockerized, multi-tenant campus Lost & Found management platform built with **React, TypeScript, Vite, Tailwind CSS, Three.js (React Three Fiber), GSAP, Lenis, Node.js, Express, and MongoDB**. It demonstrates practical NoSQL document modelling, strict college-wise tenant isolation, deterministic weighted item matching, atomic claim handovers, local persistent image storage, and MongoDB aggregation analytics.

**Repository Topics:** `lost-and-found`, `campus`, `college`, `multi-tenant`, `mongodb`, `nosql`, `react`, `nodejs`, `express`, `javascript`, `docker`, `docker-compose`, `full-stack`, `web-application`, `item-matching`

---

## Abstract & Problem Statement

Colleges and universities typically rely on fragmented WhatsApp groups, physical notice boards, and paper registers to track lost and found items. Reports are quickly buried, public photo sharing compromises ownership verification, and campus security desks have no audit trail or analytics.

**FindIt** replaces disconnected campus channels with a single centralized multi-tenant platform where every participating institution operates inside a logically isolated workspace backed by shared MongoDB collections (`tenantId` scoping), an explainable 100-point Smart Matching Engine, and an administrator-verified claim and handover pipeline.

## Objectives & Core Features

- **Strict Multi-Tenant Isolation:** Shared MongoDB collections with backend-verified `tenantId` scoping and tamper detection; separate `PlatformAdmin` identity collection and JWT scope.
- **Weighted Explainable Matching Engine:** Compares opposite-type `OPEN` reports within the same college across Category (25), Name & Fuzzy Keywords (25), Hierarchical Location (20), Date Proximity (15), Colour (10), and Brand/Model (5), normalizing the denominator when optional fields are omitted.
- **Atomic Claim Verification & Handover:** Private verification clues hidden from public endpoints; conditional atomic MongoDB updates (`findOneAndUpdate`) guarantee a found item can never be reserved or handed over to multiple claimants.
- **Local Persistent Image Uploads:** Multer + binary magic-byte validation (JPEG/PNG/WebP), safe UUID paths (`uploads/<tenantId>/<reportId>/<uuid>.<ext>`), path-traversal containment, and tenant-verified streaming — backed by a persistent Docker volume (`uploads_data`) with zero external cloud dependencies.
- **MongoDB Aggregation Analytics:** Live college and platform metrics (category distribution, location hotspots, recovery rate, and 30-day trends) rendered via Recharts.
- **Premium Marketing Landing Page & SEO:** Lazy-loaded React Three Fiber 3D campus matching visualization, GSAP + ScrollTrigger, Lenis smooth scroll, static HTML prerendering, `sitemap.xml`, `robots.txt`, JSON-LD structured data, and `noindex` on private dashboards.

---

## System Architecture

```mermaid
flowchart LR
  Browser["Browser (http://localhost:8080)"] --> Web["web (Nginx + React Production Build)"]
  Web -->|"SPA & Prerendered SEO HTML"| Browser
  Web -->|"/api/v1/* Reverse Proxy"| Api["api (Node.js + Express + TypeScript)"]
  Api -->|"Mongoose ODM (findit_net)"| Mongo["mongo (MongoDB 7.0)"]
  Api -->|"Persistent Photos"| Uploads[("uploads_data volume")]
  Mongo -->|"Persistent BSON Data"| MongoVol[("mongo_data volume")]
```

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, TanStack Query, React Hook Form, Zod, Lucide React, Recharts, Framer Motion, React Three Fiber (`three`), GSAP, Lenis |
| **Backend** | Node.js 20, Express.js, TypeScript, Mongoose ODM, JWT (`HttpOnly` cookie + Bearer), bcryptjs, Multer, Zod, Helmet, Express Rate Limit, Double-Submit CSRF, Swagger UI |
| **Database** | MongoDB 7.0 (`findit` database, 9 collections, compound & text indexes, aggregation pipelines) |
| **Infrastructure** | Docker, Docker Compose, Nginx 1.27 Alpine, Private Bridge Network (`findit_net`), Named Volumes (`mongo_data`, `uploads_data`) |

---

## Quick Start (Docker Compose)

### Prerequisites
- Docker Engine 24+ and Docker Compose v2+

### 1. Configure Environment (Optional)
```bash
cp .env.example .env
```
*(Sensible local demo defaults are already wired in `docker-compose.yml` so you can also start immediately.)*

### 2. One-Command Startup
```bash
docker compose up --build
```
Once all health checks pass, open:
- **Application:** `http://localhost:8080`
- **API Health Check:** `http://localhost:8080/api/v1/health`
- **Swagger / OpenAPI Docs:** `http://localhost:8080/api/v1/docs`

### 3. Stop Containers (Preserves Data)
```bash
docker compose down
```

### 4. Reset All Demo Data (Deletes Volumes)
> **Warning:** Running `docker compose down -v` permanently deletes both the `mongo_data` database volume and the `uploads_data` uploaded images volume.
```bash
docker compose down -v
```

### 5. Offline Package Workflow
To build an offline archive on a machine with internet access:
```bash
bash scripts/export-offline-images.sh
```
Then transfer `findit-images.tar` + the repository to an offline machine:
```bash
docker load -i findit-images.tar
docker compose -f docker-compose.offline.yml up -d
```

---

## Demonstration Accounts (Development Only)

Seeded automatically and idempotently when `DEMO_SEED=true`. All institutions below are **demonstration tenants** with fictional `.demo` accounts.

| Role | College / Scope | College Code | Login URL | Email | Password |
|---|---|---|---|---|---|
| **Platform Admin** | Global Platform | — | `/platform-admin/login` | `platform.admin@findit.demo` | `FindItPlatform#2026` |
| **College Admin** | VIT Chennai (Demo) | `VITCHN2026` | `/c/vit-chennai/login` | `admin@vit.demo` | `CollegeAdmin#2026` |
| **Campus User 1** | VIT Chennai (Demo) | `VITCHN2026` | `/c/vit-chennai/login` | `aarav.nair@vitstudent.demo` | `CampusUser#2026` |
| **Campus User 2** | VIT Chennai (Demo) | `VITCHN2026` | `/c/vit-chennai/login` | `divya.k@vitstudent.demo` | `CampusUser#2026` |
| **College Admin** | CUSAT (Demo) | `CUSAT2026` | `/c/cusat/login` | `admin@cusat.demo` | `CollegeAdmin#2026` |
| **Campus User** | CUSAT (Demo) | `CUSAT2026` | `/c/cusat/login` | `nikhil.t@cusat.demo` | `CampusUser#2026` |
| **College Admin** | Amrita University (Demo) | `AMRITA2026` | `/c/amrita-university/login` | `admin@amrita.demo` | `CollegeAdmin#2026` |
| **Campus User** | Amrita University (Demo) | `AMRITA2026` | `/c/amrita-university/login` | `sneha.i@amrita.demo` | `CampusUser#2026` |

---

## Testing & Verification

```bash
# Standalone zero-dependency Node unit tests (Matching Engine & Image Magic-Bytes)
npm run test:matching

# Backend Vitest + Supertest + MongoDB Memory Server integration suite
npm --prefix server install && npm run test:server

# MongoDB explain("executionStats") query optimization report
npm run explain:queries

# Docker deployment & volume persistence verification
bash scripts/verify-docker.sh

# Playwright E2E browser suite (against running http://localhost:8080)
npm run test:e2e
```

---

## Documentation Index

- [System & Container Architecture](docs/architecture/ARCHITECTURE.md)
- [MongoDB Database Design, Indexes & Aggregations](docs/database-design/DATABASE_DESIGN.md)
- [Smart Matching Algorithm Specification](docs/matching-algorithm/MATCHING_ALGORITHM.md)
- [OpenAPI 3.0 Specification](docs/api/openapi.yaml)
- [UI/UX Wireframes & Component Hierarchy](docs/wireframes/WIREFRAMES.md)
- [Academic Project Report (15 Sections)](docs/report/PROJECT_REPORT.md)

## Troubleshooting

- **Port 8080 already in use:** Change `"8080:80"` in `docker-compose.yml` to another host port (e.g., `"8081:80"`) and update `CORS_ORIGIN`.
- **Uploads not showing after rebuild:** Ensure you ran `docker compose down` (not `-v`) so `uploads_data` remains attached.
- **CSRF 403 on manual curl/Postman tests:** Use `Authorization: Bearer <token>` header for API clients, or include both the `findit_csrf` cookie and `X-CSRF-Token` header.
