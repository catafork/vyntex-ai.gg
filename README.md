# Command Center edition

For Windows installation, admin features, safety and verification, see [COMMAND-CENTER-SETUP.md](COMMAND-CENTER-SETUP.md). The original VYNTEX retail and demo workspaces remain included.

# VYNTEX AI — Live Retail & Admin

**For the real Django-connected website, follow [LIVE-SETUP.md](LIVE-SETUP.md).** The original standalone sample workspace described below remains available at `/#/app` and does not use the real database.

## Quick Start (One Command on Windows)

After cloning, run from the project root in PowerShell:

```powershell
.\start.ps1
```

It automatically creates `backend/.venv`, installs backend & frontend dependencies, prompts privately for `GEMINI_API_KEY` if `backend/.env` is missing, runs migrations, and launches both Django (`http://127.0.0.1:8000`) and React (`http://127.0.0.1:5173/#/login`).

## Gemini AI Assistant Setup (Any Laptop)

For security, `backend/.env` is intentionally excluded from Git so your API key is never exposed. After cloning this repository on any laptop (Windows, macOS, or Linux), run the interactive setup helper once:

```sh
python backend/setup_env.py
```

*(On macOS/Linux, use `python3 backend/setup_env.py`.)*

- Input is hidden and saved only to your local, gitignored `backend/.env`.
- Verify setup anytime (without printing the key) with `python backend/setup_env.py --check`.
- Alternatively, copy `backend/.env.example` to `backend/.env` and fill in `GEMINI_API_KEY=`.
- If `backend/.env` is missing, the rest of the app still runs normally and the AI Assistant returns a safe `503` configuration error instead of crashing or returning fake responses.
- To let others use Gemini with **no local `.env` at all**, deploy the Django backend to a cloud host and set `GEMINI_API_KEY` in the server's secret environment variables.

# VYNTEX AI — Retail intelligence frontend

Standalone frontend prototype for local retail. React + TypeScript + Vite, Tailwind CSS, Framer Motion, Recharts and Lucide icons.

## Run in VS Code

1. Extract the ZIP and open the `vyntex-frontend` folder in VS Code.
2. Install Node.js 22 LTS (22.12 or later, or Node 24 LTS) if you do not already have a supported version.
3. Open Terminal → New Terminal, in the project folder:

```sh
npm ci
npm run dev
```

4. Open **http://127.0.0.1:5173** (or the URL printed by Vite). Click **Explore live demo**.

Stop the dev server with Ctrl+C.

## Quality checks

```sh
npm test
npm run build
npm run preview
```

## Recommended demo flow

1. Open the dashboard and review the fictional sample retail records.
2. Open SmartBuy, set a budget (try NPR 10,000) and generate the purchase plan.
3. Record a new sale. Inventory, revenue and the ledger update locally.
4. Review a purchase invoice: choose an image if desired, manually fill the verified invoice's supplier, reference, product, quantities and unit costs; confirm and update inventory.
5. Return to SmartBuy and generate a fresh plan; recommendations use the changed records.
6. Review customer balances, forecast and analytics. Try the assistant's suggested questions.

## What's implemented

- Responsive landing, local sign-in/onboarding, dashboard, catalog, inventory, sales, customers, Udhaaro ledger, invoice review, demand forecast, SmartBuy, analytics, assistant and preferences.
- The local store persists across refreshes. Sample records are fictional and labeled; a blank workspace can be created. CSV exports and JSON export work locally.
- SmartBuy ranks shortages, respects the budget in integer paisa, and uses recent recorded demand and configured minimum levels. Forecasts use simple 30-day sales averages.
- The assistant is rules-based and supports practical questions against current records. It does not send data to an LLM.
- Local image preview and manually verified invoice entry work; automatic OCR is not connected.
- Language preferences partially localize navigation and greetings; full translations are a future integration.
- This is not production authentication, cloud synchronization, trained forecasting or a live Claude integration. Use fictional data only. Browser storage is not a secure database.

## Backend integration (next phase)

`src/lib/types.ts` defines the workspace records, `src/lib/domain.ts` handles pure business calculations, `src/lib/store.tsx` isolates demo state/persistence, and `src/lib/api.ts` contains the future Django REST request boundary and proposed routes. Copy `.env.example` to `.env.local` when a backend exists and set its API URL. No requests are sent to a backend in this build. Implement real auth, validation and transaction-safe stock/credit operations on the server; replace local store mutations with authorized requests; use server-side keys for Claude and OCR. Never put API secrets in Vite environment variables.

No GitHub repository is needed to run this project. Connect it only after the backend is implemented and the integration is verified.

## Updated design and offline export

The landing page includes an interactive product tour, a sample purchasing simulator and expandable FAQs. Preview numbers come from a separate fictional shop. Choose “Use this budget in my workspace” to transfer only the budget. Generate a plan, choose “Review as invoice”, and check the draft against a delivery before confirming. Drafts are temporary until confirmed.

Use Ctrl+K / Cmd+K for navigation, customer and product lookup. Use Day book on the dashboard for sales by payment method, purchases and repayments, with daily CSV export.

Run `npm run standalone` to regenerate the single offline file at `dist/Vyntex.html`. It embeds fonts, image, scripts and dependency notices. Browser storage is tied to the origin or local file. A different copy or a different URL can have different records. The standalone file is a production build. Edit the React sources here and build again to update it.

## Editorial edition
The interface defaults to light mode; the floating Dark/Light control persists the selection locally. The landing preview uses the current workspace's recorded sales and stock data. Existing routes and business logic are retained. Run `npm ci`, `npm run build`, and `npm test` locally before deployment.

## Operations demo upgrade
Use the sidebar retailer selector, Admin demo, Checkout and Warehouse routes. Three fictional local workspaces are provided. Admin creates a new empty workspace. CSV import accepts simple unquoted rows with the header displayed in Inventory. Checkout records cash, manual digital payment or customer credit. Warehouse transfers are local stock adjustments. Analytics use the selected workspace's records. All records persist in browser localStorage; no backend, authentication, payment verification, cross-device synchronization or conflict resolution is implemented. The production service worker attempts to cache the application shell after an online visit; offline reload requires a successful cache installation and should be tested using npm run build and npm run preview. Do not use this demo for real customer records. Build verification was blocked by unavailable npm dependencies.
