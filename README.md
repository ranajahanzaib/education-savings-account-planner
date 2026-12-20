# Ledger · ESA Wallet Planner

A local first education funding planning workspace for Texas Education Freedom Accounts. Plan spending, check conditions, track recorded transfers and expenses, and export reports. Independent software; results are not government approval. No payments, submissions or reimbursements are supported.

![Dashboard with a synthetic profile showing balances and spending](docs/screenshots/overview.png)

## Screenshots

- [Spend planner with a duplicated scenario](docs/screenshots/planner.png)
- [Mobile dashboard](docs/screenshots/mobile.png)

Screenshots use the built-in synthetic sample profile.

## Start

Requires Node.js 22 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Next.js. The initial screen offers **Start setup** and an optional **Explore sample profile** action. Sample profiles are labeled synthetic and can be cleared from the dashboard. Browser data stays on this device and can be lost when browser storage is cleared. Export a backup from Settings.

## Commands

```sh
pnpm check:secrets
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

## Architecture

The static Next.js application lives in `apps/web`. Pure calculations and profile types are in `packages/domain`; rule definitions and source references are in `packages/program-rules`; checks are in `packages/compliance-engine`. Dexie and backup validation live in `packages/storage`. Profile information is stored in IndexedDB, with pending edits briefly journaled in session storage. No analytics or remote data service is used.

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

Further details [architecture](docs/architecture.md), [sources](docs/regulatory-sources.md), [rules](docs/rule-authoring.md), [calculations](docs/calculation-methodology.md), [privacy](docs/privacy.md), [deployment](docs/deployment.md).

## License & Custom Work

[![Hire me](https://img.shields.io/badge/Open%20to%20work-work%40withrana.com-brightgreen)](mailto:work@withrana.com) [![LinkedIn](https://img.shields.io/badge/LinkedIn-workwithrana-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/workwithrana)
[![Upwork](https://img.shields.io/badge/Upwork-Hire%20Me-14A800?style=flat&logo=upwork&logoColor=white)](https://www.upwork.com/freelancers/~01bbcf6edb91a8df5f)
[![Contra](https://img.shields.io/badge/Contra-Hire%20Me-000000?style=flat)](https://contra.com/ranajahanzaib/)

**License:** MIT, see [LICENSE](LICENSE). Free for personal, academic, and commercial use.

**Author:** Rana Jahanzaib

**Need this built for your stack?** Email me what you’re working on: work@withrana.com
