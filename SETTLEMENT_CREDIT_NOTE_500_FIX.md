# Settlement Create → HTTP 500: Root Cause & Production Fix

- **Reported on:** 26-11-2026
- **URL:** `https://shrieelaxmi.in/panel/settlements/new` → Save → **500 Server Error**
- **Status:** Fixed locally, verified. Production deploy steps below.

---

## 1. Problem (symptoms)

Saving a **new settlement bill** from the panel failed with a generic
`500 Server Error` toast. No bill was created.

Production log (`storage/logs/laravel.log`) showed:

```
[2026-11-26 05:49:56] production.ERROR: SQLSTATE[23000]: Integrity constraint violation:
1062 Duplicate entry 'CN/0001/2026-27' for key 'debit_notes_debit_note_number_unique'
... insert into `debit_notes` ... (..., CN/0001/2026-27, ..., credit, ...,
Auto generated CREDIT Note from Settlement CF/2026/BR-286/0002, ...)
```

Same error also seen on `2026-11-25 10:18:25` for settlement
`LT/2026/UNIT-2/0009`.

**What worked:** `GET /settlements` (200), `POST /login` (200),
`POST /settlements` with a *non-rebate* payload (201).

**What failed:** any settlement that generates a **credit note**
(`note_type = credit` → `original_invoice_value` / manual adjustment makes
the diff negative).

---

## 2. Root cause

`App\Models\DocumentSequence::getNextNumber()`:

| document type | duplicate check against target table |
|---|---|
| `settlement` | ✅ `settlements.settlement_number` |
| `debit_note`  | ✅ `debit_notes.debit_note_number` |
| `invoice`     | ✅ `invoices.invoice_number` |
| **`credit_note`** | ❌ **none — falls through to a raw return** |

Two things combine into the crash:

1. Sequences are **per branch** (`document_sequences.branch_id`), so every
   branch's first credit note is `CN/0001/<FY>`.
2. `debit_notes.debit_note_number` has a **global** UNIQUE index
   (`debit_notes_debit_note_number_unique`), and `DN/xxxx` → `CN/xxxx`
   renames in `PdfService` / `SettlementController::show()` can also occupy
   `CN/0001/<FY>`.

So branch A (or a rename) creates `CN/0001/2026-27`, branch B's counter also
starts at 1 → **duplicate insert → `UniqueConstraintViolationException` → 500**.

Because the insert happens inside `DB::transaction(...)` in
`SettlementController::store()`, the whole settlement is rolled back —
**no partial/garbage rows are left behind**.

---

## 3. Code changes (4 files, all under `backend/`)

### 3.1 `app/Models/DocumentSequence.php` — **the actual fix**

```php
// BEFORE
} elseif ($documentType === 'debit_note') {

// AFTER
} elseif ($documentType === 'debit_note' || $documentType === 'credit_note') {
    // Sequence counters are per branch, but debit_notes.debit_note_number is
    // globally unique, so a branch's first note can collide with another
    // branch's (or with a DN->CN rename). Skip taken numbers.
    $candidate = "{$prefix}/{$formattedNum}/{$fy}";
    while (DB::table('debit_notes')->where('debit_note_number', $candidate)->exists()) {
        $seq->increment('current_number');
        ...
    }
```

Also added a helper:

```php
public static function convertNoteNumber(string $number, string $toPrefix, ?int $branchId = null, ?string $date = null): string
```

It flips `DN/…` ↔ `CN/…` and, if the target number is already taken,
allocates the next free sequence number instead of blowing up on the UNIQUE
index.

### 3.2 `app/Services/PdfService.php`

DN↔CN rename now goes through `DocumentSequence::convertNoteNumber()`
(was a bare string replace → could 500 on PDF/view).

### 3.3 `app/Http/Controllers/SettlementController.php`

Same change inside `show()` (the DN→CN auto-correction that runs on every
`GET /settlements/{id}` — this is also what the Edit form calls).

### 3.4 `app/Http/Controllers/DebitNoteController.php`

Manual credit notes were numbered with the **`debit_note` sequence**, which
produced `DN/…` numbers for credit notes (later force-renamed to `CN/…`,
feeding the collision). Now:

```php
$docType = (($data['transaction_type'] ?? 'debit') === 'credit') ? 'credit_note' : 'debit_note';
$data['debit_note_number'] = DocumentSequence::getNextNumber($docType, $branchId, $date);
```

---

## 4. Verification performed (local)

Script: creates the exact production collision inside a transaction and
rolls it back (no data left behind).

```
getNextNumber #1 => CN/0002/2026-27     # CN/0001/2026-27 already existed
getNextNumber #2 => CN/0003/2026-27
duplicate debit_note_number rows: 0
convertNoteNumber(DN/0007, free)        => CN/0007/2026-27
convertNoteNumber(DN/0088, free)        => CN/0088/2026-27
convertNoteNumber(DN/0007, CN/0007 taken) => CN/0004/2026-27
ALL CHECKS PASSED
```

`php -l` passes on all four files.

---

## 5. Does this affect production data?

**No.** Read this before deploying:

| Concern | Answer |
|---|---|
| DB migration needed? | **No** — no schema change. |
| Existing settlements / debit notes / ledger rows touched? | **No** — code-only change. |
| Numbers of already-created bills changed? | **No** — only *future* numbers are affected. |
| Partial rows from the failed attempts? | **None** — the failure was inside a transaction and rolled back. |
| Sequences reset? | **No** — `document_sequences` counters are untouched. |
| Risk of new duplicates? | Lower than before (that is the point of the fix). |

So: **safe to deploy while the system is live, no downtime, no data backfill.**

---

## 6. Production deploy

Production root: `/home/shrieela/api.shrieelaxmi.in`

> Note: `/backend/` is listed in this repo's `.gitignore`, so `git pull`
> will **not** deliver backend changes. Use the commands below.

### 6.1 Minimal deploy (fixes the 500) — one command

```bash
cd ~/api.shrieelaxmi.in && \
cp app/Models/DocumentSequence.php /tmp/DocumentSequence.php.bak && \
sed -i "s/=== 'debit_note') {/=== 'debit_note' || \$documentType === 'credit_note') {/" app/Models/DocumentSequence.php && \
grep -n "elseif (\$documentType === 'debit_note'" app/Models/DocumentSequence.php && \
php -l app/Models/DocumentSequence.php && \
php artisan optimize:clear
```

Expected `grep` line:

```
} elseif ($documentType === 'debit_note' || $documentType === 'credit_note') {
```

### 6.2 Full deploy (all 4 files, recommended)

From your **local Windows machine** (`C:\xampp\htdocs\setlement`):

```powershell
cd C:\xampp\htdocs\setlement
scp backend\app\Models\DocumentSequence.php        shrieela@<host>:/home/shrieela/api.shrieelaxmi.in/app/Models/DocumentSequence.php
scp backend\app\Services\PdfService.php            shrieela@<host>:/home/shrieela/api.shrieelaxmi.in/app/Services/PdfService.php
scp backend\app\Http\Controllers\SettlementController.php shrieela@<host>:/home/shrieela/api.shrieelaxmi.in/app/Http/Controllers/SettlementController.php
scp backend\app\Http\Controllers\DebitNoteController.php  shrieela@<host>:/home/shrieela/api.shrieelaxmi.in/app/Http/Controllers/DebitNoteController.php
```

Then on the server:

```bash
cd ~/api.shrieelaxmi.in
php -l app/Models/DocumentSequence.php
php -l app/Services/PdfService.php
php -l app/Http/Controllers/SettlementController.php
php -l app/Http/Controllers/DebitNoteController.php
php artisan optimize:clear
```

### 6.3 Post-deploy smoke test

1. Open `https://shrieelaxmi.in/panel/settlements/new`
2. Fill a bill with an **invoice/adjustment value that produces a rebate**
   (this is what triggers the credit note path).
3. Save → expect **success toast**, bill number like `LT/2026/UNIT-2/00xx`,
   and a `CN/xxxx/2026-27` debit note row with `transaction_type = credit`.
4. Re-open the bill (Edit) → must load without 500.
5. Re-check the log:

```bash
grep -c "Duplicate entry 'CN/" ~/api.shrieelaxmi.in/storage/logs/laravel.log
```

Count must stop increasing.

---

## 7. Rollback

```bash
cd ~/api.shrieelaxmi.in
cp /tmp/DocumentSequence.php.bak app/Models/DocumentSequence.php   # if 6.1 was used
php -l app/Models/DocumentSequence.php && php artisan optimize:clear
```

For the full deploy, restore the backed-up copies of the 4 files the same
way. Rollback is also **code-only → no data impact**.

---

## 8. Related / follow-up (not blocking)

- `PdfService` and `SettlementController::show()` still *rewrite* note
  numbers on read (DN→CN / CN→DN). Now collision-safe, but the read path
  mutating data is worth removing later.
- `DebitNoteController` should ideally also handle the reverse rename when
  a user flips `transaction_type` on an existing note.
- Suggestion: add a DB-level UNIQUE on `document_sequences(document_type,
  financial_year, branch_id)` handling with `insertOrIgnore` to remove the
  create-race when two requests allocate the first number of a branch.
