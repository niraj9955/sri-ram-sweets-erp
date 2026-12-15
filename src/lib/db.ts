import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

/*
 * Database — Neon Postgres (cloud, persistent on Vercel and local).
 *
 * This sandbox container injects a stale `DATABASE_URL=file:...` into every
 * process, which would override .env (real env vars win in Next.js). So the
 * resolver ignores any `file:` URL and reads .env directly. On Vercel there
 * is no .env file and no file: URL — the real env var is used as-is.
 */

function resolveUrl(): string | undefined {
  const envUrl = process.env.DATABASE_URL
  if (envUrl && !envUrl.startsWith('file:')) return envUrl
  try {
    const txt = readFileSync('.env', 'utf8')
    const m = txt.match(/^DATABASE_URL="?([^"\r\n]+)"?/m)
    if (m && m[1]) return m[1]
  } catch {
    /* no .env — normal on Vercel */
  }
  return envUrl
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: resolveUrl(),
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
