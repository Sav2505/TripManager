# ביחד בדרך

Trip planning for two, with a shared itinerary, expenses, cash, insurance and reminders.

## Local development

1. Install dependencies from the workspace root with `pnpm install`.
2. Set `TURSO_URL` and `TURSO_TOKEN` in `Backend/.env`. The server creates its table on startup.
3. Run `pnpm --filter Backend start` from the workspace root.
4. Run `pnpm --filter stock-max dev` in a second terminal and open the Vite URL.

Vite proxies `/api` requests to `http://localhost:5000`. A production deployment must route `/api` to the backend and use HTTPS.

## Sharing and data

The initial screen is example data. Creating a trip saves it to Turso and puts a private sharing key in the URL. Anyone with that link can read and edit the trip, so share it only with trusted people. There are no individual accounts or automatic live updates. If two people edit an outdated version, the second save is rejected; refresh to load the latest version before trying again.

All amounts use the trip's selected currency; changing it does not convert existing amounts. Cash is tracked separately and is not included in the expense total.