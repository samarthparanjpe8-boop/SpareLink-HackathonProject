# SPARELINK — COMPLETE IMPLEMENTATION PLAN

> **Tagline:** *"Find the Part. Reduce the Stoppage."*  
> **Document Purpose:** End-to-end engineering blueprint for a four-developer team and AI coding agents to build **SpareLink** — an industry-specific B2B industrial spare-parts discovery, procurement, and AI demand-intelligence platform.  
> **Repository Status Note:** All paths in this document are relative to the `SpareLink-HackathonProject/` repository root, structured as a two-package monorepo (`frontend/` and `backend/`). *(Note: Ensure Git commands are executed inside `SpareLink-HackathonProject/`, where the `origin` remote is configured.)*

---

## Table of Contents

- [1. Product Overview](#1-product-overview)
- [**PART 1 — FRONTEND IMPLEMENTATION**](#part-1--frontend-implementation)
  - [2. Frontend Architecture](#2-frontend-architecture)
  - [3. Industry-Based Platform Architecture](#3-industry-based-platform-architecture)
  - [4. Supplier Classification System](#4-supplier-classification-system)
  - [5. Public Website](#5-public-website)
  - [6. Authentication Frontend](#6-authentication-frontend)
  - [7. Factory Dashboard](#7-factory-dashboard)
  - [8. Supplier Dashboard](#8-supplier-dashboard)
  - [9. SpareLink Intelligence — AI Transaction Analysis and Prediction](#9-sparelink-intelligence--ai-transaction-analysis-and-prediction)
  - [10. SpareLink AI Assistant — Chatbot](#10-sparelink-ai-assistant--chatbot)
- [**PART 2 — BACKEND IMPLEMENTATION**](#part-2--backend-implementation)
  - [11. Backend Architecture](#11-backend-architecture)
  - [12. Database Design](#12-database-design)
  - [13. Industry and Supplier Classification Engine](#13-industry-and-supplier-classification-engine)
  - [14. Authentication and User APIs](#14-authentication-and-user-apis)
  - [15. Inventory and Search APIs](#15-inventory-and-search-apis)
  - [16. Request and Transaction Management APIs](#16-request-and-transaction-management-apis)
  - [17. AI Implementation — SpareLink Intelligence](#17-ai-implementation--sparelink-intelligence)
  - [18. Geographical Discovery](#18-geographical-discovery)
  - [19. Notifications](#19-notifications)
  - [20. Analytics Architecture](#20-analytics-architecture)
- [**SUPPORTING SECTIONS**](#supporting-sections)
  - [21. Integration Requirements & End-to-End Flows](#21-integration-requirements--end-to-end-flows)
  - [22. Four-Person Team Distribution & Collaboration Protocol](#22-four-person-team-distribution--collaboration-protocol)
  - [23. Implementation Priorities (P0 / P1 / P2)](#23-implementation-priorities-p0--p1--p2)
  - [24. Testing and Acceptance Criteria](#24-testing-and-acceptance-criteria)
  - [25. Deployment & Operations](#25-deployment--operations)

---

## 1. Product Overview

### 1.1 Product Positioning

**SpareLink** is an industry-specific B2B industrial spare-parts discovery and procurement platform designed to eliminate unplanned factory downtime ("stoppage"). It connects:

- **Demand Side (Buyers):** Factories, manufacturing units, and industrial maintenance departments.
- **Supply Side (Sellers & Service Providers):** Spare-parts dealers, industrial distributors, Original Equipment Manufacturers (OEMs), authorised dealers, repair and maintenance shops, refurbished/used parts dealers, and custom CNC/fabrication suppliers.

Businesses discover spare parts and service providers filtered by **industry vertical, machinery type, component classification, technical specifications, live stock availability, pricing, and geographic proximity**.

### 1.2 Core Product Concept

SpareLink is **not** a generic horizontal e-commerce catalog. Industrial procurement is dictated by domain-specific machinery, regulatory grades (e.g., food-grade, pharma-grade SS316), and technical compatibility:

| Industry Example | Typical Machinery Context | Core Spare-Part Requirements |
| :--- | :--- | :--- |
| **Agro Processing Plant** | Rice/flour mills, grain elevators, oil expellers | Conveyor belts, motors, bearings, milling blades, screens & sieves |
| **Pharmaceutical Plant** | Tablet presses, cleanroom HVAC, liquid filling lines | SS316 valves, mechanical pump seals, HEPA/filtration parts, gaskets |
| **Automotive Factory** | Robotic welding cells, CNC machining centres, assembly lines | Pneumatic valves, hydraulic cylinders, robotic grippers, cutting tools |
| **Food & Beverage Plant** | Pasteurisers, homogenisers, bottling lines | Food-grade belts, stainless-steel pumps, mixers, refrigeration spares |

Every layer of the application—onboarding, taxonomy, search facets, dashboard cards, transaction analytics, and AI reasoning—is driven by a shared **Industry & Supplier Classification Model**.

### 1.3 Main USPs

1. **USP 1 — Industry-Specific Spare-Part Discovery:** Factories select one or more industries and immediately receive tailored machinery categories, component classifications, relevant search facets, and matching suppliers.
2. **USP 2 — Specialised Supplier Network:** Suppliers are independently classified across 8 supplier types, industries served, machinery supported, brands supported, services offered, and geographic coverage.
3. **USP 3 — SpareLink Intelligence (AI Transaction Intelligence):** Deterministic statistical forecasting + MongoDB aggregation pipelines analyse confirmed historical transactions to predict upcoming reorder periods, expected quantities, stockout risks, and spend—with Gemini generating human-readable explanations.
4. **USP 4 — SpareLink AI Assistant:** A role-aware, tool-calling AI chatbot that queries authorised live MongoDB records (inventory, suppliers, requests, transactions, and forecasts) to answer factory and supplier procurement questions without hallucinating products, prices, or records.

### 1.4 Target Monorepo Repository Structure

```text
SpareLink-HackathonProject/
├── README.md
├── IMPLEMENTATION.md
├── .gitignore
├── frontend/                   # React + Vite + Tailwind CSS frontend (Deployed on Vercel)
│   ├── public/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── .env.example
└── backend/                    # Node.js + Express + MongoDB + Gemini AI backend (Deployed on Render)
    ├── src/
    ├── tests/
    ├── uploads/                # Dev local upload target (cloud storage recommended in prod)
    ├── package.json
    └── .env.example
```

---

# PART 1 — FRONTEND IMPLEMENTATION

## 2. Frontend Architecture

### 2.1 Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **UI Framework** | React 18+ | Component-driven SPA |
| **Build Tool** | Vite | Fast HMR dev server & production bundling |
| **Styling** | Tailwind CSS v3+ | Utility-first responsive industrial UI |
| **Routing** | React Router v6 | Public, auth, and role-protected dashboard routes |
| **HTTP Client** | Axios | Centralised API client with JWT & error interceptors |
| **Icons** | Lucide React | Consistent crisp industrial/UI iconography |
| **Charts** | Recharts | Historical vs. predicted analytics visualisations |
| **Maps** | Leaflet + `react-leaflet` + OpenStreetMap | Supplier/factory geolocation & radius discovery |
| **Forms & Validation** | React Hook Form + Zod (`@hookform/resolvers`) | Schema-validated forms matching backend contracts |

### 2.2 Complete Recommended Frontend Folder Structure

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css                       # Tailwind directives + Leaflet CSS import
│   ├── constants/
│   │   ├── industries.js               # Fallback icons/color tokens mapped by industry slug
│   │   ├── supplierTypes.js            # Display metadata & badges for the 8 supplier types
│   │   ├── requestStatuses.js          # Status colors, labels, and allowed transitions
│   │   └── routes.js                   # Centralised route path constants
│   ├── context/
│   │   ├── AuthContext.jsx             # User session, JWT persistence, login/logout, role helpers
│   │   ├── IndustryContext.jsx         # Loaded industry catalog + active factory industry filter
│   │   ├── NotificationContext.jsx     # In-app notifications state + polling
│   │   └── ChatContext.jsx             # Floating AI drawer state & active conversation cache
│   ├── hooks/
│   │   ├── useAuth.js
│   │   ├── useIndustries.js
│   │   ├── useDebounce.js
│   │   ├── useGeolocation.js           # Browser geolocation API wrapper (opt-in)
│   │   └── usePagination.js
│   ├── services/
│   │   ├── api.js                      # Axios instance, request/response interceptors
│   │   ├── auth.service.js
│   │   ├── industry.service.js
│   │   ├── supplier.service.js
│   │   ├── part.service.js
│   │   ├── request.service.js
│   │   ├── transaction.service.js
│   │   ├── analytics.service.js
│   │   ├── ai.service.js
│   │   └── notification.service.js
│   ├── utils/
│   │   ├── formatters.js               # Currency (INR/USD), dates, distance km, numbers
│   │   ├── csvExport.js                # Client-side CSV download for transaction history
│   │   ├── validators.js               # Shared Zod schemas (registration, part listing, request)
│   │   └── errorHelpers.js             # Normalise API error payloads for UI display
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.jsx
│   │   │   ├── Badge.jsx               # Condition ("Refurbished"/"Used"), Verification, Status
│   │   │   ├── Modal.jsx
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── DataTable.jsx           # Responsive table + mobile card fallback
│   │   │   ├── EmptyState.jsx
│   │   │   ├── ErrorBoundary.jsx
│   │   │   ├── FormField.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── SkeletonLoader.jsx
│   │   │   └── ToastContainer.jsx
│   │   ├── layout/
│   │   │   ├── PublicNavbar.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── DashboardLayout.jsx     # Shared sidebar + topbar shell for Factory & Supplier
│   │   │   ├── SidebarNav.jsx          # Role-aware nav items
│   │   │   ├── TopBar.jsx              # Industry switcher, NotificationBell, User menu
│   │   │   ├── NotificationBell.jsx
│   │   │   └── ProtectedRoute.jsx      # Auth & Role guard components
│   │   ├── industry/
│   │   │   ├── IndustryCard.jsx
│   │   │   ├── IndustryGridSelector.jsx # Multi-select searchable industry picker
│   │   │   └── IndustrySwitcher.jsx    # Quick active-industry context switch in dashboard
│   │   ├── supplier/
│   │   │   ├── SupplierCard.jsx
│   │   │   ├── SupplierTypeBadge.jsx
│   │   │   ├── SupplierFilterPanel.jsx
│   │   │   └── SupplierRegistrationWizard.jsx
│   │   ├── parts/
│   │   │   ├── PartCard.jsx
│   │   │   ├── PartSearchBar.jsx
│   │   │   ├── PartFilterSidebar.jsx
│   │   │   ├── PartSpecificationsTable.jsx
│   │   │   └── PartForm.jsx            # Create/edit spare part with dynamic spec rows
│   │   ├── requests/
│   │   │   ├── RequestModal.jsx        # Factory submits procurement request
│   │   │   ├── QuoteModal.jsx          # Supplier submits quotation / accepts
│   │   │   ├── RejectModal.jsx         # Supplier provides mandatory rejection reason
│   │   │   └── RequestTimeline.jsx     # Renders statusHistory audit trail
│   │   ├── map/
│   │   │   ├── SupplierMapView.jsx     # Leaflet + OSM interactive supplier pins & radius circle
│   │   │   └── CoordinatePickerMap.jsx # Click-to-pin location during profile setup
│   │   ├── intelligence/
│   │   │   ├── ForecastDisclaimerBanner.jsx # Clearly separates historical facts vs AI estimates
│   │   │   ├── ConfidenceBadge.jsx     # High / Medium / Low / Insufficient Data
│   │   │   ├── HistoricalTrendChart.jsx
│   │   │   ├── DemandForecastChart.jsx # Solid actuals + dashed/shaded predicted series
│   │   │   ├── IndustryDemandBarChart.jsx
│   │   │   ├── CategorySpendPieChart.jsx
│   │   │   ├── ReorderRecommendationCard.jsx
│   │   │   └── InsufficientDataCard.jsx
│   │   └── chatbot/
│   │       ├── FloatingChatWidget.jsx  # Persistent bottom-right FAB + expandable drawer
│   │       ├── ChatWindow.jsx          # Reusable by both widget & full-page /assistant
│   │       ├── ChatMessageBubble.jsx
│   │       ├── ChatProductCard.jsx     # Verified DB part card rendered inside chat
│   │       ├── ChatSupplierCard.jsx    # Verified DB supplier card rendered inside chat
│   │       └── SuggestedPrompts.jsx
│   └── pages/
│       ├── public/
│       │   ├── LandingPage.jsx
│       │   ├── IndustriesPage.jsx
│       │   ├── IndustryDetailPage.jsx
│       │   ├── SupplierDirectoryPage.jsx
│       │   └── SupplierPublicProfilePage.jsx
│       ├── auth/
│       │   ├── LoginPage.jsx
│       │   ├── RegisterFactoryPage.jsx
│       │   ├── RegisterSupplierPage.jsx
│       │   ├── ForgotPasswordPage.jsx  # Optional (gated on email config)
│       │   └── ResetPasswordPage.jsx   # Optional (gated on email config)
│       ├── factory/
│       │   ├── FactoryOverviewPage.jsx
│       │   ├── FindSparePartsPage.jsx
│       │   ├── PartDetailPage.jsx
│       │   ├── FactoryIndustriesPage.jsx
│       │   ├── FactorySuppliersPage.jsx
│       │   ├── MyRequestsPage.jsx
│       │   ├── FactoryTransactionsPage.jsx
│       │   ├── FactoryIntelligencePage.jsx
│       │   ├── FactoryAssistantPage.jsx
│       │   ├── SavedSuppliersPage.jsx
│       │   ├── FactoryProfilePage.jsx
│       │   └── FactorySettingsPage.jsx
│       └── supplier/
│           ├── SupplierOverviewPage.jsx
│           ├── SupplierInventoryPage.jsx
│           ├── AddEditProductPage.jsx
│           ├── IncomingRequestsPage.jsx
│           ├── SupplierIndustryCategoriesPage.jsx
│           ├── SupplierCustomersPage.jsx
│           ├── SupplierTransactionsPage.jsx
│           ├── SupplierIntelligencePage.jsx
│           ├── SupplierAssistantPage.jsx
│           ├── SupplierAnalyticsPage.jsx
│           ├── SupplierProfilePage.jsx
│           └── SupplierSettingsPage.jsx
```

### 2.3 Complete Page Routing Architecture

```text
Public Routes (Accessible to all; top navbar adapts if authenticated)
├── /                           -> LandingPage
├── /industries                 -> IndustriesPage
├── /industries/:slug           -> IndustryDetailPage
├── /suppliers                  -> SupplierDirectoryPage
├── /suppliers/:id              -> SupplierPublicProfilePage
└── /parts/:id                  -> PartDetailPage (public preview; request CTA requires factory login)

Auth Routes (Redirect to role dashboard if already authenticated)
├── /login                      -> LoginPage
├── /register/factory           -> RegisterFactoryPage
├── /register/supplier          -> RegisterSupplierPage
├── /forgot-password            -> ForgotPasswordPage (Optional / P2 if SMTP configured)
└── /reset-password/:token      -> ResetPasswordPage (Optional / P2)

Factory Dashboard Routes (ProtectedRoute + RoleRoute(['factory']))
├── /factory/overview           -> FactoryOverviewPage
├── /factory/parts              -> FindSparePartsPage
├── /factory/industries         -> FactoryIndustriesPage
├── /factory/suppliers          -> FactorySuppliersPage (List + Map View)
├── /factory/requests           -> MyRequestsPage
├── /factory/transactions       -> FactoryTransactionsPage
├── /factory/intelligence       -> FactoryIntelligencePage
├── /factory/assistant          -> FactoryAssistantPage
├── /factory/saved-suppliers    -> SavedSuppliersPage
├── /factory/profile            -> FactoryProfilePage
└── /factory/settings           -> FactorySettingsPage

Supplier Dashboard Routes (ProtectedRoute + RoleRoute(['supplier']))
├── /supplier/overview          -> SupplierOverviewPage
├── /supplier/inventory         -> SupplierInventoryPage
├── /supplier/inventory/new     -> AddEditProductPage (create mode)
├── /supplier/inventory/:id/edit -> AddEditProductPage (edit mode)
├── /supplier/requests          -> IncomingRequestsPage
├── /supplier/industries        -> SupplierIndustryCategoriesPage
├── /supplier/customers         -> SupplierCustomersPage
├── /supplier/transactions      -> SupplierTransactionsPage
├── /supplier/intelligence      -> SupplierIntelligencePage
├── /supplier/assistant         -> SupplierAssistantPage
├── /supplier/analytics         -> SupplierAnalyticsPage
├── /supplier/profile           -> SupplierProfilePage
└── /supplier/settings          -> SupplierSettingsPage
```

### 2.4 State Management, API Layer, Error Handling & Cross-Cutting Patterns

- **Authentication State (`AuthContext`):**
  - Stores `{ user, profile, token, isAuthenticated, isLoading }`.
  - On app mount, if `localStorage.getItem('sparelink_token')` exists, calls `GET /api/v1/auth/me` to hydrate `user` and role-specific `profile` (`FactoryProfile` or `SupplierProfile`).
  - Exposes `login()`, `registerFactory()`, `registerSupplier()`, `logout()`, and `refreshProfile()`.
- **Role-Based Navigation:**
  - `ProtectedRoute` checks `isAuthenticated` (renders full-screen loader while verifying token; redirects to `/login` with `state={{ from: location }}` if unauthenticated).
  - `RoleRoute` verifies `user.role` matches the route group (`factory` vs `supplier`); cross-role navigation attempts redirect to the user's own `/overview`.
  - `SidebarNav` reads `FACTORY_NAV_ITEMS` or `SUPPLIER_NAV_ITEMS` based on `user.role`.
- **API Service Layer (`src/services/api.js`):**
  - Creates a single Axios instance with `baseURL: import.meta.env.VITE_API_BASE_URL` and `timeout: 20000`.
  - **Request Interceptor:** Injects `Authorization: Bearer <token>`.
  - **Response Interceptor:**
    - `401 Unauthorized`: Clears invalid token and triggers `logout()` (unless already on `/login`), displaying a session-expired toast.
    - `429 Too Many Requests`: Surfaces a rate-limit toast (particularly for AI endpoints).
    - Normalises all error payloads into `{ message, code, fieldErrors }` so forms can bind `fieldErrors` directly to React Hook Form `setError`.
- **Global Error Handling & Loading States:**
  - Top-level `ErrorBoundary` catches uncaught render crashes with a recovery button.
  - Every data-fetching view implements three explicit states: **Loading** (`SkeletonLoader`), **Empty** (`EmptyState` with CTA), and **Error** (retry button).
- **Responsive Design:**
  - Tailwind breakpoints (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`).
  - Dashboard sidebar collapses into a slide-over drawer below `lg`.
  - Search filter sidebar collapses into a slide-over filter modal below `lg`.
  - Tables automatically switch to stacked summary cards on `< md` viewports.
- **Form Validation:**
  - Client-side Zod schemas mirror backend Zod schemas (`utils/validators.js`) to prevent malformed requests while preserving server validation as the authority.

---

## 3. Industry-Based Platform Architecture

### 3.1 How Industry Selection Drives the Entire Platform

1. **Onboarding / Registration:** Factories select their primary and secondary industries; suppliers select all industries they serve.
2. **Global Context (`IndustryContext`):** Holds the 10 seeded industry definitions fetched from `GET /api/v1/industries` and tracks the factory's `activeIndustryId` (defaults to the factory's primary industry, switchable to `"All My Industries"` or any specific vertical via `IndustrySwitcher`).
3. **Downstream Propagation:**
   - **Dashboard Content:** Hero metrics, quick category tiles, and recommended suppliers filter automatically to the active industry.
   - **Categories & Filters:** Machinery categories and component categories update dynamically from the selected `Industry` document (`relevantMachinery`, `componentCategories`).
   - **Search Defaults:** `FindSparePartsPage` pre-populates the industry filter from `activeIndustryId` (overrideable by the user).
   - **Analytics & Predictions:** Both `FactoryIntelligencePage` and `IndustryDemandBarChart` highlight demand relevant to the factory's industries.
   - **AI Chatbot Context:** Every `POST /api/v1/ai/chat` request passes the user's authenticated profile industries so the assistant disambiguates generic queries (e.g., "pump seal" in Pharma resolves to sanitary/SS316 seals rather than irrigation seals).

### 3.2 Supported Industry Verticals (10 Initial Seeded Verticals)

| Code | Industry Name | Slug | Subcategories | Core Spare-Part Categories |
| :--- | :--- | :--- | :--- | :--- |
| **A** | Agriculture and Agro Processing | `agriculture-agro-processing` | Grain processing, Rice mills, Flour mills, Sugar processing, Dairy processing, Oil extraction, Food-grain storage, Agricultural machinery, Irrigation equipment, Fertiliser production | Conveyor belts, Bearings, Industrial motors, Gearboxes, Rollers, Pumps, Valves, Hydraulic components, Milling blades, Screens and sieves |
| **B** | Pharmaceutical Industry | `pharmaceutical-industry` | Pharmaceutical manufacturing, Tablet manufacturing, Capsule manufacturing, Liquid medicine production, Packaging, Cleanroom equipment, Laboratory equipment | Stainless-steel valves, Pump seals, Filtration components, Mixing blades, Gaskets, Packaging-machine parts, Vacuum pumps, Sensors, Pressure gauges, Food/pharma-grade conveyor components |
| **C** | Automotive Industry | `automotive-industry` | Automobile manufacturing, Auto components, Assembly lines, CNC machining, Vehicle body manufacturing, Engine manufacturing | Bearings, Hydraulic cylinders, Pneumatic valves, Robotic grippers, Motors, Gearboxes, Cutting tools, Sensors, Transmission components |
| **D** | Food and Beverage Processing | `food-beverage-processing` | Dairy, Beverage manufacturing, Bakery, Frozen food, Meat processing, Food packaging | Food-grade belts, Stainless-steel pumps, Mixers, Seals, Refrigeration components, Filling machine components, Packaging equipment parts |
| **E** | Textile Industry | `textile-industry` | Spinning, Weaving, Knitting, Dyeing, Printing, Garment manufacturing | Spindle components, Textile rollers, Belts, Bearings, Needles, Motors, Sensors, Loom components |
| **F** | Chemical and Petrochemical Industry | `chemical-petrochemical` | Chemical processing, Industrial gases, Petroleum processing, Paint manufacturing, Polymer production | Chemical-resistant pumps, Industrial valves, Mechanical seals, Pressure sensors, Compressors, Heat exchanger components, Corrosion-resistant fittings |
| **G** | General Manufacturing and Engineering | `general-manufacturing` | CNC machining, Metal fabrication, Foundries, Welding, Sheet metal, Industrial automation | Cutting tools, Bearings, Motors, Gearboxes, Hydraulic components, Pneumatic components, Sensors, Machine tooling |
| **H** | Electronics and Electrical Manufacturing | `electronics-electrical` | PCB manufacturing, Electrical equipment, Semiconductor-related manufacturing, Electronic assembly, Control panels | Industrial relays, Contactors, PLC components, Sensors, Power supplies, Cooling fans, Connectors, Circuit protection components |
| **I** | Paper, Printing and Packaging | `paper-printing-packaging` | Paper mills, Printing presses, Carton manufacturing, Flexible packaging, Label production | Rollers, Printing cylinders, Belts, Bearings, Cutting blades, Motors, Pneumatic components |
| **J** | Plastics and Rubber Industry | `plastics-rubber` | Injection moulding, Blow moulding, Extrusion, Rubber processing, Mould manufacturing | Heating elements, Injection machine components, Hydraulic valves, Mould components, Screws and barrels, Cooling systems, Sensors |

### 3.3 Industry Selection UI (`IndustryGridSelector.jsx` & `FactoryIndustriesPage.jsx`)

- **Card Anatomy:** Industry icon (Lucide icon / SVG badge), industry name, 1–2 line operational description, preview pills of `relevantMachinery` (top 3 + `+N more`), preview pills of `componentCategories`, and a **Select / Selected** toggle button.
- **Features:**
  - Live client-side search bar filtering by industry name, subcategory, machinery, or spare-part category.
  - Multi-select mode enabled for both **Factories** (multiple plant lines) and **Suppliers** (all industries served).
  - Factories can update selected industries anytime in `FactoryProfilePage` or `FactoryIndustriesPage`; saving calls `PUT /api/v1/factories/profile` and updates `IndustryContext` immediately.

### 3.4 Single Reusable Dashboard Architecture

Do **not** build separate page trees for Agro, Pharma, or Automotive. Instead:
- `DashboardLayout` + `FactoryOverviewPage` consume `industryConfig` returned by `GET /api/v1/industries` + `activeIndustryId`.
- Dynamic widgets (`IndustryQuickCategories`, `RecommendedSuppliersWidget`, `PopularMachineryFilter`) render directly from the active `Industry` object's `subcategories`, `relevantMachinery`, and `componentCategories`.

---

## 4. Supplier Classification System

### 4.1 Eight Canonical Supplier Types

| Enum Value (`supplierType`) | Display Label | Description & UI Treatment |
| :--- | :--- | :--- |
| `general_dealer` | General Industrial Spare-Part Dealer | Sells cross-category industrial components (bearings, fasteners, motors, belts). |
| `industry_specialised` | Industry-Specialised Supplier | Deep catalog focused on 1–2 verticals (e.g., Agro milling spares, Pharma cleanroom spares). |
| `oem_supplier` | OEM Supplier | Supplies Genuine Original Equipment Manufacturer parts. Highlighted with an **OEM** badge. |
| `industrial_distributor` | Industrial Distributor | Multi-brand stockist distributing components from multiple global/regional manufacturers. |
| `authorised_dealer` | Authorised Dealer | Carries documented brand authorisation from specific manufacturers. |
| `repair_maintenance` | Repair & Maintenance Provider | Offers machinery repair, component replacement, servicing, and on-site installation. |
| `refurbished_used` | Refurbished & Used Spare-Part Dealer | Supplies reconditioned or used parts. **Mandatory UI Rule:** Every listing and card from this category or with `condition !== 'new'` must display a prominent amber/orange **Refurbished** or **Used** badge. |
| `custom_manufacturing` | Custom Manufacturing Supplier | Capabilities in CNC machining, custom fabrication, reverse engineering, and bespoke parts. |

### 4.2 Supplier Registration Wizard (`RegisterSupplierPage.jsx`)

A 3-step validated wizard collecting all required and optional attributes:
- **Step 1 — Account & Business Identity:** Business name, owner/contact name, email, phone, password, confirm password, supplier type (single primary classification from the 8 types above), business description.
- **Step 2 — Industry & Technical Specialisations:**
  - Industries served (multi-select from the 10 verticals).
  - Machinery supported (tag input + quick suggestions derived from selected industries).
  - Component categories (multi-select derived from selected industries + custom entry).
  - Brands supported (tag input, e.g., SKF, Siemens, Festo).
  - Services offered (multi-select: Supply, Installation, Repair, Custom Machining, Emergency Dispatch, AMC).
- **Step 3 — Location, Compliance & Media:**
  - Address, City, State, PIN code, plus interactive `CoordinatePickerMap` (Leaflet) to set accurate `[longitude, latitude]`.
  - GST number *(optional, format-validated if provided)*.
  - Business logo upload *(optional, image file via Multer)*.
  - Verification documents upload *(optional, PDF/image for GST/OEM authorisation certificate)*.

### 4.3 Supplier Profile & Directory UI

- **Displayed Fields (`SupplierPublicProfilePage.jsx`):** Business name, logo, supplier type badge, verification status badge (`unverified` / `pending` / `verified`), industry specialisations, machinery supported, component categories, brands supported, services offered, full address + embedded Leaflet map pin, contact details (shown cleanly with action buttons), business description, and paginated active product listings.
- **Directory Filters (`SupplierDirectoryPage.jsx` & `FactorySuppliersPage.jsx`):** Supplier type, Industry, Component category, Brand, City/State or Radius distance, and Verification status (`Verified Only` toggle).

---

## 5. Public Website

### 5.1 Landing Page (`LandingPage.jsx`)

Structured in 14 clear, high-contrast industrial sections:

1. **Navbar:** Brand logo + SpareLink wordmark, links (`Industries`, `Suppliers`, `SpareLink Intelligence`, `AI Assistant`), `Login`, `Register Factory`, `Register Supplier`.
2. **Hero Section:**
   - Headline: **"Industrial Procurement, Powered by Intelligence."**
   - Supporting Copy: **"Discover specialised suppliers, source critical spare parts and predict your future procurement needs with AI."**
   - Primary CTAs: `Find Spare Parts` (`/register/factory` or `/industries`), `Join as Supplier` (`/register/supplier`).
3. **Main Search Bar:** Quick search input (`part name, part number, or machinery`) + Industry dropdown -> routes to `/industries/:slug` or `/factory/parts` (if logged in) / `/parts` preview.
4. **Industry Selection Preview:** Interactive grid of the 10 supported industry verticals; clicking any card previews subcategories and routes to `/industries/:slug`.
5. **How SpareLink Works:** 3-step visual flow (1. Select Industry & Machinery -> 2. Discover Verified Specialised Suppliers -> 3. Procure & Predict Future Demand).
6. **Industry Verticals Showcase:** Highlighting domain specificity across Agro, Pharma, Automotive, Food & Beverage, Textiles, and more.
7. **Supplier Network:** Overview of the 8 supplier classifications (OEMs, Authorised Dealers, Custom CNC, Repair & Maintenance, etc.).
8. **SpareLink Intelligence Feature Introduction:** Visual preview card showing historical spend vs. predicted reorder window with explicit "AI Forecast vs Actuals" distinction.
9. **AI Chatbot Introduction:** Interactive preview of Factory ("Find a 2 HP motor for an agro-processing machine") and Supplier ("Which parts should I restock?") workflows.
10. **Benefits for Factories:** Reduced machine stoppage, verified specialised suppliers, transparent request tracking, predictive reorder alerts.
11. **Benefits for Suppliers:** Targeted industrial buyers, structured RFQs/requests, inventory demand insights, industry demand visibility.
12. **Platform Statistics:** Dynamically fetched from `GET /api/v1/industries/stats` (counts of supported industries, registered suppliers, active parts, and confirmed transactions in the database — **never hardcoded fake numbers**).
13. **CTA Sections:** Dual conversion band for Factories and Suppliers.
14. **Footer:** Navigation links, industry quick links, tagline *"Find the Part. Reduce the Stoppage."*, contact/legal links.

### 5.2 Industries Page (`/industries`) & Dedicated Industry Page (`/industries/:slug`)

- **`IndustriesPage.jsx`:** Searchable directory of all 10+ active industries.
- **`IndustryDetailPage.jsx`:**
  - Industry overview banner & description.
  - Machinery categories grid (clicking a machinery tag filters popular components).
  - Spare-part categories chips.
  - Relevant specialised suppliers (fetched via `GET /api/v1/suppliers?industryId=...`).
  - Popular / available components in that industry (fetched via `GET /api/v1/parts?industryId=...`).
  - Scoped search bar within that industry.

### 5.3 Public Supplier Directory (`/suppliers`)

- Displays `SupplierCard` grid/list with: Supplier name, supplier type badge, industries served, city/state location, specialisations/machinery, product categories, and verification status.
- Supports filtering by supplier type, industry, category, brand, location, verification status, and sorting (`verified first`, `newest`, `alphabetical`).

---

## 6. Authentication Frontend

- **Pages:**
  - `RegisterFactoryPage.jsx`: Collects user credentials + company name, multi-select industries, machinery list, address/city/state/PIN, and map coordinates.
  - `RegisterSupplierPage.jsx`: 3-step wizard detailed in Section 4.2.
  - `LoginPage.jsx`: Email + password login strictly for **Factory** and **Supplier** accounts (`factory` / `supplier` only; there is **no** admin login or admin signup in the frontend); redirects based on `user.role` (`/factory/overview` or `/supplier/overview`) or `location.state.from`.
  - `ForgotPasswordPage.jsx` & `ResetPasswordPage.jsx`: Trigger `POST /api/v1/auth/forgot-password` and `POST /api/v1/auth/reset-password/:token` (backed by Nodemailer SMTP).
- **Singular Backend-Only Admin Rule:** Frontend exposes **only two roles (`factory` and `supplier`)**. At most **one singular `admin`** account exists in MongoDB, configured exclusively from the backend (`backend/src/seeds/admin.seed.js` + `.env`), and public `/auth/login` rejects `admin` logins.
- **Logout:** Clears JWT from `localStorage`, resets `AuthContext`, `ChatContext`, and `NotificationContext`, and redirects to `/login`.

---

## 7. Factory Dashboard

### 7.1 Navigation Sidebar (`FACTORY_NAV_ITEMS`)

1. Overview (`/factory/overview`)
2. Find Spare Parts (`/factory/parts`)
3. Industries (`/factory/industries`)
4. Suppliers (`/factory/suppliers`)
5. My Requests (`/factory/requests`)
6. Transaction History (`/factory/transactions`)
7. SpareLink Intelligence (`/factory/intelligence`)
8. AI Assistant (`/factory/assistant`)
9. Saved Suppliers (`/factory/saved-suppliers`)
10. Profile (`/factory/profile`)
11. Settings (`/factory/settings`)

### 7.2 Module Specifications

- **7.1 Overview (`FactoryOverviewPage.jsx`):**
  - 4 KPI Cards: Total Requests, Pending Requests, Accepted Requests, Completed Requests.
  - Active Industry Switcher banner + Industry-specific quick component category tiles.
  - Recent Transactions table (last 5 confirmed transactions).
  - Frequently Purchased Components list (from factual analytics).
  - Recommended Suppliers (matched to factory's selected industries & location).
  - AI Procurement Insights summary card (links to `/factory/intelligence`, shows top reorder alert or "Insufficient history" guidance).
- **7.2 Find Spare Parts (`FindSparePartsPage.jsx`):**
  - **Search Inputs:** Unified search bar matching part name, part number, manufacturer/brand, equipment/machinery name, machinery model, and technical specifications.
  - **Filter Sidebar:** Industry, Component category (dynamically populated by selected industry), Supplier type, Brand, Price range (`minPrice`–`maxPrice`), Availability (`in_stock`, `low_stock`, `made_to_order`), Location (City/State), Distance radius (km, using factory coordinates + Leaflet map toggle), Verified supplier toggle, Condition (`new`, `refurbished`, `used`).
  - **Part Card (`PartCard.jsx`):** Thumbnail image, Part name, Part number, Key specifications (top 3 key-value pairs), Industry tag(s), Condition badge (if refurbished/used), Price (INR/currency) & MOQ, Available quantity, Supplier name + Supplier type badge + Verification badge, City/Distance, and **`Request Part`** button (opens `RequestModal.jsx`).
- **7.3 Supplier Discovery (`FactorySuppliersPage.jsx`):**
  - Toggle between **Grid View** and **Interactive Map View** (`SupplierMapView.jsx` using Leaflet + OpenStreetMap).
  - Prioritises suppliers matching the factory's industries, required components, location radius, and historical supplier usage.
  - Each card has a **Save / Unsave Supplier** heart/bookmark toggle persisted via `SavedSupplier` APIs.
- **7.4 My Requests (`MyRequestsPage.jsx`):**
  - Filterable tabs: `All`, `Pending`, `Quoted`, `Accepted`, `Processing`, `Completed`, `Rejected`, `Cancelled`.
  - Expandable `RequestTimeline` showing `statusHistory`, quoted price, and supplier rejection reason if rejected; allows factory to cancel `pending`/`quoted` requests.
- **7.5 Transaction History (`FactoryTransactionsPage.jsx`):**
  - **Columns:** Transaction ID, Spare part (name + part number), Supplier, Industry, Quantity, Unit Price, Total Amount, Transaction Date, Status (`confirmed`, `processing`, `completed`).
  - **Filters:** Date range (`from`–`to`), Industry, Supplier, Part category, Status.
  - **Actions:** View transaction detail slide-over drawer + **Export CSV** (`csvExport.js`).
- **7.6 Factory Profile & Settings (`FactoryProfilePage.jsx`):**
  - Edit company name, description, multi-select industry preferences, machinery inventory list, address, city, state, PIN, map pin (`CoordinatePickerMap`), contact details, and procurement preferences (preferred radius, preferred supplier types, AI alert threshold).

---

## 8. Supplier Dashboard

### 8.1 Navigation Sidebar (`SUPPLIER_NAV_ITEMS`)

1. Overview (`/supplier/overview`)
2. Inventory (`/supplier/inventory`)
3. Add Product (`/supplier/inventory/new`)
4. Incoming Requests (`/supplier/requests`)
5. Industry Categories (`/supplier/industries`)
6. Customers (`/supplier/customers`)
7. Transaction History (`/supplier/transactions`)
8. SpareLink Intelligence (`/supplier/intelligence`)
9. AI Assistant (`/supplier/assistant`)
10. Business Profile (`/supplier/profile`)
11. Analytics (`/supplier/analytics`)
12. Settings (`/supplier/settings`)

### 8.2 Module Specifications

- **8.1 Overview (`SupplierOverviewPage.jsx`):**
  - KPI Cards: Total Listings, Active Products, Low-Stock Products (`availableQuantity <= lowStockThreshold`), Incoming Pending Requests, Accepted Requests, Completed Transactions.
  - Most Requested Components list + Industry-wise Demand breakdown chart.
- **8.2 Inventory (`SupplierInventoryPage.jsx` & `AddEditProductPage.jsx`):**
  - Full CRUD for spare-part listings.
  - Inline quick-stock stepper (`PATCH /api/v1/parts/:id/stock`) and quick price update.
  - Multi-image upload (via `multipart/form-data` to Multer).
  - Dynamic key-value specifications builder (e.g., `Power: 2 HP`, `Material: SS316`, `Bore Size: 25 mm`).
  - Mandatory taxonomy links: `industryIds` (1 or more), `machineryCategories`, `componentCategory`, `manufacturer`, `partNumber`, `condition` (`new | refurbished | used`).
- **8.3 Incoming Requests (`IncomingRequestsPage.jsx`):**
  - Displays: Factory name, Factory industry, Requested part + part number, Quantity, Factory target price, Request date, Required delivery date, Delivery location, Request status.
  - **Supplier Actions (Status-gated):**
    - On `pending`: **Accept** (directly at listed/target price), **Submit Quotation** (`quotedPrice` + notes), or **Reject** (opens `RejectModal` requiring `rejectionReason`).
    - On `accepted`: **Mark Processing**.
    - On `processing`: **Mark Completed**.
- **8.4 Industry Categories, Customers & Transaction History:**
  - `SupplierIndustryCategoriesPage.jsx`: Manage supported industries, machinery, component categories, and brands.
  - `SupplierCustomersPage.jsx`: Aggregated view of factories that have requested or transacted with this supplier (count of requests, confirmed transactions, total revenue).
  - `SupplierTransactionsPage.jsx`: Historical confirmed sales filtered by Industry, Product, Customer (factory), Date range, Revenue range, and Transaction status; serves as the verified data source for Supplier Demand Intelligence.

---

## 9. SpareLink Intelligence — AI Transaction Analysis and Prediction

> **Core UI Principle:** Every screen, chart, and card in SpareLink Intelligence must visually separate **Actual Historical Data** (solid lines, verified DB badge) from **AI Model Estimates** (dashed lines, shaded uncertainty band, *"AI Estimate — Not a Guaranteed Order"* badge).

### 9.1 Interactive Analytics Dashboard (`FactoryIntelligencePage.jsx` & `SupplierIntelligencePage.jsx`)

- **Historical Analysis Section (Factual MongoDB Aggregations):**
  - Total confirmed transaction volume & total procurement expenditure (or sales revenue for suppliers).
  - Most purchased / most sold spare parts & top component categories.
  - Industry-wise procurement / sales breakdown.
  - Monthly purchasing trends & average purchasing frequency (mean days between reorders).
  - Supplier distribution (for factories) / Top customer factories (for suppliers).
- **Predictive Analysis Section (Forecasting Engine Outputs):**
  - Parts likely to be required in the coming 30 / 60 / 90 days.
  - Predicted procurement quantities (with min–max range).
  - Estimated reorder dates & upcoming estimated expenditure.
  - Predicted demand by industry & potential stockout alerts (for suppliers).
  - Seasonal purchasing trends *(displayed only when >= 12 months of history exists)*.
- **Recharts Visualizations:**
  1. `HistoricalTrendChart`: `LineChart` of monthly confirmed transactions & spend.
  2. `IndustryDemandBarChart`: `BarChart` comparing demand across industry verticals.
  3. `CategorySpendPieChart`: `PieChart` / Donut of expenditure or sales by component category.
  4. `DemandForecastChart`: `ComposedChart` showing solid historical line seamlessly transitioning into dashed predicted line with an uncertainty `Area` band.
  5. `SupplierDistributionChart`: `BarChart` / `PieChart` of transaction share across suppliers.

### 9.2 AI Procurement Recommendations (`ReorderRecommendationCard.jsx`)

Each recommendation card renders:
- Part name, part number, and industry tag.
- **Historical Basis:** Last purchase date, total historical orders, average purchase interval (e.g., *"Every 42 days"*).
- **Prediction:** Predicted requirement window (e.g., *"Next 18–30 days"*), predicted quantity range (e.g., *"4–6 units"*), estimated spend.
- **Confidence / Uncertainty Indicator:** `High` (low variance, >= 5 orders), `Medium` (3–4 orders), `Low` (high variance).
- **Explanation Text (Gemini NLG):** Grounded summary, e.g., *"Based on your 4 confirmed purchases of Conveyor Belt Drive Rollers over the past 6 months, your plant may require additional units within the next 30 days."*
- **Recommended Action:** Direct button (`Find Matching Parts` -> pre-filtered `/factory/parts` search) + explicit footnote: *"Model estimate based on past transactions; not a guaranteed order."*

### 9.3 Insufficient-Data Handling (`InsufficientDataCard.jsx`)

When a factory or supplier has `< 3` confirmed transactions for a part (or zero history):
- **Do not** render fabricated trendlines or confidence percentages.
- Render `InsufficientDataCard` explaining: *"SpareLink Intelligence requires at least 3 confirmed transactions per component to calculate reliable reorder intervals and demand estimates. Current confirmed transactions: X/3."*

### 9.4 Industry-Level & Supplier Demand Intelligence

- **Industry-Level Demand (`GET /api/v1/ai/industry-demand`):** Shows anonymised, aggregated demand trends (e.g., *"Bearings demand in Agriculture & Agro Processing increased 18% this quarter"*). **Privacy Gate:** Only rendered when the backend confirms `>= 3` distinct factories contributed to the aggregate; individual company records are never exposed.
- **Supplier Demand Intelligence (`SupplierIntelligencePage.jsx`):** Shows predicted high-demand parts, restock urgency alerts (`currentStock < predicted30DayDemand`), high-demand industries, slow-moving inventory (`0` transactions in 90 days), and stockout risk warnings—strictly scoped to the authenticated supplier's own sales and inventory.

---

## 10. SpareLink AI Assistant — Chatbot

### 10.1 Placement & Interface (`FloatingChatWidget.jsx` & `ChatWindow.jsx`)

- **Floating Widget:** Accessible from any authenticated dashboard page via a bottom-right button; expands into a 420px drawer.
- **Full-Screen View:** `/factory/assistant` and `/supplier/assistant` with conversation history sidebar (`GET /api/v1/ai/chat/history`), new chat, and delete conversation (`DELETE /api/v1/ai/chat/history/:id`).
- **UI Elements:** Distinct user vs. AI message bubbles, animated typing indicator while awaiting backend tool execution + Gemini response, role-specific suggested prompt chips, clear conversation button, error retry banner, inline `ChatProductCard` (clicking opens `/parts/:id` or `RequestModal`) and `ChatSupplierCard` (clicking opens `/suppliers/:id`), plus deep-link action buttons (e.g., *"View Pending Requests"*).

### 10.2 Role-Specific Capabilities & Suggested Prompts

- **Factory Assistant (`role === 'factory'`):**
  - *Prompts:* `"Find spare parts for my machinery"`, `"Analyse my purchase history"`, `"Predict my next month's requirements"`, `"Show pending requests"`.
  - *Capabilities:* Extracts technical specs (e.g., `"2 HP motor for agro-processing"` -> queries real `SparePart` records), analyses factory `Transaction` history, retrieves `AIForecast` reorder estimates, discovers nearby `SupplierProfile` matches, and summarises `SparePartRequest` statuses.
- **Supplier Assistant (`role === 'supplier'`):**
  - *Prompts:* `"Analyse my sales"`, `"What should I restock?"`, `"Show my most requested products"`, `"Which industries generate the most demand?"`.
  - *Capabilities:* Queries supplier `SparePart` low-stock items, analyses supplier `Transaction` history, summarises `IncomingRequests`, and returns evidence-based restocking insights.

### 10.3 Chatbot Safety & Grounding Rules (Frontend & Backend Contract)

1. Every chat message requires a valid JWT; backend enforces `req.user.role` and `req.user.profileId`.
2. **Never invent listings, prices, stock counts, or transaction records:** Product/supplier cards are rendered from the structured `cards` array returned directly by MongoDB queries, not parsed from LLM prose.
3. Predictions are explicitly badged as **Estimate** in chat responses.
4. When user specs are ambiguous (e.g., `"I need a valve"` without pressure rating, material, or industry), the assistant asks 2–3 targeted clarifying questions before recommending parts and never guarantees physical/mechanical compatibility without verified specs.

---

# PART 2 — BACKEND IMPLEMENTATION

## 11. Backend Architecture

### 11.1 Technology Stack

| Component | Technology | Notes |
| :--- | :--- | :--- |
| **Runtime & Framework** | Node.js (v20 LTS) + Express.js | RESTful JSON API under `/api/v1` |
| **Database & ODM** | MongoDB Atlas + Mongoose v8 | Schema validation, `2dsphere` geo & text indexes, aggregation pipelines |
| **Authentication** | `jsonwebtoken` (JWT) + `bcrypt` | Stateless Bearer auth, 12 salt rounds |
| **Validation** | `zod` | Strict request `body`, `query`, and `params` validation |
| **File Uploads** | `multer` | Multipart image/document uploads (dev disk / prod Cloudinary or S3) |
| **AI Integration** | `@google/generative-ai` (Gemini API) | Server-side only; tool-calling & forecast NLG explanation |
| **Security & Ops** | `helmet`, `cors`, `express-rate-limit`, `morgan` / `pino` | Rate limiting (stricter on `/auth` & `/ai`), CORS allowlist |

### 11.2 Complete Recommended Backend Folder Structure

```text
backend/
├── src/
│   ├── server.js                       # Entry point: connect DB, start HTTP server, graceful shutdown
│   ├── app.js                          # Express app setup: middleware, routes, error handler
│   ├── config/
│   │   ├── env.js                      # Validated environment variables (Zod)
│   │   ├── db.js                       # Mongoose connection & event hooks
│   │   ├── cors.js                     # Origin allowlist (Vercel URL + localhost)
│   │   └── gemini.js                   # Gemini client initialisation (safe fallback if key absent)
│   ├── constants/
│   │   ├── roles.js                    # factory | supplier | admin
│   │   ├── supplierTypes.js            # 8 canonical supplier type enums
│   │   └── statuses.js                 # Request & Transaction state transition maps
│   ├── models/
│   │   ├── User.js
│   │   ├── Industry.js
│   │   ├── FactoryProfile.js
│   │   ├── SupplierProfile.js
│   │   ├── SparePart.js
│   │   ├── SparePartRequest.js
│   │   ├── Transaction.js
│   │   ├── ChatConversation.js
│   │   ├── AIForecast.js
│   │   ├── SavedSupplier.js
│   │   └── Notification.js
│   ├── middlewares/
│   │   ├── auth.middleware.js          # protect (JWT verify), authorize(...roles)
│   │   ├── validate.middleware.js      # Zod schema runner for body/query/params
│   │   ├── upload.middleware.js        # Multer config (file size & MIME type allowlist)
│   │   ├── rateLimit.middleware.js     # General API, Auth, and AI-specific limiters
│   │   └── error.middleware.js         # Central AppError formatter & Mongoose error mapper
│   ├── validators/
│   │   ├── auth.validator.js
│   │   ├── profile.validator.js
│   │   ├── part.validator.js
│   │   ├── request.validator.js
│   │   └── ai.validator.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── industry.controller.js
│   │   ├── supplier.controller.js
│   │   ├── factory.controller.js
│   │   ├── part.controller.js
│   │   ├── request.controller.js
│   │   ├── transaction.controller.js
│   │   ├── analytics.controller.js
│   │   └── notification.controller.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── classification.service.js   # Industry & supplier matching engine
│   │   ├── part.service.js
│   │   ├── search.service.js
│   │   ├── request.service.js
│   │   ├── transaction.service.js      # Idempotent transaction creation & history queries
│   │   ├── geo.service.js              # $geoNear & radius filtering
│   │   ├── analytics.service.js        # Factual factory & supplier aggregations
│   │   └── notification.service.js
│   ├── ai/
│   │   ├── ai.controller.js
│   │   ├── ai.routes.js
│   │   ├── ai.service.js               # Orchestrator for intelligence endpoints
│   │   ├── chatbot.service.js          # Intent routing + tool execution + Gemini grounded reply
│   │   ├── forecast.service.js         # Statistical demand forecasting & confidence scoring
│   │   ├── transaction-analysis.service.js # Historical intervals, trends, outliers
│   │   ├── recommendation.service.js   # Actionable reorder & restock recommendations
│   │   └── prompt.service.js           # System prompts & strict grounding guardrails
│   ├── routes/
│   │   ├── index.js                    # Mounts all v1 routes + /health
│   │   ├── auth.routes.js
│   │   ├── industry.routes.js
│   │   ├── supplier.routes.js
│   │   ├── factory.routes.js
│   │   ├── part.routes.js
│   │   ├── search.routes.js
│   │   ├── request.routes.js
│   │   ├── transaction.routes.js
│   │   ├── analytics.routes.js
│   │   └── notification.routes.js
│   ├── seeds/
│   │   └── industries.seed.js          # Idempotent upsert of all 10 industry verticals
│   └── utils/
│       ├── AppError.js
│       ├── asyncHandler.js
│       └── pagination.js
└── tests/
    ├── auth.test.js
    ├── classification.test.js
    ├── parts.test.js
    ├── requests-transactions.test.js
    └── ai-forecast-chatbot.test.js
```

---

## 12. Database Design

### 12.1 Entity Relationship Overview

```mermaid
erDiagram
    User ||--o| FactoryProfile : "has (role=factory)"
    User ||--o| SupplierProfile : "has (role=supplier)"
    User ||--o{ ChatConversation : "owns"
    User ||--o{ Notification : "receives"

    Industry }o--o{ FactoryProfile : "selected by"
    Industry }o--o{ SupplierProfile : "served by"
    Industry }o--o{ SparePart : "categorises"

    SupplierProfile ||--o{ SparePart : "lists"
    FactoryProfile ||--o{ SavedSupplier : "bookmarks"
    SupplierProfile ||--o{ SavedSupplier : "bookmarked in"

    FactoryProfile ||--o{ SparePartRequest : "submits"
    SupplierProfile ||--o{ SparePartRequest : "receives"
    SparePart ||--o{ SparePartRequest : "requested in"

    SparePartRequest ||--o| Transaction : "confirms into"
    FactoryProfile ||--o{ Transaction : "buys in"
    SupplierProfile ||--o{ Transaction : "sells in"
    SparePart ||--o{ Transaction : "transacted"

    SparePart ||--o{ AIForecast : "forecasted for"
    Industry ||--o{ AIForecast : "scoped to"
```

### 12.2 Collection Schemas & Indexes

#### 1. `User` (`users`)
- `name`: `String`, required, trimmed
- `email`: `String`, required, unique, lowercase, trimmed
- `phone`: `String`, required, trimmed
- `passwordHash`: `String`, required (`select: false`)
- `role`: `String`, enum `['factory', 'supplier', 'admin']`, required
- `isActive`: `Boolean`, default `true`
- `createdAt`, `updatedAt`: `Date` (`timestamps: true`)
- **Indexes:** `{ email: 1 }` (unique), `{ role: 1, isActive: 1 }`.

#### 2. `Industry` (`industries`)
- `name`: `String`, required, unique
- `slug`: `String`, required, unique, lowercase
- `description`: `String`, required
- `icon`: `String`, required (Lucide icon key, e.g., `'Tractor'`, `'FlaskConical'`)
- `subcategories`: `[String]`, default `[]`
- `relevantMachinery`: `[String]`, default `[]`
- `componentCategories`: `[String]`, default `[]`
- `isActive`: `Boolean`, default `true`
- **Indexes:** `{ slug: 1 }` (unique), `{ isActive: 1, name: 1 }`.
- *Extensibility:* New industries are inserted as documents via admin endpoint or seed script without changing codebase enums.

#### 3. `FactoryProfile` (`factoryprofiles`)
- `userId`: `ObjectId` ref `User`, required, unique
- `companyName`: `String`, required, trimmed
- `description`: `String`
- `industries`: `[{ type: ObjectId, ref: 'Industry' }]`, required (min length 1)
- `machinery`: `[String]`, default `[]`
- `address`, `city`, `state`, `pinCode`: `String`, required
- `location`: `{ type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], required: true } }` (`[longitude, latitude]`)
- `procurementPreferences`: `{ preferredRadiusKm: Number, preferredSupplierTypes: [String], alertLeadDays: { type: Number, default: 30 } }`
- **Indexes:** `{ userId: 1 }` (unique), `{ industries: 1 }`, `{ location: '2dsphere' }`.

#### 4. `SupplierProfile` (`supplierprofiles`)
- `userId`: `ObjectId` ref `User`, required, unique
- `businessName`: `String`, required, trimmed
- `description`: `String`
- `supplierType`: `String`, enum `['general_dealer', 'industry_specialised', 'oem_supplier', 'industrial_distributor', 'authorised_dealer', 'repair_maintenance', 'refurbished_used', 'custom_manufacturing']`, required
- `industriesServed`: `[{ type: ObjectId, ref: 'Industry' }]`, required (min length 1)
- `machinerySupported`: `[String]`
- `componentCategories`: `[String]`
- `brandsSupported`: `[String]`
- `servicesOffered`: `[String]`
- `address`, `city`, `state`, `pinCode`: `String`, required
- `location`: GeoJSON `Point` (`[longitude, latitude]`)
- `gstNumber`: `String`, optional (regex validated if present)
- `logoUrl`: `String`, optional
- `verificationDocuments`: `[{ label: String, url: String }]`, optional
- `verificationStatus`: `String`, enum `['unverified', 'pending', 'verified', 'rejected']`, default `'unverified'`
- **Indexes:** `{ userId: 1 }` (unique), `{ supplierType: 1, verificationStatus: 1 }`, `{ industriesServed: 1 }`, `{ componentCategories: 1 }`, `{ brandsSupported: 1 }`, `{ location: '2dsphere' }`.

#### 5. `SparePart` (`spareparts`)
- `supplierId`: `ObjectId` ref `SupplierProfile`, required
- `name`: `String`, required, trimmed
- `partNumber`: `String`, required, trimmed
- `description`: `String`, required
- `industryIds`: `[{ type: ObjectId, ref: 'Industry' }]`, required (min length 1)
- `machineryCategories`: `[String]`, default `[]`
- `componentCategory`: `String`, required
- `manufacturer`: `String`, required
- `specifications`: `Map` of `String` (or `[{ key: String, value: String }]`), default `{}`
- `images`: `[String]`, default `[]`
- `price`: `Number`, required, min `0`
- `currency`: `String`, default `'INR'`
- `availableQuantity`: `Number`, required, min `0`
- `lowStockThreshold`: `Number`, default `5`
- `minimumOrderQuantity`: `Number`, default `1`, min `1`
- `condition`: `String`, enum `['new', 'refurbished', 'used']`, default `'new'`
- `availabilityStatus`: `String`, enum `['in_stock', 'low_stock', 'out_of_stock', 'made_to_order']`, default `'in_stock'`
- `isActive`: `Boolean`, default `true`
- **Indexes:**
  - Text index: `{ name: 'text', partNumber: 'text', manufacturer: 'text', description: 'text', componentCategory: 'text' }`
  - Compound indexes: `{ industryIds: 1, componentCategory: 1, availabilityStatus: 1, price: 1 }`, `{ supplierId: 1, isActive: 1 }`, `{ partNumber: 1, manufacturer: 1 }`.

#### 6. `SparePartRequest` (`sparepartrequests`)
- `requestId`: `String`, unique, auto-generated (e.g., `REQ-2026-000142`)
- `factoryId`: `ObjectId` ref `FactoryProfile`, required
- `supplierId`: `ObjectId` ref `SupplierProfile`, required
- `sparePartId`: `ObjectId` ref `SparePart`, required
- `industryId`: `ObjectId` ref `Industry`, required
- `quantity`: `Number`, required, min `1`
- `targetPrice`: `Number`, optional
- `quotedPrice`: `Number`, optional
- `deliveryLocation`: `String`, required
- `requiredDeliveryDate`: `Date`, optional
- `additionalRequirements`: `String`, optional
- `status`: `String`, enum `['pending', 'quoted', 'accepted', 'processing', 'completed', 'rejected', 'cancelled']`, default `'pending'`
- `rejectionReason`: `String`, optional
- `statusHistory`: `[{ status: String, changedBy: ObjectId, note: String, changedAt: { type: Date, default: Date.now } }]`
- **Indexes:** `{ requestId: 1 }` (unique), `{ factoryId: 1, status: 1, createdAt: -1 }`, `{ supplierId: 1, status: 1, createdAt: -1 }`.

#### 7. `Transaction` (`transactions`)
- `transactionId`: `String`, unique, auto-generated (e.g., `TXN-2026-000089`)
- `requestId`: `ObjectId` ref `SparePartRequest`, required, unique *(prevents duplicate transaction creation for the same request)*
- `factoryId`: `ObjectId` ref `FactoryProfile`, required
- `supplierId`: `ObjectId` ref `SupplierProfile`, required
- `sparePartId`: `ObjectId` ref `SparePart`, required
- `industryId`: `ObjectId` ref `Industry`, required
- `componentCategory`: `String`, required *(denormalised snapshot for fast aggregation)*
- `quantity`: `Number`, required, min `1`
- `unitPrice`: `Number`, required, min `0`
- `totalAmount`: `Number`, required, min `0`
- `transactionDate`: `Date`, required, default `Date.now`
- `transactionStatus`: `String`, enum `['confirmed', 'processing', 'completed', 'cancelled']`, default `'confirmed'`
- `paymentStatus`: `String`, enum `['not_implemented', 'pending', 'paid']`, default `'not_implemented'` *(Optional feature flag)*
- `deliveryStatus`: `String`, enum `['not_implemented', 'pending', 'dispatched', 'delivered']`, default `'not_implemented'` *(Optional feature flag)*
- **Indexes:**
  - `{ transactionId: 1 }` (unique), `{ requestId: 1 }` (unique)
  - `{ factoryId: 1, transactionStatus: 1, transactionDate: -1 }`
  - `{ supplierId: 1, transactionStatus: 1, transactionDate: -1 }`
  - `{ industryId: 1, sparePartId: 1, transactionDate: -1 }`
  - *Analytics Rule:* Only documents with `transactionStatus: { $in: ['confirmed', 'processing', 'completed'] }` are included in procurement, sales, and AI forecasting aggregations.

#### 8. `ChatConversation` (`chatconversations`)
- `userId`: `ObjectId` ref `User`, required
- `role`: `String`, enum `['factory', 'supplier']`, required
- `conversationTitle`: `String`, default `'New Procurement Chat'`
- `messages`: `[{ sender: { type: String, enum: ['user', 'assistant'] }, content: String, intent: String, cards: Array, createdAt: { type: Date, default: Date.now } }]`
- `expiresAt`: `Date` *(optional TTL retention control, e.g., 90 days from last activity)*
- **Indexes:** `{ userId: 1, updatedAt: -1 }`, `{ expiresAt: 1 }` (TTL `expireAfterSeconds: 0` if enabled).

#### 9. `AIForecast` (`aiforecasts`)
- `organisationId`: `ObjectId`, required *(references `FactoryProfile` or `SupplierProfile`)*
- `organisationType`: `String`, enum `['factory', 'supplier']`, required
- `industryId`: `ObjectId` ref `Industry`, required
- `sparePartId`: `ObjectId` ref `SparePart`, required
- `historicalDataWindow`: `{ startDate: Date, endDate: Date, transactionCount: Number }`
- `predictionHorizonDays`: `Number`, default `30`
- `predictedQuantity`: `{ expected: Number, min: Number, max: Number }`
- `predictedReorderDate`: `Date`, optional
- `predictedDemand`: `Number`
- `confidenceOrUncertainty`: `{ level: { type: String, enum: ['high', 'medium', 'low', 'insufficient_data'] }, coefficientOfVariation: Number, note: String }`
- `modelVersion`: `String`, default `'wma-ses-v1'`
- `generatedAt`: `Date`, default `Date.now`
- **Indexes:** `{ organisationId: 1, organisationType: 1, sparePartId: 1, generatedAt: -1 }`.

#### 10. `SavedSupplier` (`savedsuppliers`)
- `factoryId`: `ObjectId` ref `FactoryProfile`, required
- `supplierId`: `ObjectId` ref `SupplierProfile`, required
- `createdAt`: `Date`, default `Date.now`
- **Indexes:** `{ factoryId: 1, supplierId: 1 }` (unique).

#### 11. `Notification` (`notifications`)
- `userId`: `ObjectId` ref `User`, required
- `type`: `String`, enum `['request_new', 'request_quoted', 'request_accepted', 'request_rejected', 'request_status', 'ai_alert']`, required
- `title`: `String`, required
- `message`: `String`, required
- `link`: `String`, optional
- `isRead`: `Boolean`, default `false`
- **Indexes:** `{ userId: 1, isRead: 1, createdAt: -1 }`.

---

## 13. Industry and Supplier Classification Engine

### 13.1 Engine Responsibilities (`classification.service.js`)

- Serves the canonical 10 industries, subcategories, machinery lists, and component categories.
- Serves the 8 supplier classifications and metadata.
- Matches factories to relevant suppliers using weighted overlap scoring:
  - Exact industry overlap (`industries` ∩ `industriesServed`)
  - Machinery & component category overlap
  - Geographic proximity (via GeoJSON `$geoNear`)
  - Verification status (`verified` boost)
- Allows `admin` users to create/update `Industry` records dynamically without code deploys.

### 13.2 Endpoints & Request/Response Contracts

#### `GET /api/v1/industries`
Returns all active industries (supports `?search=` query).
```json
{
  "success": true,
  "data": [
    {
      "_id": "665f1a2b3c4d5e6f7a8b9c01",
      "name": "Agriculture and Agro Processing",
      "slug": "agriculture-agro-processing",
      "description": "Spare parts for grain milling, sugar, dairy, irrigation, and agro-processing plants.",
      "icon": "Tractor",
      "subcategories": ["Grain processing", "Rice mills", "Flour mills"],
      "relevantMachinery": ["Rice Huller", "Grain Elevator", "Hammer Mill"],
      "componentCategories": ["Conveyor belts", "Bearings", "Industrial motors"]
    }
  ]
}
```

#### `GET /api/v1/industries/:id`
Accepts MongoDB ObjectId or `slug`. Returns full industry specification plus counts of active suppliers and spare parts in that vertical.

#### `GET /api/v1/industries/:id/categories`
Returns `{ subcategories, relevantMachinery, componentCategories }` for populating cascading search dropdowns and supplier/part creation forms.

#### `GET /api/v1/supplier-types`
Returns the 8 canonical supplier classifications with `code`, `label`, and `description`.

#### `GET /api/v1/suppliers`
Supports query filters: `industryId`, `supplierType`, `category`, `brand`, `city`, `state`, `verified=true|false`, `lat`, `lng`, `radiusKm`, `search`, `page`, `limit`, `sort`.
```json
{
  "success": true,
  "pagination": { "page": 1, "limit": 12, "total": 1, "totalPages": 1 },
  "data": [
    {
      "_id": "665f2b...",
      "businessName": "Example Agro Precision Spares",
      "supplierType": "industry_specialised",
      "industriesServed": [{ "_id": "665f1a...", "name": "Agriculture and Agro Processing" }],
      "componentCategories": ["Conveyor belts", "Bearings"],
      "brandsSupported": ["SKF", "Fenner"],
      "city": "Pune",
      "state": "Maharashtra",
      "verificationStatus": "verified",
      "distanceKm": 14.2
    }
  ]
}
```
*(Note: Sample JSON payloads throughout this plan use illustrative dummy identifiers only.)*

#### `GET /api/v1/suppliers/:id`
Returns full `SupplierProfile` + paginated active `SparePart` listings belonging to that supplier.

---

## 14. Authentication and User APIs

### 14.1 Security Rules

- Passwords hashed with `bcrypt` (`SALT_ROUNDS = 12`).
- JWT signed with `JWT_SECRET` (`expiresIn: '7d'`), payload `{ userId, role }`.
- `protect` middleware validates token, confirms `user.isActive === true`, and attaches `req.user` and `req.profile` (`FactoryProfile` or `SupplierProfile`).

### 14.2 Endpoints & Contracts

- **`POST /api/v1/auth/register/factory`**
  - Request body: `{ name, email, phone, password, companyName, description, industries: [ObjectId], machinery: [String], address, city, state, pinCode, coordinates: [lng, lat] }`
  - Creates `User` (`role: 'factory'`) + `FactoryProfile` inside a MongoDB transaction/cleanup guard. Returns `201` with `{ token, user, profile }`.
- **`POST /api/v1/auth/register/supplier`**
  - Supports `multipart/form-data` (for optional `logo` & `verificationDocuments`) or JSON.
  - Request fields: `{ name, email, phone, password, businessName, description, supplierType, industriesServed: [ObjectId], machinerySupported, componentCategories, brandsSupported, servicesOffered, address, city, state, pinCode, coordinates: [lng, lat], gstNumber }`
  - Creates `User` (`role: 'supplier'`) + `SupplierProfile`. Returns `201` with `{ token, user, profile }`.
- **`POST /api/v1/auth/login`**
  - Request: `{ email, password }` -> Validates hash -> Returns `200` with `{ token, user, profile }`.
- **`GET /api/v1/auth/me`** (`protect`)
  - Returns current authenticated `user` and `profile` with populated `industries` / `industriesServed`.
- **`PUT /api/v1/factories/profile`** (`protect`, `authorize('factory')`)
  - Updates factory company details, `industries`, `machinery`, location, and `procurementPreferences`.
- **`PUT /api/v1/suppliers/profile`** (`protect`, `authorize('supplier')`)
  - Updates supplier business details, `supplierType`, `industriesServed`, `machinerySupported`, `componentCategories`, `brandsSupported`, `servicesOffered`, location, and media.
- **Optional (P2):** `POST /api/v1/auth/forgot-password` and `POST /api/v1/auth/reset-password/:token`.

---

## 15. Inventory and Search APIs

### 15.1 Ownership & Image Handling

- Write operations (`POST`, `PUT`, `DELETE`, `PATCH /stock`) require `protect` + `authorize('supplier')` and verify `sparePart.supplierId.equals(req.profile._id)` (returns `403 Forbidden` otherwise).
- **File Storage Note:** Render uses an ephemeral disk. Use Multer memory/disk adapter + **Cloudinary** (recommended free tier for hackathon/prod) or local `/uploads` fallback when `CLOUDINARY_*` env vars are omitted.

### 15.2 Endpoints & Contracts

- **`POST /api/v1/parts`** (`supplier` only): Creates a new `SparePart` tied to `req.profile._id`. Auto-computes `availabilityStatus` from `availableQuantity` unless explicitly `made_to_order`.
- **`GET /api/v1/parts`** & **`GET /api/v1/search`**:
  - Query parameters: `q` (text search across name, partNumber, manufacturer, description, machineryCategories), `industryId`, `componentCategory`, `supplierType`, `brand` (`manufacturer`), `minPrice`, `maxPrice`, `availabilityStatus`, `condition` (`new | refurbished | used`), `city`, `state`, `verifiedOnly`, `lat`, `lng`, `radiusKm`, `sort` (`relevance | price_asc | price_desc | newest | distance`), `page`, `limit`.
  - Returns `{ success: true, pagination: {...}, facets: { categories, brands }, data: [...] }`.
- **`GET /api/v1/parts/:id`**: Returns full spare-part specification + populated `supplierId` and `industryIds`.
- **`PUT /api/v1/parts/:id`**: Updates full part details (owner only).
- **`DELETE /api/v1/parts/:id`**: Soft-deletes (`isActive: false`) if referenced by existing `SparePartRequest` or `Transaction` records to preserve historical integrity; hard-deletes only if unreferenced.
- **`PATCH /api/v1/parts/:id/stock`**:
  - Body: `{ availableQuantity: 25 }` -> Atomically updates stock and recalculates `availabilityStatus` (`0` -> `out_of_stock`, `<= lowStockThreshold` -> `low_stock`, else `in_stock`).

---

## 16. Request and Transaction Management APIs

### 16.1 Request Lifecycle & Transaction Creation Milestone

```mermaid
stateDiagram-v2
    [*] --> pending : Factory submits request
    pending --> quoted : Supplier submits quotation
    pending --> accepted : Supplier accepts directly
    pending --> rejected : Supplier rejects with reason
    pending --> cancelled : Factory cancels

    quoted --> accepted : Factory or Supplier confirms quote
    quoted --> rejected : Supplier rejects
    quoted --> cancelled : Factory cancels

    accepted --> processing : Supplier starts fulfilment
    processing --> completed : Supplier marks completed
```

> **Precise Transaction Creation Milestone:**  
> A `Transaction` document is created **atomically at the moment a request transitions to `accepted`** (`PATCH /api/v1/requests/:id/accept`), using the agreed `unitPrice = request.quotedPrice ?? request.targetPrice ?? part.price` and `totalAmount = unitPrice * request.quantity`.  
> - Where payment gateways and logistics tracking are **not implemented**, `Transaction.transactionStatus` is explicitly stored and displayed as **`confirmed`** (accepted/confirmed procurement record) rather than a settled payment, and `paymentStatus` / `deliveryStatus` remain `'not_implemented'`.  
> - When the supplier advances the request to `processing` or `completed`, the linked `Transaction.transactionStatus` mirrors `processing` or `completed`.  
> - Unaccepted (`pending`, `quoted`, `rejected`, `cancelled`) requests **never** create `Transaction` records and are **never** counted in purchase/sales analytics or AI forecasts.

### 16.2 Endpoints & Contracts

| Method & Path | Role | Purpose |
| :--- | :--- | :--- |
| `POST /api/v1/requests` | `factory` | Create request (`sparePartId`, `quantity`, `targetPrice`, `deliveryLocation`, `requiredDeliveryDate`, `additionalRequirements`); notifies supplier. |
| `GET /api/v1/requests/my` | `factory` | List factory's submitted requests (filter by `status`, `industryId`, `page`). |
| `GET /api/v1/requests/incoming` | `supplier` | List supplier's received requests (filter by `status`, `industryId`, `page`). |
| `GET /api/v1/requests/:id` | `factory` / `supplier` | View request details + `statusHistory` (restricted to owning factory or supplier). |
| `PATCH /api/v1/requests/:id/accept` | `supplier` | Accepts request (or submits optional `quotedPrice` on acceptance), creates confirmed `Transaction`, optionally decrements `SparePart.availableQuantity` if `availableQuantity >= quantity`, notifies factory. |
| `PATCH /api/v1/requests/:id/reject` | `supplier` | Requires `rejectionReason`; transitions to `rejected`; notifies factory. |
| `PATCH /api/v1/requests/:id/status` | `supplier` | Transitions `pending -> quoted` (with `quotedPrice`), `accepted -> processing`, or `processing -> completed`; syncs `Transaction.transactionStatus`; notifies factory. |
| `PATCH /api/v1/requests/:id/cancel` | `factory` | Cancels `pending` or `quoted` request; notifies supplier. |
| `GET /api/v1/transactions` | `factory` / `supplier` | Scoped strictly to `req.profile._id`. Supports filters: `fromDate`, `toDate`, `industryId`, `category`, `status`, `counterpartyId`, `page`, `limit`. |
| `GET /api/v1/transactions/:id` | `factory` / `supplier` | Detailed view of a single confirmed transaction (ownership verified). |
| `GET / POST / DELETE /api/v1/factories/saved-suppliers` | `factory` | List, bookmark, or unbookmark suppliers. |

---

## 17. AI Implementation — SpareLink Intelligence

All AI logic lives in `backend/src/ai/` behind authenticated routes. **Gemini API keys are strictly server-side (`process.env.GEMINI_API_KEY`).**

### 17.1 Historical Transaction Analysis (`transaction-analysis.service.js`)

Uses **MongoDB Aggregation Pipelines** on `Transaction` (`transactionStatus: { $in: ['confirmed', 'processing', 'completed'] }`) to compute deterministic metrics:
- **Total Volume & Spend/Revenue:** `$group` by `organisationId`.
- **Monthly Trends:** `$group` by `{ year: { $year: '$transactionDate' }, month: { $month: '$transactionDate' } }`.
- **Industry & Category Breakdown:** `$group` by `industryId` and `componentCategory`.
- **Purchase Intervals per Part:** Sort confirmed transactions for `(factoryId, sparePartId)` ascending by `transactionDate`, compute day deltas $\Delta t_i = (d_i - d_{i-1})$ in days, mean interval $\bar{\Delta t}$, and standard deviation $\sigma_{\Delta t}$.

### 17.2 Deterministic Demand Forecasting Engine (`forecast.service.js`)

> **Architecture Rule:** Numerical forecasts are computed deterministically in Node.js from MongoDB records. **Gemini is never used to calculate quantities, dates, or probabilities**—it is used solely to produce concise natural-language explanations of the computed numbers.

1. **Data Cleaning & Outlier Handling:**
   - Filter out cancelled/unconfirmed records.
   - If a part has `>= 4` transactions, apply IQR Winsorization (`Q1 - 1.5*IQR` to `Q3 + 1.5*IQR`) on abnormal one-off bulk spikes so single emergency orders do not distort baseline predictions (flagging `"outlier_adjusted": true` in metadata).
2. **Insufficient Data Guard (`< 3` transactions):**
   - If `transactionCount < 3` for a `(organisationId, sparePartId)` pair, **do not emit a point forecast**. Return `confidenceOrUncertainty.level = 'insufficient_data'` with `requiredTransactions: 3, currentTransactions: transactionCount`.
3. **Baseline Statistical Models (when `transactionCount >= 3`):**
   - **Quantity Prediction (Weighted Moving Average + Simple Exponential Smoothing):**
     - Recent 3–6 order quantities weighted linearly (most recent weighted highest) combined with SES ($\alpha = 0.4$) for monthly demand velocity.
     - Predicted range: `[Math.max(1, Math.round(expected - margin)), Math.round(expected + margin)]` where margin scales with quantity standard deviation.
   - **Reorder Date Prediction:**
     - $\text{predictedReorderDate} = \text{lastTransactionDate} + \bar{\Delta t}$ (weighted mean interval across recent cycles).
   - **Confidence Scoring (`Coefficient of Variation`, $CV = \sigma / \mu$):**
     - `high`: `transactionCount >= 5` and $CV \le 0.25$
     - `medium`: `transactionCount >= 3` and $CV \le 0.55$
     - `low`: `transactionCount >= 3` and $CV > 0.55$ (irregular demand)
   - **Seasonality Check:** Enabled only when `historicalWindow >= 365 days` and `transactionCount >= 8`; otherwise explicitly marked `seasonalityDetected: false (insufficient longitudinal history)`.
4. **Persistence:** Results are saved in `AIForecast` (separate from `Transaction`) with `modelVersion: 'wma-ses-v1'` and `generatedAt`, enabling later actual-vs-predicted accuracy tracking.

### 17.3 Forecasting & Intelligence APIs (`ai.routes.js`)

| Endpoint | Role | Description |
| :--- | :--- | :--- |
| `GET /api/v1/ai/insights` | `factory` / `supplier` | Combined summary payload for the Intelligence dashboard (historical KPIs + top 5 forecasts + Gemini summary). |
| `GET /api/v1/ai/transaction-analysis` | `factory` / `supplier` | Detailed MongoDB aggregation metrics (monthly series, industry breakdown, category spend/sales, average intervals). |
| `GET /api/v1/ai/demand-forecast` | `factory` / `supplier` | Returns `AIForecast` records (historical vs. predicted time series for Recharts) with confidence & insufficient-data flags. |
| `GET /api/v1/ai/reorder-recommendations` | `factory` | Actionable upcoming reorder cards sorted by urgency (`predictedReorderDate`). |
| `GET /api/v1/ai/industry-demand` | `factory` / `supplier` | **Privacy-Gated:** Anonymised aggregate trends by industry/category. Suppresses any industry/part slice with `< 3` distinct contributing organisations. |
| `GET /api/v1/ai/supplier-insights` | `supplier` | Supplier-specific forecasts: restock alerts (`availableQuantity < predictedNext30DaysDemand`), slow-moving SKUs, high-demand industries, and stockout risk scores. |

**Sample `GET /api/v1/ai/reorder-recommendations` Response:**
```json
{
  "success": true,
  "hasSufficientData": true,
  "minimumTransactionsRequired": 3,
  "data": [
    {
      "sparePart": {
        "_id": "665f3c...",
        "name": "Heavy-Duty Conveyor Belt Roller",
        "partNumber": "CBR-402",
        "componentCategory": "Rollers"
      },
      "history": {
        "confirmedTransactions": 4,
        "lastPurchaseDate": "2026-11-12T00:00:00.000Z",
        "averageIntervalDays": 38
      },
      "prediction": {
        "predictedReorderDate": "2026-12-20T00:00:00.000Z",
        "daysUntilReorder": 2,
        "predictedQuantityRange": { "expected": 6, "min": 4, "max": 8 },
        "estimatedExpenditure": 24000,
        "confidence": "medium",
        "disclaimer": "Statistical estimate based on confirmed historical transactions; not a guaranteed order."
      },
      "explanation": "Based on 4 confirmed purchases averaging every 38 days, your plant may need 4–8 units soon."
    }
  ]
}
```

### 17.4 Chatbot Backend & Tool-Calling Architecture (`chatbot.service.js`)

```mermaid
sequenceDiagram
    actor U as Authenticated User
    participant API as POST /api/v1/ai/chat
    participant Auth as Auth & Role Guard
    participant Bot as Chatbot Service + Gemini
    participant Tools as Authorised Backend Services
    participant DB as MongoDB

    U->>API: { message, conversationId }
    API->>Auth: Verify JWT & inject userId, role, profileId
    Auth->>Bot: Pass message + trusted user context
    Bot->>Bot: Classify intent & extract validated filters (Zod)
    Bot->>Tools: Execute allowed tool for user.role
    Tools->>DB: Query strictly scoped to profileId / public catalog
    DB-->>Tools: Verified records (or empty)
    Tools-->>Bot: Structured JSON facts + card payloads
    Bot->>Bot: Prompt Gemini with facts ONLY (no invented SKUs)
    Bot->>DB: Append user & assistant turn to ChatConversation
    Bot-->>U: { reply, intent, cards: { parts, suppliers }, links }
```

#### Supported Tool-Style Intents (Role-Restricted)

| Intent | Allowed Roles | Backend Service Called | Grounding Behaviour |
| :--- | :--- | :--- | :--- |
| `SEARCH_PARTS` | `factory`, `supplier` | `search.service.js` | Extracts specs/industry via Zod; if specs are too vague, asks clarifying questions; returns real DB `SparePart` cards. |
| `FIND_SUPPLIERS` | `factory` | `classification.service.js` + `geo.service.js` | Filters `SupplierProfile` by industry/type/proximity using factory coordinates. |
| `GET_TRANSACTION_HISTORY` | `factory`, `supplier` | `transaction.service.js` | Scoped strictly to `req.profile._id`. |
| `ANALYSE_PURCHASES` | `factory` | `transaction-analysis.service.js` | Summarises factual factory spend & top parts. |
| `PREDICT_DEMAND` | `factory`, `supplier` | `forecast.service.js` | Returns `AIForecast` data or explains insufficient history. |
| `GET_PENDING_REQUESTS` | `factory`, `supplier` | `request.service.js` | Queries `my` (factory) or `incoming` (supplier) pending requests. |
| `ANALYSE_INVENTORY` | `supplier` | `part.service.js` + `analytics.service.js` | Lists supplier's low-stock / slow-moving inventory. |
| `GET_RESTOCK_RECOMMENDATIONS` | `supplier` | `recommendation.service.js` | Compares supplier stock vs. predicted demand. |

### 17.5 AI Security & Data Privacy Controls

1. **Tenant Isolation by Design:** `factoryId` / `supplierId` used in every DB query is taken exclusively from `req.profile._id` (derived from JWT)—never from user message text or Gemini tool arguments.
2. **ID & Parameter Validation:** Any ID or filter parameter extracted by Gemini is validated with Zod before hitting Mongoose. Unrecognised or malformed IDs are discarded.
3. **No Cross-Company Leakage:** `GET /api/v1/ai/industry-demand` aggregates only across `>= 3` distinct factories and strips all company identifiers.
4. **Rate & Token Limits:**
   - Dedicated rate limiter on `/api/v1/ai/*` (e.g., 20 chat requests / 15 min per user).
   - Input message length capped (e.g., 1,000 chars); conversation context window capped to last 10 turns; `maxOutputTokens` capped in Gemini config.
5. **Graceful Degradation:** If `GEMINI_API_KEY` is missing or Gemini returns an error/quota limit, forecasting and search endpoints **still function** using deterministic statistical results and structured fallback templates, while logging error codes without leaking user records or prompts.

---

## 18. Geographical Discovery

- **Backend (`geo.service.js`):**
  - Stores `[longitude, latitude]` in GeoJSON `Point` format on `FactoryProfile` and `SupplierProfile` with `2dsphere` indexes.
  - Uses MongoDB `$geoNear` aggregation stage (`spherical: true`, `maxDistance: radiusKm * 1000`, `distanceMultiplier: 0.001`) to return exact `distanceKm` sorted nearest-first.
- **Frontend (`SupplierMapView.jsx`, `CoordinatePickerMap.jsx`):**
  - Uses **Leaflet** + **OpenStreetMap** tile server (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`).
  - Renders factory marker, supplier markers (colour-coded by supplier type/verification), interactive popup cards, and radius circle overlay.
  - **Coordinate Integrity Rule:** Never invent or hardcode fake coordinates for suppliers. Coordinates are captured explicitly via map pin drop or browser geolocation permission during profile setup/editing.

---

## 19. Notifications

- **Backend (`notification.service.js`):** Automatically creates `Notification` documents on:
  1. New request submitted (`request_new` -> Supplier)
  2. Quotation submitted (`request_quoted` -> Factory)
  3. Request accepted (`request_accepted` -> Factory)
  4. Request rejected (`request_rejected` -> Factory)
  5. Request status updated to `processing` / `completed` / `cancelled` (`request_status` -> Counterparty)
  6. AI reorder alert generated (`ai_alert` -> Factory, optional)
- **Endpoints:**
  - `GET /api/v1/notifications` (returns unread count + recent 25 notifications)
  - `PATCH /api/v1/notifications/:id/read`
  - `PATCH /api/v1/notifications/read-all`
- **Frontend:** `NotificationContext` polls every 30 seconds (and on window focus) when authenticated, updating the `NotificationBell` badge.

---

## 20. Analytics Architecture

- **Factual Analytics Routes (`/api/v1/analytics/*`):**
  - `GET /api/v1/analytics/factory`: Confirmed total spend, request status counts, top parts, spend by industry, spend by category, monthly spend trend.
  - `GET /api/v1/analytics/supplier`: Confirmed total revenue, active/low-stock counts, most requested parts, demand by industry, stock movement summary.
- **Separation Principle:** `/api/v1/analytics/*` serves 100% deterministic MongoDB facts; `/api/v1/ai/*` serves predictions, recommendations, and NLG explanations. Both return Recharts-ready `{ label, value, series }` structures.

---

# SUPPORTING SECTIONS

## 21. Integration Requirements & End-to-End Flows

```mermaid
flowchart TD
    A["1. Factory selects Industry & registers"] --> B["2. FactoryProfile + GeoJSON saved"]
    C["3. Supplier selects Type & Industries"] --> D["4. SupplierProfile + Listings saved"]
    B --> E["5. Factory searches SpareParts scoped to Industry"]
    D --> E
    E --> F["6. Factory submits SparePartRequest"]
    F --> G["7. Supplier receives Notification & Accepts/Quotes"]
    G --> H["8. Confirmed Transaction record created atomically"]
    H --> I["9. Analytics aggregates confirmed Transactions"]
    I --> J["10. Forecast Service computes Demand & Reorder Dates"]
    J --> K["11. Intelligence Dashboard & AI Chatbot serve grounded insights"]
```

**16-Step Verification Walkthrough:**
1. Factory selects one or more industries from the 10 verticals.
2. Factory completes profile (machinery, location, preferences).
3. Supplier selects one of the 8 supplier types.
4. Supplier selects all industries, machinery, categories, and brands served.
5. Supplier creates spare-part listings linked to industry, machinery, and category.
6. Backend persists profiles, classifications, indexes, and inventory in MongoDB.
7. Factory searches within its active industry (plus optional filters & radius).
8. Backend returns real matching `SparePart` records with `SupplierProfile` metadata.
9. Factory submits a `SparePartRequest` with quantity and delivery requirements.
10. Supplier receives an in-app notification and views the request in `IncomingRequestsPage`.
11. Supplier accepts (or quotes -> confirmed), triggering atomic `Transaction` creation.
12. Transaction becomes visible in both Factory and Supplier `TransactionHistory` views.
13. Historical Transaction Analysis aggregates frequencies, intervals, and spend.
14. Demand Forecasting Engine produces predictions (or `insufficient_data` notice if `< 3` txns).
15. AI Chatbot queries authorised backend tools to answer factory/supplier questions accurately.
16. Dashboards display factual analytics alongside clearly badged AI forecasts.

---

## 22. Four-Person Team Distribution & Collaboration Protocol

### 22.1 Developer Ownership Matrix

| Member | Role Focus | Owned Modules & Files |
| :--- | :--- | :--- |
| **Member 1** | **Frontend: Factory & Industry Experience** | `LandingPage`, `IndustriesPage`, `IndustryDetailPage`, `IndustryGridSelector`, `RegisterFactoryPage`, `FactoryOverviewPage`, `FindSparePartsPage`, `PartDetailPage`, `FactorySuppliersPage` (+ Leaflet map), `MyRequestsPage`, `FactoryTransactionsPage`, `SavedSuppliersPage`, `FactoryProfilePage`. |
| **Member 2** | **Frontend: Supplier & AI Experience** | `RegisterSupplierPage` (3-step wizard), `SupplierDirectoryPage`, `SupplierPublicProfilePage`, `SupplierOverviewPage`, `SupplierInventoryPage`, `AddEditProductPage`, `IncomingRequestsPage`, `SupplierTransactionsPage`, `SupplierAnalyticsPage`, `FactoryIntelligencePage`, `SupplierIntelligencePage` (Recharts), `FloatingChatWidget`, `ChatWindow`, `FactoryAssistantPage`, `SupplierAssistantPage`. |
| **Member 3** | **Backend: Core Platform** | `server.js`, `app.js`, `config/*`, `User`, `Industry`, `FactoryProfile`, `SupplierProfile`, `SparePart`, `SavedSupplier` models, `industries.seed.js`, `auth` routes/controllers/services, `classification.service.js`, `part.service.js`, `search.service.js`, `upload.middleware.js`, `validate.middleware.js`, security/CORS/rate-limiting. |
| **Member 4** | **Backend: Transactions & AI** | `SparePartRequest`, `Transaction`, `ChatConversation`, `AIForecast`, `Notification` models, `request.service.js`, `transaction.service.js`, `geo.service.js`, `analytics.service.js`, `notification.service.js`, entire `src/ai/*` layer (`transaction-analysis`, `forecast`, `recommendation`, `chatbot`, `prompt`), Gemini integration, integration tests, Render/Atlas deployment support. |

### 22.2 Shared Contract & Git Workflow

- **Branching Model:** `main` (production) <- `develop` (integration) <- `feature/<member>-<module>` (e.g., `feature/m3-parts-search-api`).
- **API Contract First:** Members 3 & 4 publish request/response schemas and Postman/OpenAPI examples before Members 1 & 2 wire live endpoints (Members 1 & 2 can stub service modules against the agreed JSON contracts during Day 1).
- **AI Coding Agent Protocol:** When delegating tasks to an AI coding agent, always point it to the specific section of `IMPLEMENTATION.md`, specify owned directories to avoid merge conflicts across the 4 developers, and require Zod schema + test verification before merging into `develop`.

---

## 23. Implementation Priorities (P0 / P1 / P2)

> **Rule:** Never sacrifice a working P0 marketplace to build P1/P2 enhancements. Ship P0 end-to-end first, then layer P1 intelligence.

| Priority | Scope | Features Included |
| :--- | :--- | :--- |
| **P0 — Mandatory MVP** | Core Marketplace & Persistence | JWT auth + role routing (`factory`, `supplier`), 10-industry seed + selection, 8 supplier types registration & profile, Supplier Inventory CRUD + image upload, Industry-specific Spare-Part Search & filters, Supplier Directory, Request creation + Accept/Reject workflow, Confirmed `Transaction` creation & history, Basic Factory & Supplier dashboards, MongoDB Atlas persistence, Vercel + Render deployment. |
| **P1 — Major Differentiators** | Intelligence, Geo & UX Polish | Historical Transaction Analytics (Recharts), Baseline Demand Forecasting (WMA/SES + confidence + insufficient-data guard), Gemini NLG forecast explanations, SpareLink AI Assistant (tool-calling chatbot with product/supplier cards), Industry-level anonymised demand insights, Supplier restock/demand insights, Leaflet/OSM nearby supplier radius search, In-app notifications, CSV transaction export. |
| **P2 — Future Enhancements** *(Optional)* | Advanced Scale & Integrations | ARIMA/Prophet time-series ML microservice, Automated reorder workflows, Supplier performance scoring, Ratings & reviews, Forgot/Reset password email flow (SMTP/Resend), Payment gateway integration (Razorpay/Stripe), Logistics/shipment tracking integration, Admin moderation UI. |

---

## 24. Testing and Acceptance Criteria

### 24.1 Automated & Manual Test Suite (`backend/tests/`)

| Test Area | Key Assertions |
| :--- | :--- |
| **Industry & Classification** | Seed creates all 10 industries; factory/supplier multi-industry selection persists; filtering `/parts` and `/suppliers` by `industryId` returns only matching records. |
| **Supplier Classification** | All 8 `supplierType` values validate; refurbished/used listings return `condition` for mandatory UI badge rendering. |
| **RBAC & Ownership** | Factory cannot access `/parts` create/update/delete or `/requests/incoming`; Supplier A cannot edit/delete Supplier B's parts (`403`) or accept Supplier B's requests (`403`). |
| **Request -> Transaction Flow** | Submitting a request creates `pending`; rejecting requires `rejectionReason` and creates **zero** `Transaction`; accepting creates exactly **one** `Transaction` (re-accepting is idempotent/`409`). |
| **AI Insufficient Data** | Organisation with `0–2` confirmed transactions receives `insufficient_data` status instead of fabricated predictions. |
| **AI Forecast Accuracy & Grounding** | Organisation with `>= 3` confirmed transactions receives deterministic quantity range, reorder date, confidence level, and stored `AIForecast` record. |
| **Chatbot Security & Isolation** | Factory A asking `"Show my transactions"` never receives Factory B's records; fabricated SKU queries return `"no matching parts found"` rather than invented items. |

### 24.2 Final Demo Acceptance Checklist (10 Mandatory Proof Points)

1. A factory selects one or more industries and registers successfully.
2. A supplier selects its supplier type, supported industries, machinery, categories, and brands and registers successfully.
3. The supplier creates industry-specific spare-part listings with specs and stock.
4. The factory discovers those parts through industry-specific search and filters.
5. The factory submits a procurement request for a part.
6. The supplier accepts or rejects the request in real time.
7. Upon acceptance, the confirmed procurement `Transaction` is stored and retrievable in both dashboards.
8. Historical transaction analytics render accurately from MongoDB aggregations.
9. SpareLink Intelligence produces an explainable demand forecast when `>= 3` confirmed transactions exist (and clearly explains insufficient data otherwise).
10. SpareLink AI Assistant answers factory and supplier queries using verified, role-authorised database records.

---

## 25. Deployment & Operations

### 25.1 Hosting Architecture

- **Frontend (`frontend/`):** **Vercel** (static Vite build + SPA rewrite rule).
- **Backend (`backend/`):** **Render** (Node.js Web Service).
- **Database:** **MongoDB Atlas** (M0/M10 cluster with Network Access configured and `2dsphere` + text indexes built).
- **AI Provider:** **Google Gemini API** (called exclusively from Render backend).

### 25.2 Environment Variable Specifications (`.env.example`)

#### `backend/.env.example`
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/sparelink?retryWrites=true&w=majority
JWT_SECRET=replace_with_long_random_64_char_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Optional Media Cloud Storage (Recommended on Render due to ephemeral filesystem)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Optional Email Transport for P2 Forgot/Reset Password
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
```

#### `frontend/.env.example`
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_APP_NAME=SpareLink
```

### 25.3 Build, Start, CORS & Health Check Configuration

| Target | Root Directory | Build Command | Start Command |
| :--- | :--- | :--- | :--- |
| **Vercel (Frontend)** | `frontend` | `npm install && npm run build` | Output directory: `dist` (add `vercel.json` rewrite `/(.*) -> /index.html` for React Router) |
| **Render (Backend)** | `backend` | `npm install` | `npm start` (`node src/server.js`) |

- **CORS (`backend/src/config/cors.js`):** Allowlist `process.env.CLIENT_ORIGIN` (e.g., `https://sparelink.vercel.app`) plus `http://localhost:5173` in development, with `credentials: true` and explicit allowed methods (`GET, POST, PUT, PATCH, DELETE, OPTIONS`).
- **Health Check (`GET /api/v1/health`):** Returns `{ status: 'ok', db: 'connected' | 'disconnected', aiConfigured: Boolean(process.env.GEMINI_API_KEY), timestamp }` (`200` if DB connected, `503` otherwise) for Render health probes.
- **Logging:** Use `morgan` (dev) and structured JSON logging (`pino`) in production. **Never log** `req.body.password`, JWT tokens, `GEMINI_API_KEY`, full chat prompts containing confidential company data, or raw database connection strings.

### 25.4 Production Deployment Checklist

1. Provision MongoDB Atlas cluster; whitelist Render outbound IPs (or `0.0.0.0/0` with strong credentials) and run `node src/seeds/industries.seed.js` against production DB to seed all 10 industry verticals.
2. Deploy `backend/` on Render; set all `backend/.env` variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLIENT_ORIGIN`).
3. Verify `GET https://<render-service>.onrender.com/api/v1/health` returns `200` with `db: "connected"`.
4. Deploy `frontend/` on Vercel; set `VITE_API_BASE_URL=https://<render-service>.onrender.com/api/v1` and add `frontend/vercel.json` SPA fallback.
5. Update `CLIENT_ORIGIN` on Render to the final Vercel production URL.
6. Run the 10-point End-to-End Acceptance Checklist (Section 24.2) in production before demo/handover.
