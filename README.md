# donate.jodidaar.in — Jodidaar Youth Foundation donation site (Section 80G)

- **Live (not yet linked from the main site):** https://donate.jodidaar.in/ — GitHub Pages, `/docs` on `main`, `docs/CNAME` = `donate.jodidaar.in`
- **Backend:** `https://api01.gogie.com/api.php` (actions `donation_*`), PostgreSQL `jodidaar` on `go`, mail relay `alerts.hub@yahoo.com`
- **Repo visibility:** PUBLIC — this repository must never contain secrets, full PAN values, bank statement data, or payment gateway keys. Bank/UPI details, 80G URN and limits are served at runtime from the `donation_settings` table via `donation_public_config`.
- **Indexing:** disabled (`robots.txt` disallow + `noindex,nofollow`) until the Foundation approves go-live. The site is deliberately **not linked** from `jodidaar.in` yet.

## Pages
- `index.html` — 80G information, donor form (name, PAN, address, email, phone, amount, purpose, consent), payment step (bank transfer / UPI) and status link.
- `status.html?token=…` — donor-facing status of a donation intent.
- `receipt.html?no=…&hash=…` — printable receipt view with public verification.
- `feedback.js` / `style.css` — shared Jodidaar look, accessibility rules (44 px targets, skip link), suggestion widget.

## Compliance notes
- Full PAN is encrypted server-side (AES-256-GCM) and only ever displayed masked (`XXXXX1234F`).
- No card data ever touches this site: payment is by bank transfer / UPI, or a future hosted gateway checkout.
- Foreign donations are blocked pending FCRA permission.
- Former name disclosure retained: *Bircom Search and Rescue Foundation*.
