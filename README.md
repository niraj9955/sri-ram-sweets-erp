# Sri Ram Sweets ERP

Daily register (bahi khata) style ERP for a sweets & namkeen shop — converted
from the original single-file HTML app to **Next.js 16 (App Router) + TypeScript +
Prisma + Tailwind**.

## Database

**Neon Postgres** (cloud) — data persists everywhere: local preview and Vercel.

Connection string lives in `.env` locally (`DATABASE_URL`, never committed)
and in Vercel → Settings → Environment Variables in production.

## Modules

| Module | What it stores |
| --- | --- |
| Dashboard | Live stats: today sale/production, closing stock, 7-day sales chart, real recent activity |
| Daily Production | Per-date, per-product production entries |
| Daily Sale | Per-date, per-product sales (product dropdown lists the full catalogue) |
| Material Import | Raw material purchases (Pani/Koya/Mava/Milk/Chhena/Rice...) with vendor, transport |
| Product | Product master — add/edit/delete products, feeds every entry-form dropdown |
| Returning Product | Per-date returns |
| Balanced Product | Per-date closing stock (Balance auto = Produced − Sold) |
| Rate | Rate master |
| Report / Bill | Sales reports and customer invoices |
| History | Search/edit/delete across all saved dates |

Entry forms auto-calculate (Sale Total = Sold × Rate, Balance = Produced − Sold)
and pre-fill the rate from the product master when you pick a product.

## Local development

```bash
bun install
bun run db:generate
bun run dev            # http://localhost:3000
```

`.env`:

```
DATABASE_URL="postgresql://<user>:<pass>@<host>-pooler.<region>.aws.neon.tech/neondb?sslmode=require&pgbouncer=true"
```

To change the schema, edit `prisma/schema.prisma`, then push to Neon using the
**direct** (non-pooler) URL:

```bash
DATABASE_URL="postgresql://<user>:<pass>@<host>.<region>.aws.neon.tech/neondb?sslmode=require" bunx prisma db push
```

Demo data (product catalogue, register entries) auto-seeds on first load when
the tables are empty.

## Deploying to Vercel

1. Push this repo to GitHub and import it in Vercel (auto-detects Next.js,
   build command `prisma generate && next build` comes from `package.json`).
2. Add an environment variable in Vercel → Settings → Environment Variables:

   ```
   DATABASE_URL = postgresql://<user>:<pass>@<host>-pooler...neon.tech/neondb?sslmode=require&pgbouncer=true
   ```

   (the same pooled Neon URL used locally)
3. Redeploy. Tables + seed data are created on first request — nothing else to do.
