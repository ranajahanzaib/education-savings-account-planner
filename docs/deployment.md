# Deployment

Run pnpm build, then pnpm exec wrangler dev for a local static assets preview. Run pnpm exec wrangler deploy to deploy with an authorized Cloudflare account. The root wrangler.jsonc points to the exported assets. Headers are supplied by the public directory.
