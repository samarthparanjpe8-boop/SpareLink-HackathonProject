# SpareLink Backend — Part 2 Testing & Integration Guide (`tester.md`)

> **Scope:** Independent testing, verification, and merge guide for **Backend Part 2 (Transactions, Geolocation, Notifications, Factual Analytics, and SpareLink AI Intelligence)**.  
> **Zero-Collision Guarantee:** All Part 2 implementation and test files are isolated from Part 1 (Core Platform) files so both backend developers can build and test independently without Git or runtime conflicts.

---

## 1. Working & Testing Sphere Isolation

### Files Owned by Part 2 (Already Implemented)
| Layer | Files |
| :--- | :--- |
| **Config & Constants** | `src/config/gemini.js`, `src/constants/statuses.js`, `src/utils/part2Helpers.js` |
| **Middlewares (Bridged)** | `src/middlewares/part2AuthBridge.js`, `src/middlewares/part2Validate.js`, `src/middlewares/aiRateLimit.middleware.js` |
| **MongoDB Models** | `src/models/SparePartRequest.js`, `src/models/Transaction.js`, `src/models/ChatConversation.js`, `src/models/AIForecast.js`, `src/models/Notification.js` |
| **Validators** | `src/validators/request.validator.js`, `src/validators/ai.validator.js` |
| **Services** | `src/services/request.service.js`, `src/services/transaction.service.js`, `src/services/geo.service.js`, `src/services/notification.service.js`, `src/services/analytics.service.js` |
| **AI Services** | `src/ai/ai.service.js`, `src/ai/transaction-analysis.service.js`, `src/ai/forecast.service.js`, `src/ai/recommendation.service.js`, `src/ai/chatbot.service.js`, `src/ai/prompt.service.js`, `src/ai/ai.controller.js`, `src/ai/ai.routes.js` |
| **Controllers & Routes** | `src/controllers/request.controller.js`, `transaction.controller.js`, `notification.controller.js`, `analytics.controller.js`; `src/routes/request.routes.js`, `transaction.routes.js`, `notification.routes.js`, `analytics.routes.js`, `geo.routes.js`, `part2.routes.js` |
| **Isolated Test Harness** | `vitest.config.js`, `tests/helpers/registerCoreTestModels.js`, `tests/helpers/part2TestApp.js`, `tests/helpers/testDbSetup.js`, `tests/part2/*.test.js` |

### Files Reserved Exclusively for Part 1 (Untouched)
- `src/server.js`, `src/app.js`, `src/routes/index.js`
- `src/config/env.js`, `src/config/db.js`, `src/config/cors.js`
- `src/models/User.js`, `Industry.js`, `FactoryProfile.js`, `SupplierProfile.js`, `SparePart.js`, `SavedSupplier.js`
- `src/middlewares/auth.middleware.js`, `validate.middleware.js`, `upload.middleware.js`, `rateLimit.middleware.js`, `error.middleware.js`
- `src/controllers/auth.*`, `industry.*`, `supplier.*`, `factory.*`, `part.*`, `search.*`

### Merge Status
- Part 1 (`origin/main` commit `764d4bc`) has been pulled cleanly with zero source-file collisions.
- `src/routes/index.js` already mounts `part2.routes.js` (`router.use('/', part2Routes);`).
- Run Part 1's suite via `npm test` and Part 2's suite via `npm run test:part2`.

### How Collision-Free Merging Works
1. **Authentication Bridge (`src/middlewares/part2AuthBridge.js`):** Automatically delegates to Part 1's `src/middlewares/auth.middleware.js` (`protect`, `authorize`) as soon as that file exists. When running standalone tests before merge, it verifies real JWT tokens and loads `User` + profile from MongoDB.
2. **One-Line Route Mount:** When Part 1 creates `src/routes/index.js` (mounted at `/api/v1`), add only:
   ```js
   router.use('/', require('./part2.routes'));
   ```
3. **Shared Geo Helper:** Part 1's `supplier.service.js` and `search.service.js` can optionally import `{ buildGeoNearStage }` from `../services/geo.service`.
4. **Test Sphere Isolation:** Run Part 2 tests via `npm run test:part2` (only executes `tests/part2/*.test.js` using an in-memory MongoDB instance via `mongodb-memory-server`), so Part 1 can keep its own test files in `tests/part1/` without touching Part 2's harness.

---

## 2. Running the Automated Test Suite

From `SpareLink-HackathonProject/backend`:

```powershell
# Install dependencies (first time only)
npm install

# Run only Part 2 integration tests (isolated in-memory MongoDB)
npm run test:part2
```

### What `npm run test:part2` Verifies
| Test File | Test Cases Covered |
| :--- | :--- |
| `tests/part2/requests-transactions.test.js` | • Unauthenticated access blocked (`401`)<br>• Request creation + supplier notification<br>• Rejection requires `rejectionReason` (`400` if missing) & creates **0** transactions<br>• Quotation (`pending -> quoted`) -> Accept (`accepted`) creates **1** `Transaction` (`confirmed`), decrements `SparePart` stock<br>• Duplicate accept blocked (`409`)<br>• Cross-supplier & cross-factory isolation (`403`)<br>• Status sync (`processing`, `completed`) & factory `cancel` |
| `tests/part2/geo-notifications-analytics.test.js` | • `$geoNear` nearby supplier query (`distanceKm`, radius cutoff)<br>• Notification listing, unread count, `read`, `read-all`<br>• Factual factory & supplier analytics excluding unaccepted (`pending`) requests & enforcing role guards (`403`) |
| `tests/part2/ai-forecast-chatbot.test.js` | • `< 3` confirmed transactions returns `insufficient_data` (never fabricates forecasts)<br>• `>= 3` confirmed transactions generates deterministic WMA/SES forecast, stores `AIForecast`, flags supplier stockout risks & slow-moving SKUs<br>• Industry demand privacy gate suppresses `< 3` distinct factories and aggregates when `>= 3`<br>• Chatbot intent routing (`SEARCH_PARTS`, `GET_RESTOCK_RECOMMENDATIONS`), clarifying question on vague queries, cross-tenant isolation, and conversation history CRUD |

---

## 3. Manual API Testing Guide (After Part 1 Server Is Up)

Start the backend (`npm run dev`) with a valid `.env` (including `MONGODB_URI`, `JWT_SECRET`, and optionally `GEMINI_API_KEY`). Set base variables in PowerShell:

```powershell
$BASE = "http://localhost:5000/api/v1"
```

### Step 1 — Obtain Factory & Supplier JWT Tokens (via Part 1 Auth Endpoints)
```powershell
$factoryLogin = Invoke-RestMethod -Method Post "$BASE/auth/login" -ContentType "application/json" -Body '{"email":"factory@example.com","password":"Password123!"}'
$F_TOKEN = $factoryLogin.token

$supplierLogin = Invoke-RestMethod -Method Post "$BASE/auth/login" -ContentType "application/json" -Body '{"email":"supplier@example.com","password":"Password123!"}'
$S_TOKEN = $supplierLogin.token
```

### Step 2 — Request -> Quote -> Accept -> Transaction Flow
1. **Factory submits a request** (replace `<PART_ID>` with a real `SparePart._id`):
   ```powershell
   $reqRes = Invoke-RestMethod -Method Post "$BASE/requests" `
     -Headers @{ Authorization = "Bearer $F_TOKEN" } `
     -ContentType "application/json" `
     -Body '{"sparePartId":"<PART_ID>","quantity":3,"targetPrice":11500,"deliveryLocation":"Pune MIDC"}'
   $REQ_ID = $reqRes.data._id
   ```
2. **Supplier checks notifications & incoming requests:**
   ```powershell
   Invoke-RestMethod "$BASE/notifications" -Headers @{ Authorization = "Bearer $S_TOKEN" }
   Invoke-RestMethod "$BASE/requests/incoming" -Headers @{ Authorization = "Bearer $S_TOKEN" }
   ```
3. **Supplier submits quotation (`pending -> quoted`):**
   ```powershell
   Invoke-RestMethod -Method Patch "$BASE/requests/$REQ_ID/status" `
     -Headers @{ Authorization = "Bearer $S_TOKEN" } `
     -ContentType "application/json" `
     -Body '{"status":"quoted","quotedPrice":11200,"note":"Ready in 3 days"}'
   ```
4. **Supplier accepts request (creates confirmed `Transaction`):**
   ```powershell
   $acceptRes = Invoke-RestMethod -Method Patch "$BASE/requests/$REQ_ID/accept" `
     -Headers @{ Authorization = "Bearer $S_TOKEN" } `
     -ContentType "application/json" `
     -Body '{}'
   $TXN_ID = $acceptRes.data.transaction._id
   ```
   - **Negative check:** Re-running `PATCH /requests/$REQ_ID/accept` must return `409 Conflict`.
5. **Verify Transaction History & Analytics:**
   ```powershell
   Invoke-RestMethod "$BASE/transactions" -Headers @{ Authorization = "Bearer $F_TOKEN" }
   Invoke-RestMethod "$BASE/transactions/$TXN_ID" -Headers @{ Authorization = "Bearer $S_TOKEN" }
   Invoke-RestMethod "$BASE/analytics/factory" -Headers @{ Authorization = "Bearer $F_TOKEN" }
   Invoke-RestMethod "$BASE/analytics/supplier" -Headers @{ Authorization = "Bearer $S_TOKEN" }
   ```

### Step 3 — Geolocation Discovery Test
```powershell
Invoke-RestMethod "$BASE/geo/nearby-suppliers?lat=18.5204&lng=73.8567&radiusKm=50" `
  -Headers @{ Authorization = "Bearer $F_TOKEN" }
```
*Expect:* Only suppliers within 50 km, each with `distanceKm` calculated via MongoDB `$geoNear`.

### Step 4 — SpareLink Intelligence (Forecasting & Privacy Gate)
1. **With `< 3` confirmed transactions for a part:**
   ```powershell
   Invoke-RestMethod "$BASE/ai/demand-forecast" -Headers @{ Authorization = "Bearer $F_TOKEN" }
   ```
   *Expect:* `hasSufficientData: false` and the part listed inside `insufficientParts` with `confidence: "insufficient_data"`.
2. **With `>= 3` confirmed transactions for the same part:**
   ```powershell
   Invoke-RestMethod "$BASE/ai/reorder-recommendations" -Headers @{ Authorization = "Bearer $F_TOKEN" }
   Invoke-RestMethod "$BASE/ai/supplier-insights" -Headers @{ Authorization = "Bearer $S_TOKEN" }
   ```
   *Expect:* Non-empty `recommendations` with `predictedQuantityRange`, `predictedReorderDate`, `confidence`, and disclaimer.
3. **Industry Demand Privacy Gate:**
   ```powershell
   Invoke-RestMethod "$BASE/ai/industry-demand" -Headers @{ Authorization = "Bearer $F_TOKEN" }
   ```
   *Expect:* `hasSufficientAggregateData: false` until at least **3 distinct factories** have confirmed transactions in the same `(industryId, componentCategory)`.

### Step 5 — SpareLink AI Assistant (Chatbot)
1. **Factory part search:**
   ```powershell
   Invoke-RestMethod -Method Post "$BASE/ai/chat" `
     -Headers @{ Authorization = "Bearer $F_TOKEN" } `
     -ContentType "application/json" `
     -Body '{"message":"I need a 2 HP motor for an agro-processing machine"}'
   ```
   *Expect:* `intent: "SEARCH_PARTS"`, `cards.parts` populated strictly from MongoDB `SparePart` documents.
2. **Vague query clarification check:**
   ```powershell
   Invoke-RestMethod -Method Post "$BASE/ai/chat" `
     -Headers @{ Authorization = "Bearer $F_TOKEN" } `
     -ContentType "application/json" `
     -Body '{"message":"I need a part for my machine"}'
   ```
   *Expect:* `cards.parts` is empty and `reply` asks clarifying questions instead of guessing.
3. **Supplier restock query:**
   ```powershell
   Invoke-RestMethod -Method Post "$BASE/ai/chat" `
     -Headers @{ Authorization = "Bearer $S_TOKEN" } `
     -ContentType "application/json" `
     -Body '{"message":"Which spare parts should I restock?"}'
   ```
   *Expect:* `intent: "GET_RESTOCK_RECOMMENDATIONS"`.
4. **History & cleanup:**
   ```powershell
   Invoke-RestMethod "$BASE/ai/chat/history" -Headers @{ Authorization = "Bearer $F_TOKEN" }
   ```

---

## 4. Troubleshooting Quick Reference

| Symptom | Likely Cause | Resolution |
| :--- | :--- | :--- |
| `401 Unauthorized` in manual tests | Missing/expired JWT or mismatched `JWT_SECRET` | Re-login via `/auth/login` and verify `.env` `JWT_SECRET`. |
| `$geoNear` fails with index error | `2dsphere` index missing on `SupplierProfile.location` | Ensure `SupplierProfile` schema has `supplierSchema.index({ location: '2dsphere' })` and `SupplierProfile.init()` has run. |
| AI endpoints return deterministic fallback text instead of Gemini prose | `GEMINI_API_KEY` not set or invalid | Add a valid `GEMINI_API_KEY` to `server/.env`; forecasts and DB cards still function deterministically without it. |
| `403 PROFILE_MISSING` | User exists in `users` without a matching `FactoryProfile` / `SupplierProfile` | Register via `/auth/register/factory` or `/auth/register/supplier` rather than inserting bare `User` docs. |
