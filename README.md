# Ledger · ESA Wallet Planner

A local first education funding planning workspace for Texas Education Freedom Accounts. Plan spending, check conditions, track recorded transfers and expenses, and export reports. Independent software; results are not government approval. No payments, submissions or reimbursements are supported.

## Start

Requires Node.js 22 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Next.js. The initial screen offers **Start setup** and an optional **Explore sample profile** action. Sample profiles are labeled synthetic and can be cleared from the dashboard. Browser data stays on this device and can be lost when browser storage is cleared. Export a backup from Settings.

## Preview

![Desktop dashboard with synthetic data](docs/screenshots/desktop.png)

[Mobile dashboard](docs/screenshots/mobile.png)

## Commands

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

## Architecture

The static Next.js application lives in `apps/web`. Pure calculations and profile types are in `packages/domain`; rule definitions and source references are in `packages/program-rules`; checks are in `packages/compliance-engine`. Dexie and backup validation live in `packages/storage`. All profile information stays in IndexedDB. No analytics or remote data service is used.

## Methodology and limits

Amounts are integer cents. Available balance equals received transfers plus carryover less recorded spending. Outstanding expenses are commitments; category allocations are targets, so the larger of each target and its associated expenses is counted once for annual planning. Inactive scenarios do not affect balances. The technology ceiling is 10% of transfers received in the academic year, excluding carryover. The projected ceiling uses the confirmed or reference award. Scheduled installments are not assumed received.

Rules are informational and require confirmation of provider approval and applicable conditions. Texas Education Code §29.359 governs eligible expenses and related persons. The program makes final determinations. IEP funding varies; enter the actual award. Published reference amounts do not guarantee funding. Review current guidance before purchasing.

## Sources

- [Texas Education Code, Chapter 29](https://tcss.legis.texas.gov/docs/ED/htm/ED.29.htm)
- [Family guidance](https://educationfreedom.texas.gov/families/)
- [Funding schedule](https://educationfreedom.texas.gov/newsupdates/funding-timelines-and-installments/)
- [2027–28 funding announcement](https://educationfreedom.texas.gov/newsupdates/2027-28-funding-will-be-decided-by-the-legislature/)

For a local production preview, run `pnpm build` followed by `pnpm preview`. The preview listens on port 3107. Set `PORT` to choose another port.

## Cloudflare Workers

```sh
pnpm build
pnpm exec wrangler dev
pnpm exec wrangler deploy
```

The Next.js export is in `apps/web/out`. Wrangler uploads static assets and serves generated route directories directly. Deployment requires a Cloudflare account; local development requires no secrets. See [Workers static assets](https://developers.cloudflare.com/workers/static-assets/). Security headers are in `apps/web/public/_headers`.

## Privacy

Do not enter legal names, diagnoses, government identifiers or sensitive documents. Local browser storage is not a secure document vault. Backups contain the profile and expense information you entered; store them securely. Deleting local data is permanent.

Further details: [architecture](docs/architecture.md), [sources](docs/regulatory-sources.md), [rules](docs/rule-authoring.md), [calculations](docs/calculation-methodology.md), [privacy](docs/privacy.md), [deployment](docs/deployment.md).
