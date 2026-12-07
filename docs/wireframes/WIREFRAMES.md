# FindIt UI/UX Wireframes & Design System

## 1. Visual Identity & Tokens
- **Primary Surface:** Deep Navy (`#0B192C` / `#07111F`) for navigation chrome, hero canvas, and authoritative actions.
- **Content Surface:** Off-white (`#F8FAFC`) canvas with crisp white (`#FFFFFF`) elevated cards (`rounded-2xl`, subtle slate border).
- **Accent:** Restrained Teal (`#0D9488` / `#14B8A6`) for active matches, recovery indicators, and primary highlights; Soft Rose (`#FB7185`) for Lost badges; Amber (`#F59E0B`) for private verification & pending states.
- **Typography:** `Plus Jakarta Sans` + `Inter` system fallback with strict semantic heading hierarchy (`h1` -> `h2` -> `h3`).

## 2. Information Architecture
- **Public Marketing Layout:** Sticky glass navbar + 3D R3F Hero (with reduced-motion & static fallback) + 11 narrative sections animated via GSAP/ScrollTrigger & Lenis + Footer.
- **Campus User Sidebar (`/app/*`):** Dashboard, Browse Items, Report Lost, Report Found, My Reports, My Matches, My Claims, Notifications (live unread badge), Profile. Zero administrative links exposed.
- **College Admin Sidebar (`/college-admin/*`):** Overview, Lost & Found Reports, Claims Review (side-by-side private clue vs claimant proof), Campus Users, Campus Locations, Analytics (Recharts), Settings, plus Security Desk Found Report shortcut.
- **Platform Admin Sidebar (`/platform-admin/*`):** Platform Overview, All Colleges, Create College, College Admins, Platform Analytics, Audit Logs.
