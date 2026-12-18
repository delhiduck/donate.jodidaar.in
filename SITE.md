# donate.jodidaar.in — Section 80G donation site

Last updated: 2026-12-18 (IST)

- **Repo:** `delhiduck/donate.jodidaar.in` — **PUBLIC** (required for free GitHub Pages) → **never commit secrets, full PAN values, or bank statement data**
- **Serving:** GitHub Pages, `main` → `/docs`, `docs/CNAME` = `donate.jodidaar.in`, HTTPS enforced; DNS A records already point to GitHub Pages (185.199.108–111.153)
- **Status:** live but **not linked** from `jodidaar.in`; indexing disabled (`robots.txt` + `noindex`) until the Foundation approves launch
- **Backend:** `https://api01.gogie.com/api.php` (`donation_*` actions) → PostgreSQL `jodidaar` on `go`; receipts emailed from `alerts.hub@yahoo.com`

## Files (`docs/`)
- `index.html` — 80G explainer, donor form (name, PAN, address, email, phone, amount, purpose, three consents), payment step (bank/UPI from DB), FAQ
- `status.html?token=…` — donor status (awaiting payment → reported → confirmed → reconciled → approved → receipt issued)
- `receipt.html?no=…` — public receipt view (masked PAN) + print/save
- `style.css`, `donate.js`, `feedback.js`, `assets/`, `robots.txt`, `CNAME`

## Data & configuration
- Bank/UPI details, 80G URN `AANCB8208RF20251`, min/max amounts, provider mode and policy version are **served from `donation_settings`** — never hard-coded in this public repo.
- PAN is encrypted server-side (AES-256-GCM) and only `XXXXX1234F` is ever displayed.
- Foreign donations blocked while `allow_foreign=false` (FCRA permission outstanding).

## Workflow
`donation_create_intent` → donor reports UTR (`donation_report_bank_transfer`) → accounts verification (`donation_verify`) → bank reconciliation (`donation_reconcile`) → 80G compliance + final authorisation (`donation_approve`) → receipt issue (`donation_issue_receipt`); `jodidaar_donation_maintenance.py` on `go` then builds the PDF (reportlab) and emails it.

## To go live later
1. Add the payment provider keys to `/etc/pi55-web/jodidaar_env.php` and set `active_provider` in `donation_settings`.
2. Remove `noindex` + relax `robots.txt`, then link the site from `jodidaar.in`.
3. Keep the repository public-only content rule: no secrets, ever.
