import { NextResponse } from 'next/server'
import { db, ensureDb } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await ensureDb()
    const { id } = await params
    const b = await req.json()
    const name = String(b.name ?? '').trim()
    if (!name) {
      return NextResponse.json({ error: 'Product name is required' }, { status: 400 })
    }
    const row = await db.product.update({
      where: { id },
      data: {
        name,
        category: String(b.category ?? 'Sweets'),
        price: Number(b.price) || 0,
        status: String(b.status ?? 'Active'),
      },
    })
    return NextResponse.json(row)
  } catch (e: unknown) {
    if (
      typeof e === 'object' &&
      e !== null &&
      'code' in e &&
      (e as { code?: string }).code === 'P2002'
    ) {
      return NextResponse.json({ error: 'This product already exists' }, { status: 409 })
    }
    console.error('PUT /api/products/[id] failed', e)
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 })
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await ensureDb()
    const { id } = await params
    await db.product.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE /api/products/[id] failed', e)
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 })
  }
}
