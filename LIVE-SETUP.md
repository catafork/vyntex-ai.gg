# VYNTEX AI — Live Retail & Platform Admin

This full source edition includes the upgraded Platform Command Center. See [COMMAND-CENTER-SETUP.md](COMMAND-CENTER-SETUP.md) for the latest install and verification instructions.

## Keep your existing files safe

This ZIP is a source update, not a database backup. It intentionally contains no .git directory, Django database, virtual environment, node_modules, private .env files, or test credentials.

1. Stop both development servers (Ctrl+C).
2. Back up your existing `backend/db.sqlite3` and any private environment settings separately.
3. Extract this ZIP to a temporary folder and copy its contents into your existing `vyntex-ai-tan` project folder. Allow source files to be replaced. **Do not delete .git, backend/.venv, or backend/db.sqlite3.** The existing Git repository, account records, and real shop data remain yours.
4. Open the existing project in VS Code.

## Terminal 1: Django server (PowerShell)

```powershell
cd "C:\Users\Asus\Downloads\vyntex-ai-tan\backend"
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DJANGO_SECRET_KEY = (.\.venv\Scripts\python.exe -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())")
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Keep this terminal running. The generated secret is for a local session only; any previous token becomes invalid when the key changes. For a shared or deployed environment use a persistent environment secret (not a committed file), HTTPS and production settings.

## Terminal 2: React server (PowerShell)

```powershell
cd "C:\Users\Asus\Downloads\vyntex-ai-tan"
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:5173/#/login. Use your existing Django account (NOT your GitHub account). A retailer opens My Shop; a Django superuser automatically opens Platform Admin.

- Live retailer: http://127.0.0.1:5173/#/live
- Platform Admin: http://127.0.0.1:5173/#/platform-admin
- Separate local sample demo: http://127.0.0.1:5173/#/app
- Original Django administration: http://127.0.0.1:8000/admin/

Sign in again after reloading the tab. Access and refresh tokens stay in memory, not localStorage. The UI uses real Django permissions, including server-side superuser checks.

If you have no superuser, stop Django and run `.\.venv\Scripts\python.exe manage.py createsuperuser` in the backend terminal, then start Django again. Do not add your passwords or tokens to Git.

## Present this flow

- Sign in as an existing retailer. Add products individually or import a CSV (download the template, edit the rows in Excel, export as CSV). Import supports up to 2,000 rows per file, under 2 MB; duplicate SKUs and invalid rows cancel the whole upload.
- Search checkout by name, SKU or barcode. A USB barcode scanner that types characters and Enter can add an exact match; no barcode hardware or camera has been tested. Add quantity, choose cash/digital/credit, complete the sale, and print the receipt. Credit requires a customer.
- Check Products, Sales, Overview, Customers and Forecast. A sale updates stock, revenue, profit and graphs from Django; current data is refreshed after each successful mutation. Expired products are blocked from checkout. Transfers move items between shop and warehouse without changing total stock.
- Record a customer repayment and an electricity/rent bill. Graphs reflect the new records. Forecasts are estimates using the backend weighted-moving-average calculation, not predictions from an external language model.
- Sign out. Sign in as a Django superuser. The platform dashboard shows aggregate retailer results (not platform earnings), shop registration, payment methods, expenses, stock warnings, and retailer rankings. Add an owner account plus a retailer in the directory; toggle retailer active status.
- English/Nepali toggle and Light/Dark are available. Existing stored names and server-generated error messages and recommendation explanations retain their original language.

## Development checks

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py test intelligence.test_live_integration
cd ..
npm.cmd test
npm.cmd run build
```

The source passed the React build and 9 existing frontend domain tests; the two new backend integration tests passed under Django 5.2 in the validation environment. Your original Django 6.1.4 requirements are unchanged. Browser visual/end-to-end testing could not be completed here because the Chromium executable was unavailable.

## Scope and offline behavior

The real workspace is connected to the local Django server. On the same computer, the website and Django can talk without public internet as long as both servers are running. It needs network connectivity if the Django server is on another device or in the cloud. The local demo remains independent; it does not save to the real shop database. This version does not implement offline live checkout queues or multi-device conflict resolution. If the connection drops during a save, refresh and review the records before retrying.

This keeps the current SQLite development database and local-only allowed hosts. Production deployment, database migration to PostgreSQL, access roles beyond retailer/superuser, audit trail and database backups are separate future work.
