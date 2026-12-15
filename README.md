# Sri Ram Sweets ERP

Daily register (bahi khata) style ERP for a sweets & namkeen shop — converted
from the original single-file HTML app to **Next.js 16 (App Router) + TypeScript +
Prisma (SQLite) + Tailwind**.

## Modules

| Module | What it stores |
| --- | --- |
| Dashboard | Live stats: today sale/production, closing stock, 7-day sales chart, recent activity |
| Daily Production | Per-date, per-product production entries |
| Daily Sale | Per-date, per-product sales (product dropdown lists the full catalogue) |
| Material Import | Raw material purchases (Pani/Koya/Mava/Milk/Chhena/Rice...) with vendor, transport |
| Product | Product master — add/edit/delete products, feeds every entry-form dropdown |
| Returning Product | Per-date returns |
| Balanced Product | Per-date closing balance |
| Rate | Rate master |
| History | Search/edit/delete across all saved dates |

All data is persisted in SQLite via Prisma (`db/custom.db`). Every list has
date-grouped records, editable entries, search and delete.

## Local development

```bash
bun install
bun run db:push        # create schema
bun run dev            # http://localhost:3000
```

`.env`:

```
DATABASE_URL=file:./db/custom.db
```

## Deploying to Vercel (fix for the blank page)

The earlier blank deployment was caused by `output: "standalone"` + a build
script with `cp` commands that Vercel cannot use. Both are removed now.

1. Push this repo to GitHub (done) and import it in Vercel.
2. Vercel auto-detects Next.js. Build command `prisma generate && next build`
   comes from `package.json`.
3. Add an environment variable in Vercel → Project → Settings → Environment Variables:

   ```
   DATABASE_URL = file:/tmp/sriram-erp.db
   ```

   The app also falls back to this automatically when the variable is missing,
   and it creates the tables + seeds the product catalogue on first request.

> **Note:** SQLite lives on the server filesystem. On Vercel serverless the
> `/tmp` file is ephemeral (resets on cold starts), so entries may reset. For
> permanent cloud storage switch `provider` in `prisma/schema.prisma` to
> `postgresql` with a free Neon/Supabase URL — the app code stays the same.
