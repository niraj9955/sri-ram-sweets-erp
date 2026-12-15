import { NextResponse } from 'next/server'
import { db, ensureDb } from '@/lib/db'
import { PRODUCT_SEED } from '@/lib/erp-data'

export const dynamic = 'force-dynamic'

// seed the full catalogue when the table is empty
async function seedIfEmpty() {
  await ensureDb()
  const count = await db.product.count()
  if (count > 0) return
  await db.product.createMany({ data: PRODUCT_SEED })
}

export async function GET() {
  try {
    await seedIfEmpty()
    const rows = await db.product.findMany({ orderBy: { name: 'asc' } })
    return NextResponse.json(rows)
  } catch (e) {
    console.error('GET /api/products failed', e)
    return NextResponse.json({ error: 'Failed to load products' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    await ensureDb()
    const b = await req.json()
    const name = String(b.name ?? '').trim()
    if (!name) {
      return NextResponse.json({ error: 'Product name is required' }, { status: 400 })
    }
    const row = await db.product.create({
      data: {
        name,
        category: String(b.category ?? 'Sweets'),
        price: Number(b.price) || 0,
        status: String(b.status ?? 'Active'),
      },
    })
    return NextResponse.json(row, { status: 201 })
  } catch (e: unknown) {
    if (
      typeof e === 'object' &&
      e !== null &&
      'code' in e &&
      (e as { code?: string }).code === 'P2002'
    ) {
      return NextResponse.json({ error: 'This product already exists' }, { status: 409 })
    }
    console.error('POST /api/products failed', e)
    return NextResponse.json({ error: 'Failed to save product' }, { status: 500 })
  }
}
