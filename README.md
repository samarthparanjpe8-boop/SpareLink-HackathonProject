# SpareLink — Industry-Specific Industrial Spare Parts Marketplace with AI Intelligence

> **"Find the Part. Reduce the Stoppage."**

SpareLink is a full-stack B2B industrial spare-parts discovery, procurement, and AI demand-intelligence platform designed around industry-specific machinery, component taxonomies, specialised supplier classifications, confirmed transaction histories, and grounded AI assistance.

For the original engineering blueprint, see [`IMPLEMENTATION.md`](IMPLEMENTATION.md).

---

## Table of Contents

1. [Core Capabilities & USPs](#1-core-capabilities--usps)
2. [Tech Stack](#2-tech-stack)
3. [Repository Structure](#3-repository-structure)
4. [Industry Verticals & Supplier Classifications](#4-industry-verticals--supplier-classifications)
5. [Roles, Auth & Security Model](#5-roles-auth--security-model)
6. [Environment Variables](#6-environment-variables)
7. [Local Setup & Database Seeding](#7-local-setup--database-seeding)
8. [Frontend Routes & Key Features](#8-frontend-routes--key-features)
9. [Backend REST API Reference (`/api/v1`)](#9-backend-rest-api-reference-apiv1)
10. [Database Models & AI Architecture](#10-database-models--ai-architecture)
11. [Testing & Verification](#11-testing--verification)
12. [Deployment (Render + Vercel + MongoDB Atlas)](#12-deployment-render--vercel--mongodb-atlas)
13. [Troubleshooting & Notes](#13-troubleshooting--notes)

---

## 1. Core Capabilities & USPs

- **Industry-Specific Discovery:** One reusable marketplace dynamically adapted to **10 industrial verticals**, their subcategories, machinery types, and component categories.
- **Specialised Supplier Network:** Suppliers are classified across **8 distinct types** (OEM, Authorised Dealer, Distributor, Industry-Specialised, General Dealer, Repair & Maintenance, Refurbished/Used, Custom Manufacturing) with multi-industry, brand, and geospatial coverage.
- **Procurement Request-to-Transaction Lifecycle:** Full workflow (`pending` → `quoted` → `accepted` → `processing` → `completed`, plus `rejected` / `cancelled`). Accepting a request atomically creates a confirmed `Transaction` record.
- **SpareLink Intelligence (AI Transaction Analysis & Forecasting):** Separates 100% factual MongoDB aggregations from statistical **WMA + SES** demand estimates with confidence badges, uncertainty bands, and strict insufficient-data guards.
- **SpareLink AI Assistant (Grounded Chatbot):** Role-scoped assistant available as a floating widget and full-page view inside both dashboards. Returns crisp executive summaries paired with **structured UI cards** (Stockout Risks, Demand Estimates, Parts, Suppliers, Requests, and Transactions) built strictly from authenticated database queries.
- **Light & Dark Mode:** Persistent theme toggle (`sparelink_theme`) available in both Factory Settings and Supplier Settings with zero-flash pre-hydration initialization.

---

## 2. Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`frontend/`)** | Next.js 16.5.3 (App Router, Turbopack, Cache Components), React 19.3.1, **JavaScript (`.js`/`.jsx`)**, Tailwind CSS v4, Recharts, Leaflet & React Leaflet (OpenStreetMap), Lucide React, Radix UI, React Hook Form + Zod |
| **Backend (`backend/`)** | Node.js, Express 4, MongoDB & Mongoose 8, JWT, bcrypt, Multer + Cloudinary (optional, local fallback), Nodemailer (SMTP forgot/reset password), Helmet, CORS, Express Rate Limit, Zod, Morgan/Pino |
| **AI** | Google Gemini API (`@google/generative-ai`, default `gemini-3.5-flash-lite`) called exclusively from the backend + deterministic WMA/SES statistical forecasting engine |
| **Testing** | Node.js built-in test runner (`node --test`), Vitest, Supertest, `mongodb-memory-server`, live end-to-end smoke script |
| **Deployment** | Frontend on **Vercel** (`frontend/vercel.json`), Backend on **Render** (`backend/render.yaml`), Database on **MongoDB Atlas** |

> **Pure JavaScript Frontend & Slim Dependencies:** The frontend has been converted from TypeScript (170 `.ts`/`.tsx` files) to pure `.js`/`.jsx` (`jsconfig.json`, `next.config.mjs`) and trimmed from **465** packages down to **157** packages (removed `typescript`, `@types/*`, `eslint`, and `eslint-config-next`) with `optimizePackageImports: ["lucide-react", "recharts", "radix-ui"]` and `images: { unoptimized: true }`.

---

## 3. Repository Structure

The repository is cleanly segregated into two standalone packages:

```text
SpareLink-HackathonProject/
├── .gitignore                 # Ignores node_modules, .next, .env*, uploads, USERS_AND_DATA.md
├── IMPLEMENTATION.md          # Detailed product & architecture blueprint
├── README.md                  # This guide
├── USERS_AND_DATA.md          # Local gitignored snapshot of DB collections & user accounts
├── frontend/                  # Standalone Next.js 16 (JavaScript) app
│   ├── jsconfig.json
│   ├── next.config.mjs
│   ├── package.json           # 157 total packages, 0 peer-dep conflicts
│   ├── package-lock.json
│   ├── vercel.json
│   ├── .env.example
│   ├── .env.local             # Local only (gitignored)
│   ├── public/
│   └── src/
│       ├── app/               # App Router pages (39 routes: public, auth, factory, supplier)
│       ├── components/
│       │   ├── auth/          # TagListInput, registration helpers
│       │   ├── chatbot/       # ChatWindow, ChatMessageBody, FloatingChatWidget
│       │   ├── common/        # Badge, Button, Modal, ConfirmDialog, DataTable, ThemeToggleCard, etc.
│       │   ├── factory/       # Factory workspace views & maps
│       │   ├── industry/      # IndustrySwitcher
│       │   ├── intelligence/  # Forecast charts, confidence badges, disclaimers
│       │   ├── landing/       # Hero, verticals, intelligence, assistant, benefits, live stats
│       │   ├── layout/        # PublicNavbar, Footer, DashboardLayout, SidebarNav, ProtectedRoute
│       │   ├── parts/         # PartCard, PartIllustration
│       │   ├── public/        # PageIntro, Breadcrumbs, FilterControls
│       │   ├── supplier/      # SupplierPageHeader, PartForm
│       │   └── suppliers/     # SupplierCard, SupplierLocationMap
│       ├── constants/         # Routes, industries, supplier types, statuses
│       ├── hooks/
│       ├── lib/               # API wrapper, formatters, geo, validators, site cache
│       ├── providers/         # AppProviders, AuthProvider, IndustryProvider, NotificationProvider, ThemeProvider
│       └── services/          # REST API client modules & response normalizers
└── backend/                   # Standalone Node.js / Express / MongoDB API
    ├── package.json
    ├── render.yaml
    ├── tester.md
    ├── .env.example
    ├── .env                   # Local only (gitignored)
    ├── tests/                 # Part 1 integration tests + tests/part2/ Vitest suites
    └── src/
        ├── app.js             # Express middleware, CORS, Helmet, rate limits, routes
        ├── server.js          # HTTP listener & MongoDB connection bootstrap
        ├── ai/                # ai.*, chatbot.*, forecast.*, prompt.*, recommendation.*, transaction-analysis.*
        ├── config/            # env.js, db.js, cors.js, gemini.js
        ├── constants/         # roles.js, statuses.js, supplierTypes.js
        ├── controllers/
        ├── middlewares/       # auth, validate, upload, error, rateLimit, aiRateLimit
        ├── models/            # 11 Mongoose models
        ├── routes/            # /api/v1 route modules
        ├── scripts/           # smokeAllApis.js, testAiWithDb.js
        ├── seeds/             # industries.seed.js, demo.seed.js, admin.seed.js
        ├── services/
        ├── utils/
        └── validators/
```

---

## 4. Industry Verticals & Supplier Classifications

### 10 Seeded Industry Verticals
1. Agriculture and Agro Processing
2. Pharmaceutical Industry
3. Automotive Industry
4. Food and Beverage Processing
5. Textile Industry
6. Chemical and Petrochemical Industry
7. General Manufacturing and Engineering
8. Electronics and Electrical Manufacturing
9. Paper, Printing and Packaging
10. Plastics and Rubber Industry

### 8 Supplier Classifications
- `general_dealer` — General Industrial Spare-Part Dealer
- `industry_specialised` — Industry-Specialised Supplier
- `oem_supplier` — OEM Supplier
- `industrial_distributor` — Industrial Distributor
- `authorised_dealer` — Authorised Dealer
- `repair_maintenance` — Repair and Maintenance Provider
- `refurbished_used` — Refurbished and Used Spare-Part Dealer *(explicit amber condition badges)*
- `custom_manufacturing` — Custom Manufacturing Supplier

---

## 5. Roles, Auth & Security Model

- **Frontend exposes ONLY two roles:** `factory` and `supplier`. There is **no admin login, admin signup, or admin dashboard** in the frontend.
- **Singular Backend-Only Admin:**
  - Enforced at the MongoDB level via a partial unique index on `{ role: 1 }` where `role === 'admin'`.
  - Provisioned strictly from `backend/.env` (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) via `npm run seed:admin`.
  - `ADMIN_PASSWORD` must be **at least 8 characters**.
  - Public `POST /api/v1/auth/login` explicitly blocks admin accounts with `403 ADMIN_LOGIN_DISABLED`.
- **Auth & API Security:**
  - Passwords hashed with `bcrypt`.
  - JWT authentication & role/ownership enforcement on every protected endpoint.
  - Cross-company data isolation across requests, transactions, analytics, forecasts, notifications, and chat history.
  - Forgot/reset password uses hashed single-use reset tokens with expiration and anti-enumeration `200` responses.
  - Rate limiting on general API, auth, AI, and chat routes.
  - `GEMINI_API_KEY`, `JWT_SECRET`, `SMTP_PASS`, and `CLOUDINARY_API_SECRET` are strictly backend-only and never exposed to the frontend.

---

## 6. Environment Variables

### Backend (`backend/.env` — copy from [`backend/.env.example`](backend/.env.example))

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | No | `development` (default), `test`, or `production` |
| `PORT` | No | API port (default `5000`) |
| `MONGODB_URI` | Yes | MongoDB Atlas or local connection URI |
| `JWT_SECRET` | Yes | Secret for signing JWTs (≥ 16 chars dev, ≥ 32 chars prod) |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) |
| `CLIENT_ORIGIN` | Yes (prod) | Comma-separated allowed frontend origins (e.g. `http://localhost:3000`) |
| `GEMINI_API_KEY` | Optional | Google Gemini API key for AI Assistant & explanations (falls back deterministically when unset) |
| `GEMINI_MODEL` | No | Gemini model name (default `gemini-3.5-flash-lite`) |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Optional | Cloud media storage for logos, docs & part images (local `uploads/` fallback in dev) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Optional | Nodemailer SMTP config (e.g. Mailtrap) for forgot/reset password emails |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Optional | Singular backend-only admin (`ADMIN_PASSWORD` must be ≥ 8 chars) |

### Frontend (`frontend/.env.local` — copy from [`frontend/.env.example`](frontend/.env.example))

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Backend API base URL (e.g. `http://localhost:5000/api/v1`) |
| `NEXT_PUBLIC_AUTH_DEMO_MODE` | No | `false` to connect to the live API (`true` enables local demo sessions) |

---

## 7. Local Setup & Database Seeding

### 1. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edit backend/.env with MONGODB_URI, JWT_SECRET, and optional GEMINI/SMTP/CLOUDINARY/ADMIN values

npm run seed:industries    # Seeds the 10 industry verticals (idempotent)
npm run seed:demo          # Seeds 450 demo documents across all collections
npm run seed:admin         # Provisions the singular backend-only admin (ADMIN_PASSWORD >= 8 chars)
# Optional: npm run seed:admin -- --token   # Also prints a backend CLI JWT

npm run dev                # Development server with nodemon at http://localhost:5000
# or: npm start            # Production server
```

#### Seeded Demo Accounts (`@sparelink.test`)
- **Factories:** `factory1@sparelink.test` … `factory10@sparelink.test`
- **Suppliers:** `supplier1@sparelink.test` … `supplier10@sparelink.test`
- **Password:** `Password123!`
- *(A complete local snapshot of all live MongoDB accounts and collection counts is stored in `USERS_AND_DATA.md`, which is gitignored.)*

### 2. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
# Confirm NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
# Confirm NEXT_PUBLIC_AUTH_DEMO_MODE=false

npm run dev                # Development server at http://localhost:3000
# or for faster production serving:
npm run build
npm run start
```

> **Performance tip for Windows users:** If the repo lives on an external USB HDD (like `F:`), `npm install` of thousands of small JS files is much slower than on an NVMe SSD (`C:`). Copying the repo to an SSD (e.g. `C:\dev\SpareLink-HackathonProject`) runs `npm install` (157 packages) in **~28 seconds** and `next build` in **~1–2 seconds**.

---

## 8. Frontend Routes & Key Features

39 App Router routes are built and verified:

- **Public:** `/`, `/industries`, `/industries/[slug]`, `/suppliers`, `/suppliers/[id]`, `/parts`, `/parts/[id]`
- **Auth (Factory & Supplier only):** `/login`, `/register/factory`, `/register/supplier`, `/forgot-password`, `/reset-password/[token]`
- **Factory Dashboard (`/factory/*`):** `overview`, `parts`, `industries`, `suppliers`, `requests`, `transactions`, `intelligence`, `assistant`, `saved-suppliers`, `profile`, `settings`
- **Supplier Dashboard (`/supplier/*`):** `overview`, `inventory`, `inventory/new`, `inventory/[id]/edit`, `requests`, `industries`, `customers`, `transactions` (with CSV export), `intelligence`, `assistant`, `analytics`, `profile`, `settings`
- **UI Utility:** `/dev/ui`

**Notable Frontend Features:**
- **Dark Mode:** Accessible switch (`role="switch"`) inside `/factory/settings` and `/supplier/settings`, powered by `ThemeProvider`, CSS custom properties (`html[data-theme="dark"]` in `globals.css`), and a pre-hydration init script to prevent theme flicker.
- **Floating & Full-Page AI Assistant:** Responsive card sizing (`compact` 2×2 / single-column grids in the floating widget; full multi-column grids on `/factory/assistant` & `/supplier/assistant`) plus a safe Markdown-lite renderer (`ChatMessageBody.jsx`) for older saved conversations.
- **Visual Honesty:** Solid series represent verified confirmed transactions; dashed series and shaded bands represent statistical estimates with explicit disclaimers.

---

## 9. Backend REST API Reference (`/api/v1`)

| Group | Method & Endpoint | Auth | Notes |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health` | Public | DB status & `aiConfigured` flag |
| **Auth** | `POST /auth/register/factory` | Public | Registers factory user + `FactoryProfile` |
| | `POST /auth/register/supplier` | Public | Multipart supported (`logo`, `verificationDocuments`) |
| | `POST /auth/login` | Public | Blocks `role === 'admin'` (`403 ADMIN_LOGIN_DISABLED`) |
| | `POST /auth/forgot-password` | Public | Dispatches SMTP reset token (anti-enumeration `200`) |
| | `POST /auth/reset-password/:token` | Public | Resets password from valid unexpired token |
| | `GET /auth/me` | Protected | Returns authenticated `user` + role `profile` |
| **Taxonomy** | `GET /industries` | Public | Lists all active industry verticals |
| | `GET /industries/stats` | Public | Live DB counts for landing page |
| | `GET /industries/:id` | Public | Accepts MongoDB ObjectId or slug |
| | `GET /industries/:id/categories` | Public | Subcategories, machinery, component categories |
| | `POST /industries`, `PUT /industries/:id` | Admin | Backend-only taxonomy management |
| | `GET /supplier-types` | Public | Lists all 8 canonical supplier classifications |
| **Suppliers** | `GET /suppliers` | Public | Filter by industry, type, category, brand, city, state, verified, geo radius |
| | `GET /suppliers/:id` | Public | Profile + paginated active listings |
| | `PUT /suppliers/profile` | Supplier | Updates profile, media & synced `contactName`/`contactPhone` |
| **Factories** | `PUT /factories/profile` | Factory | Updates profile, industries, preferences & contact fields |
| | `GET /factories/saved-suppliers` | Factory | Lists saved suppliers |
| | `POST /factories/saved-suppliers` | Factory | Bookmarks a supplier |
| | `DELETE /factories/saved-suppliers/:supplierId` | Factory | Removes saved supplier (also supports body) |
| **Inventory & Search** | `GET /parts`, `GET /search` | Public | Full filtering, facets (`categories`, `brands`), geo distance, pagination |
| | `GET /parts/:id` | Public | Detailed listing with specs, supplier & industries |
| | `POST /parts` | Supplier | Creates listing (supports image upload) |
| | `PUT /parts/:id` | Supplier | Owner only |
| | `PATCH /parts/:id/stock` | Supplier | Updates quantity & recomputes availability status |
| | `DELETE /parts/:id` | Supplier | Soft-deletes when referenced by requests/transactions |
| **Requests & Transactions** | `POST /requests` | Factory | Creates procurement request |
| | `GET /requests/my` | Factory | Factory's submitted requests |
| | `GET /requests/incoming` | Supplier | Supplier's received requests |
| | `GET /requests/:id` | Owner | Owning factory, supplier, or admin |
| | `PATCH /requests/:id/accept` | Supplier | Atomically confirms request & creates `Transaction` |
| | `PATCH /requests/:id/reject` | Supplier | Mandatory `rejectionReason` |
| | `PATCH /requests/:id/status` | Supplier | Transitions: `quoted`, `processing`, `completed` |
| | `PATCH /requests/:id/cancel` | Factory | Cancels `pending` or `quoted` requests |
| | `GET /transactions`, `GET /transactions/:id` | Owner | Confirmed procurement ledger only |
| **Geo** | `GET /geo/nearby-suppliers` | Protected | MongoDB `2dsphere` / `$geoNear` radius discovery |
| **Notifications** | `GET /notifications` | Protected | List + `unreadCount` |
| | `PATCH /notifications/:id/read` | Protected | Mark single read |
| | `PATCH /notifications/read-all` | Protected | Mark all read |
| **Analytics** | `GET /analytics/factory` | Factory | Factual aggregations (requests, spend, categories, trends) |
| | `GET /analytics/supplier` | Supplier | Factual sales, `customers`, `revenueByCategory`, `stockMovementSummary` |
| **AI & Intelligence** | `GET /ai/insights` | Protected | Historical analysis + top forecasts |
| | `GET /ai/transaction-analysis` | Protected | Factual interval/volume/spend aggregations |
| | `GET /ai/demand-forecast` | Protected | WMA/SES estimates + insufficient-data parts |
| | `GET /ai/reorder-recommendations` | Factory | Actionable estimates with plain-language explanations |
| | `GET /ai/industry-demand` | Protected | Privacy-gated aggregate (`≥ 3` distinct factories) |
| | `GET /ai/supplier-insights` | Supplier | Stockout risks, slow-moving SKUs (90d), forecasts |
| | `POST /ai/chat` | Protected | Role-scoped tool-calling assistant returning text + structured cards |
| | `GET /ai/chat/history` | Protected | Saved conversations (90-day TTL) |
| | `DELETE /ai/chat/history/:id` | Protected | Deletes owned conversation |

---

## 10. Database Models & AI Architecture

### 11 Mongoose Models (`backend/src/models/`)
`User` · `Industry` · `FactoryProfile` · `SupplierProfile` · `SparePart` · `SparePartRequest` · `Transaction` · `SavedSupplier` · `Notification` · `ChatConversation` · `AIForecast`

### AI & Forecasting Rules (`backend/src/ai/`)
- **MongoDB Aggregation Pipelines** compute all factual metrics (`transaction-analysis.service.js`).
- **Statistical Forecasting Engine (`forecast.service.js`):**
  - Uses **Weighted Moving Average (WMA)** + **Simple Exponential Smoothing (SES, α = 0.4)** with IQR outlier winsorization.
  - Requires **at least 3 confirmed transactions per spare part**; otherwise returns `insufficient_data` explaining how many more transactions are needed.
  - Forecasts are persisted separately in `AIForecast` and never mixed with actual transactions.
- **Privacy Threshold:** `GET /api/v1/ai/industry-demand` suppresses any slice with fewer than **3 distinct factories**.
- **Chatbot (`chatbot.service.js` + `prompt.service.js`):**
  - Uses role-scoped backend tools (`SEARCH_PARTS`, `FIND_SUPPLIERS`, `GET_TRANSACTION_HISTORY`, `ANALYSE_PURCHASES`, `PREDICT_DEMAND`, `GET_PENDING_REQUESTS`, `ANALYSE_INVENTORY`, `GET_RESTOCK_RECOMMENDATIONS`).
  - Gemini (`gemini-3.5-flash-lite`) writes concise 1–3 sentence grounded takeaways only; numeric values and UI cards (`parts`, `suppliers`, `stockoutRisks`, `forecasts`, `requests`, `transactions`) come straight from verified MongoDB records.
  - Deterministic fallbacks keep AI endpoints working cleanly even when `GEMINI_API_KEY` is unavailable or times out.

---

## 11. Testing & Verification

Run backend suites **sequentially** inside `backend/`:

```powershell
cd backend
npm test             # Part 1 integration tests (Auth, Classification, Inventory & Search) — 8 tests
npm run test:part2   # Part 2 Vitest suites (Requests, Txns, Geo, Notifs, Analytics, AI, Admin/Reset) — 13 tests
npm run test:smoke   # Live end-to-end smoke test across every /api/v1 route (auto-cleans temp data) — 52 checks
npm run test:ai:db   # Verifies live Gemini + MongoDB Atlas AI endpoints
```

Frontend build verification inside `frontend/`:

```powershell
cd frontend
npm run build        # Verifies all 39 App Router routes compile and prerender cleanly
```

*(Automated test suites set `NODE_ENV=test`, disabling live Cloudinary/Gemini network calls unless explicitly enabled. All 8 Part 1 tests, 13 Part 2 tests, 52 live smoke checks, and all 39 Next.js routes have been verified passing.)*

---

## 12. Deployment (Render + Vercel + MongoDB Atlas)

### 1. Database — MongoDB Atlas
- Create a cluster, allow Render outbound IPs (or `0.0.0.0/0`), and copy the SRV URI into `MONGODB_URI`.
- Seed taxonomy once with `npm run seed:industries` (and optionally `npm run seed:admin`).

### 2. Backend — Render ([`backend/render.yaml`](backend/render.yaml))
- **Root Directory:** `backend`
- **Build Command:** `npm ci`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/v1/health`
- **Environment Variables:** Set `NODE_ENV=production`, `PORT=5000`, `MONGODB_URI`, `JWT_SECRET` (≥ 32 chars), `JWT_EXPIRES_IN=7d`, `CLIENT_ORIGIN` (comma-separated Vercel URLs), `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, plus optional `CLOUDINARY_*`, `SMTP_*`, and `ADMIN_*`.

### 3. Frontend — Vercel ([`frontend/vercel.json`](frontend/vercel.json))
- **Root Directory:** `frontend`
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`
- **Environment Variables:**
  - `NEXT_PUBLIC_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`
  - `NEXT_PUBLIC_AUTH_DEMO_MODE=false`

---

## 13. Troubleshooting & Notes

- **Admin password validation error:** `npm run seed:admin` requires `ADMIN_PASSWORD` to be at least 8 characters. Update `backend/.env` and re-run.
- **Admin login returns `403 ADMIN_LOGIN_DISABLED`:** Expected behavior — public login is strictly for `factory` and `supplier`. Use `npm run seed:admin -- --token` for backend CLI access.
- **Mailtrap / SMTP password reset emails:** Sandboxed Mailtrap catches all emails in your inbox; live sending requires a verified sender domain matching `SMTP_FROM`.
- **Gemini `404` on older model names:** Set `GEMINI_MODEL=gemini-3.5-flash-lite` in `backend/.env`.
- **Slow `npm install` on Windows USB drives:** Move/clone the repository to an internal SSD (`C:`) for fast local installs and builds.
- **PowerShell 5.1:** Use `;` instead of `&&` / `||` when chaining commands.
