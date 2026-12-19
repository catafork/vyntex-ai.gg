# VYNTEX — Command Center Edition

Complete React/Vite and Django project, rebuilt from the supplied latest source. Includes original landing website, offline sample demo, live retailer workspace, backend and all ordinary source assets, and a fresh production build. No Git history, private database or private environment files are included. This optional Windows bundle also includes the original dependency folders; see WINDOWS-BUNDLE-README.md. The source is the same baseline as the working 7d4ce7b version, with the upgraded administration workspace.

## 1. Install over your current project (do not delete anything)

Stop both servers with Ctrl+C. Back up the existing database outside the Git repository:

```powershell
cd "C:\Users\Asus\Downloads\vyntex-ai-tan"
if (Test-Path backend\db.sqlite3) { Copy-Item backend\db.sqlite3 "$env:USERPROFILE\Downloads\vyntex-db-backup-$(Get-Date -Format yyyyMMdd-HHmmss).sqlite3" }
```

Also back up any private environment settings you use. Extract this ZIP to a different folder and copy its **contents** into your existing project root. Choose Replace files. Never delete your current project, backend/.venv, backend/db.sqlite3, .git or private settings. Do not replace the existing database. The source adds no new database models or migration. Audit actions use Django's existing admin log table.

## 2. Backend: Terminal 1 (PowerShell)

```powershell
cd "C:\Users\Asus\Downloads\vyntex-ai-tan\backend"
Test-Path .\.venv\Scripts\python.exe
```

If False, recreate your environment with `py -3.14 -m venv .venv` then ` .\.venv\Scripts\python.exe -m pip install -r requirements.txt` (remove leading space if pasted). Existing dependencies work unchanged. Do not create a new superuser if your original account is present.

```powershell
if (-not $env:DJANGO_SECRET_KEY) { $env:DJANGO_SECRET_KEY = (.\.venv\Scripts\python.exe -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())") }
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py test
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Run the commands individually. Stop if a check or test fails. The generated key is for local development; changing it invalidates previous JWTs. For production, use a securely stored persistent key, HTTPS and production settings. Keep the server running.

## 3. Frontend: Terminal 2 (PowerShell)

```powershell
cd "C:\Users\Asus\Downloads\vyntex-ai-tan"
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

If npm dependencies are already installed from the same lockfile, npm ci can be skipped. The ZIP includes the production output in dist; the commands can rebuild it. For a plain local demo, the standalone output can be regenerated with `npm.cmd run standalone`; real retail/admin operations require the actual Django backend and a served frontend.

Open http://127.0.0.1:5173/#/login and use the existing Django superuser account. Hard-refresh (Ctrl+Shift+R) and sign in again if needed.

## 4. Platform Command Center

http://127.0.0.1:5173/#/platform-admin

- Command center: actual retailer sales in NPR, net profit, margin, transactions, a previous equal-length period comparison, active retailer counts, current inventory cost value, expenses, customer credit, rankings, recent sales, new shops and action-oriented stock alerts.
- Global shop selector: all retailers or a single shop, 7/30/90/365 days. Period comparison aligns days by their position in the two periods. Current inventory/balances are snapshots, not historical measures.
- Retailers: create, update profile, activate/deactivate, open individual revenue analytics. Changing shop contact email doesn't change the owner's Django account email.
- Users: search and inspect account roles and recorded status; activate/deactivate standard accounts. All staff and superuser accounts are protected from this control. Deactivation prevents authentication (including use of existing access tokens while inactive). No self-deactivation, password resets or privilege escalation in this panel. Django's recorded last login is not a JWT login history.
- Sales ledger: date/scope/payment filters, paginated records and individual printable invoice details. Sales and warehouse operations are still performed by legitimate retailer owners.
- Inventory: clickable low-stock, out-of-stock, expired and expiring filters, quantities and category graphs.
- Expenses, customers and repayments: current credit balances and period financial activity.
- Forecast: select one retailer for 7- and 30-day estimated demand, estimated revenue and recommended reorder quantities using the existing weighted moving average. Results are estimates, not guarantees.
- Reports: download summary metrics, daily comparison series, retailer/product rankings, payment/expense and inventory category breakdowns. Individual ledgers export the currently displayed 25-record page, not all database records.
- Admin activity: global Django administration log plus recorded command-center retailer and account changes. It records future changes made through the new controls; it is not a complete, immutable security audit or retail transaction history.
- System health: current authenticated API/database connectivity check; it is not uptime monitoring.
- Workspaces menu: main website, live shop, demo and Django administration; Django Admin requires a separate login. Live shop workspace remains restricted to shops owned by the logged-in user. Platform administrators monitor all shops through the command center, not impersonation.
- Ctrl+K / Cmd+K: section and workspace quick search. Light/dark mode, responsive panels and reduced-motion support. Admin navigation has Nepali labels; some newly added explanatory content remains in English.

## 5. Validation and Git

The source was validated with the exact Django 6.1.4, DRF 3.18.3 and SimpleJWT 5.5.1 Python packages from the supplied archive (pure Python source used on the build Linux machine, no user database read).
- Django system checks passed.
- All nine Django integration tests passed, covering real token login, protected admin access, scope, comparison values, ledger search and filters, account status, audit log, expiry/stock-related behavior and existing live retail flows.
- All nine existing frontend domain tests passed; TypeScript and the Vite production build passed, and standalone demo generation succeeded.
- Vite reports a large JS bundle warning; preserving the original single-file standalone export does not require splitting bundles.
- Browser visual/end-to-end testing remains unverified because no functional Chromium binary is available in the build workspace. Verify the interface on your laptop, especially mobile browsers and light/dark modes.

Test the admin login, open several sections, create/edit a test retailer, use its retailer login to record a sale, and refresh the admin. Verify filtered reporting, exports, and that standard accounts can't access the admin URLs. Then:

```powershell
git status --short
git diff --stat
git add .
git diff --cached --stat
```

Make sure your private database, .env, venv, node_modules and credentials are not staged. After local verification:

```powershell
git commit -m "Build VYNTEX platform command center and integrated administration"
git push origin main
```

No production deployment or private GitHub change has been performed by this ZIP.
