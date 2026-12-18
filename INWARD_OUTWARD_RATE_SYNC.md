# Inward → Outward Rate Auto-Sync

Fix for: **Inward la rate fix pannitom, but Outward la adhu auto pick aaguthu only at creation time.
Inward rate change panna Outward la onnum change aagaadhu.**

Outward rate now always references the Inward rate, and stays in sync — for DRAFT **and**
CONFIRMED entries — inside one strict `DB::transaction`, with zero duplicate ledger/stock rows.

---

## Before

```
INWARD  (rate = 100, qty = 100)   amount = 10,000
   │  lot.unit_cost = 100  ──(one-time auto-pick at creation)──┐
   ▼                                                            ▼
LOT L1  available 100, issued 0, unit_cost 100            OUTWARD  rate = 100, qty = 4
   │                                                            │
   │  user edits INWARD rate 100 → 150                          │  ❌ still 100
   ▼                                                            ▼
LOT L1  stock_value += delta, unit_cost moves        OUTWARD  rate = 100, amount = 400   ❌
OUTWARD ledger row  rate = 100, amount = 400                     ❌
Outward header total_amount = 400                                ❌
```

What was actually broken:

| # | Problem | Where |
|---|---------|-------|
| 1 | Rate auto-picked **only once**, at outward creation. No propagation path at all. | `OutwardController::store` (rate fallback only when `0`/empty) |
| 2 | `OutwardController::update` / `Outward::openEdit` just echoed the stored rate back. | `OutwardController.php`, `frontend/.../Outward.jsx` |
| 3 | `InwardController::update` never touched `outward_items`, `outward_entries`, or `OUTWARD` ledger rows. | `InwardController.php` |
| 4 | `lots.unit_cost` used `stock_value + amount_delta` on an **available_qty** basis → wrong once the lot was partly dispatched. | `InventoryLedgerService::applyInwardToLot` |
| 5 | Frontend cached `/lots` **once at page mount**, so even the "Lot: ₹x" hint went stale. | `Outward.jsx useMasterData` |

### Problem 4 in numbers (rate-only edit, lot already partly dispatched)

| | Before | After |
|---|---|---|
| Inward | 100 qty @ ₹100 = ₹10,000 | 100 qty @ ₹110 = ₹11,000 |
| Outward (already dispatched) | 60 qty | 60 qty |
| Lot `available_qty` | 40 | 40 |
| Lot `issued_qty` | 60 | 60 |
| Lot `stock_value` (before) | 4,000 (= 40 × 100) | 4,000 |
| `amount_delta` | +1,000 | +1,000 |
| Lot `stock_value` (after) | **5,000** ❌ | **4,400** ✅ (= 40 × 110) |
| Lot `unit_cost` | **125** ❌ | **110** ✅ |

Root cause: `stock_value` was being moved by a delta measured against the *full received*
quantity, while `unit_cost` divided it by the *available* quantity.

---

## After

```
PUT /api/inward/{id}          ← ONE DB::transaction
 ├─ 1. inward_items.rate / amount / header total   (updated in place)
 ├─ 2. lot cost delta                              (available + issued basis)
 ├─ 3. INWARD ledger row                           (same row id — never re-posted)
 └─ 4. InventoryLedgerService::syncOutwardRatesFromInward()
        ├─ resolve lots of this inward  → lockForUpdate
        ├─ for each OUTWARD entry (DRAFT + CONFIRMED, skips CANCELLED):
        │     outward_items.rate  = inward rate
        │     outward_items.amount = qty × rate − discount + charges
        │     OUTWARD ledger row   → UPDATE in place (matched by lot_number, fallback single)
        │     outward_entries.total_amount = SUM(items.amount)
        └─ unchanged lines are skipped → idempotent, re-runnable
```

```
INWARD  rate 100 → 150                       (1 transaction, all-or-nothing)
   ├── LOT L1   unit_cost 100 → 150, stock_value 9,600 → 14,400
   ├── INWARD ledger row   rate 150, amount 15,000   ← SAME row id
   └── OUTWARD line        rate 150, amount 600      ✅
        └── OUTWARD ledger row  rate 150, amount 600  ← SAME row id
        └── outward_entries.total_amount = 600        ✅
```

### Behaviour matrix

| Case | Result |
|---|---|
| Inward rate edit → CONFIRMED outward on that lot | rate + amount + header + ledger row all updated |
| Inward rate edit → DRAFT outward on that lot | rate + amount + header updated, **no** ledger row created |
| Inward qty edit (rate same) | outward untouched (idempotent guard) |
| Outward already cancelled | skipped (audit trail preserved) |
| Mixed outward (no `lot_id`) | skipped — no single inward to reference |
| Run twice / run with no change | 0 writes, row counts unchanged |
| New outward creation | rate auto-picked from `inward_rate` (falls back to lot cost) |

### Rate source of truth

`InventoryLedgerService::resolveLotRate(Lot)` → the `rate` booked on the inward line
(`inward_items.rate` matched on `company + branch + item + lot_number`), falling back to
`lots.unit_cost` for non-inward lots (opening / production / transfer).

`GET /api/lots` now also returns **`inward_rate`**, so the dispatch screen auto-fills from the
inward rate instead of a blended lot cost.

---

## Files changed

### Backend (`backend/`)

| File | Change |
|---|---|
| `app/Services/InventoryLedgerService.php` | `applyInwardToLot` + `confirmInward` cost basis fixed to `available + issued`; new `resolveLotRate()`, `syncOutwardRatesFromInward()`, `syncOutwardEntryRates()` |
| `app/Http/Controllers/InwardController.php` | `update()` calls `syncOutwardRatesFromInward()` inside the existing transaction (CONFIRMED + DRAFT paths) |
| `app/Http/Controllers/OutwardController.php` | `store()` rate auto-pick now uses `resolveLotRate()` |
| `app/Http/Controllers/LotController.php` | `inward_rate` stamped on `index()` + `show()` in one query |
| `app/Http/Controllers/TrashController.php` | inward restore uses the same corrected cost basis + re-syncs outward rates |

### Frontend (`frontend/`)

| File | Change |
|---|---|
| `src/pages/inventory/Outward.jsx` | `loadLots()` refetches lots on every modal open; `lotRateOf()` helper reads `inward_rate ?? unit_cost`; lot dropdown / rate hint / save fallback all use it |

---

## Test results

`php vendor/bin/phpunit --testsuite Feature`

```
✔ Inward rate change propagates to confirmed outward in place
✔ Inward rate change also updates draft outward
✔ Inward rate change keeps lot cost exact when partially dispatched
✔ Inward rate sync is idempotent and never duplicates rows
✔ Resolve lot rate prefers inward line over weighted lot cost
```

5 new tests added to `backend/tests/Feature/InventoryLedgerTest.php`.

Regression check (stashed the change and re-ran):

| Suite | Before fix | After fix |
|---|---|---|
| `tests/Feature` | 15 tests, 1 failure | 21 tests, 1 failure |
| `tests/Unit` | 3 failures (Settlement calc, pre-existing) | unchanged |

The single remaining failure (`Trash inward subtracts stock but lot remains visible`) **pre-dates
this fix** — verified by running the suite on stashed/original code.

Also: `php -l` clean on all 5 PHP files, `npm run lint` clean on `Outward.jsx`.

---

## Manual verification

```bat
cd backend   && php artisan serve --host=127.0.0.1 --port=8000
cd frontend  && npm run dev
```

1. **Inward** → create a lot, rate `100`, qty `100` → save (auto-confirms).
2. **Outward** → dispatch `4` from that lot → rate auto-fills `100`, amount `400`.
3. **Inward** → edit that entry → change rate to `150` → save.
4. Open the **Outward** entry → rate now shows `150`, amount `600`, total `600`.
5. `GET /api/outward/{id}` → `items[0].rate = 150`.
6. `GET /api/lots` → that lot has `unit_cost = 150` **and** `inward_rate = 150`.
7. Repeat step 3 with `150` → nothing changes (idempotent), row counts stay the same.
