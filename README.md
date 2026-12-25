# NK Wood — Timber Calculator, Inventory, Billing & AI Vision

A portable desktop-first web app for sawmills, timber merchants, and carpentry workshops. It combines Hoppus round-log and sawn-wood CFT/CBM calculations, stock inventory tracking, printable GST invoices, and live AI vision inspection (wood species & defects, log stack counting, and handwritten measurement slip OCR).

All records are stored in your browser with one-click JSON backup export and import, so you can move seamlessly between PCs.

## Run on Any PC (Windows, macOS, or Linux)

1. Install **Node.js 20+** from [nodejs.org](https://nodejs.org/).
2. Clone this repository from GitHub:
   ```bash
   git clone <YOUR_GITHUB_REPO_URL>
   cd <REPO_FOLDER>
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create a `.env` file by copying `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` in `.env` to enable the AI Vision Studio endpoints.
5. Start the app:
   ```bash
   npm run dev
   ```
6. Open `http://localhost:3000` in Chrome, Edge, or Firefox on your PC.

## Available Scripts

- `npm run dev` — Starts the Express API and Vite frontend on port 3000.
- `npm run build` — Builds the production client bundle into `dist/`.
- `npm start` — Serves the production build and `/api/vision/analyze` endpoint.
- `npm run lint` — Runs TypeScript type checking (`tsc --noEmit`).
- `npx tsx --test src/utils/woodMath.test.ts` — Runs unit tests for timber volume and billing math.
