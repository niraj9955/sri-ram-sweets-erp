import { PrismaClient } from '@prisma/client'

/*
 * Database bootstrap — works in every environment:
 *  - local sandbox / dev machine: uses DATABASE_URL from .env (db/custom.db)
 *  - Vercel / fresh server: falls back to a writable path and creates the
 *    schema automatically on first request, so the deploy is never blank.
 */

function resolveUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL
  // Vercel serverless: only /tmp is writable
  if (process.env.VERCEL) return 'file:/tmp/sriram-erp.db'
  // local fallback (relative to project root)
  return 'file:./db/custom.db'
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  dbReady: Promise<void> | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: resolveUrl(),
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db

/* raw DDL matching prisma/schema.prisma — idempotent, safe on every boot */
const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS "ImportEntry" (
    "id"        TEXT    NOT NULL PRIMARY KEY,
    "date"      TEXT    NOT NULL,
    "material"  TEXT    NOT NULL,
    "qty"       REAL    NOT NULL,
    "rate"      REAL    NOT NULL,
    "amount"    REAL    NOT NULL,
    "vendor"    TEXT    NOT NULL,
    "transport" REAL    NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS "Product" (
    "id"        TEXT    NOT NULL PRIMARY KEY,
    "name"      TEXT    NOT NULL,
    "category"  TEXT    NOT NULL DEFAULT 'Sweets',
    "price"     REAL    NOT NULL DEFAULT 0,
    "status"    TEXT    NOT NULL DEFAULT 'Active',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Product_name_key" ON "Product"("name")`,
  `CREATE TABLE IF NOT EXISTS "GroupedEntry" (
    "id"        TEXT    NOT NULL PRIMARY KEY,
    "module"    TEXT    NOT NULL,
    "date"      TEXT    NOT NULL,
    "items"     TEXT    NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
]

/**
 * Ensures the database file + tables exist before the first query.
 * Cached in a global promise so it runs once per process.
 */
export function ensureDb(): Promise<void> {
  if (!globalForPrisma.dbReady) {
    globalForPrisma.dbReady = (async () => {
      for (const sql of DDL) {
        await db.$executeRawUnsafe(sql)
      }
    })().catch((err) => {
      // allow retry on next request if bootstrap failed
      globalForPrisma.dbReady = undefined
      throw err
    })
  }
  return globalForPrisma.dbReady
}
