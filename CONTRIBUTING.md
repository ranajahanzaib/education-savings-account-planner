# Contributing

Contributions to the planner are welcome. Bug reports, documentation improvements and code changes can be submitted through GitHub.

## Report a problem

Open an issue with the steps to reproduce the problem, the expected result and the observed result. Include the browser and operating system when relevant. Remove student information, financial details and other private data from examples and screenshots.

For security vulnerabilities, follow the [security policy](.github/SECURITY.md).

## Develop locally

Install Node.js 22 and pnpm 10, then run the following commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Before submitting a pull request, run the checks relevant to the change.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
```

## Submit a change

Create a branch from the default branch and open a pull request describing the change and its purpose. Include tests for changes to calculations, rule evaluation or storage. Cite official sources when updating program rules and record their verification dates.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
