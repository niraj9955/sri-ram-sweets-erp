'use client'

import { useMemo, useRef, useState } from 'react'
import { PRODUCT_CATS, inr, type ProductRec } from '@/lib/erp-data'
import { Ic } from './ErpIcons'

interface ProductPageProps {
  products: ProductRec[]
  productsLoaded: boolean
  onAdd: (p: Omit<ProductRec, 'id'>) => Promise<boolean>
  onUpdate: (id: string, p: Omit<ProductRec, 'id'>) => Promise<boolean>
  onDelete: (id: string) => void
  toast: (msg: string) => void
}

const blankForm = () => ({
  name: '',
  category: PRODUCT_CATS[0],
  price: '',
  status: 'Active',
})

export default function ProductPage({
  products,
  productsLoaded,
  onAdd,
  onUpdate,
  onDelete,
  toast,
}: ProductPageProps) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [f, setF] = useState(blankForm)
  const [saving, setSaving] = useState(false)
  const [armed, setArmed] = useState<string | null>(null)
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const formRef = useRef<HTMLDivElement>(null)

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return products
      .filter((p) => (cat ? p.category === cat : true))
      .filter((p) => !needle || p.name.toLowerCase().includes(needle))
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [products, q, cat])

  const countByCat = useMemo(() => {
    const m: Record<string, number> = {}
    for (const p of products) m[p.category] = (m[p.category] || 0) + 1
    return m
  }, [products])

  const openNew = () => {
    setEditId(null)
    setF(blankForm())
    setFormOpen(true)
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ block: 'nearest' }))
  }

  const openEdit = (p: ProductRec) => {
    setEditId(p.id)
    setF({ name: p.name, category: p.category, price: String(p.price), status: p.status })
    setFormOpen(true)
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ block: 'nearest' }))
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditId(null)
  }

  const save = async () => {
    if (!f.name.trim()) {
      toast('Please enter a product name')
      return
    }
    setSaving(true)
    const payload = {
      name: f.name.trim(),
      category: f.category,
      price: parseFloat(f.price) || 0,
      status: f.status,
    }
    const ok = editId ? await onUpdate(editId, payload) : await onAdd(payload)
    setSaving(false)
    if (ok) closeForm()
  }

  const del = (id: string) => {
    if (armed !== id) {
      setArmed(id)
      toast('Click delete again to confirm')
      if (armTimer.current) clearTimeout(armTimer.current)
      armTimer.current = setTimeout(() => setArmed(null), 3000)
      return
    }
    if (armTimer.current) clearTimeout(armTimer.current)
    setArmed(null)
    onDelete(id)
  }

  return (
    <>
      <div className="ph">
        <div>
          <div className="crumb">Dashboard / Product</div>
          <h2>Product</h2>
          <div className="sub">
            Sweets and snacks catalogue — these names appear in every daily entry form
          </div>
        </div>
        <button
          className="btn"
          onClick={() => {
            if (formOpen) closeForm()
            requestAnimationFrame(openNew)
          }}
        >
          <Ic name="plus" />
          New product
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <p>Total products</p>
          <strong>{products.length}</strong>
        </div>
        {PRODUCT_CATS.map((c) => (
          <div className="stat" key={c}>
            <p>{c}</p>
            <strong>{countByCat[c] ?? 0}</strong>
            <span className="tr">in catalogue</span>
          </div>
        ))}
      </div>

      <div className="bar">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search products"
          aria-label="Search products"
        />
        <label className="fl">
          <span className="lbl">Category</span>
          <select value={cat} aria-label="Filter by category" onChange={(e) => setCat(e.target.value)}>
            <option value="">All</option>
            {PRODUCT_CATS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      {formOpen && (
        <div className="panel fp" ref={formRef}>
          <h3>{editId ? 'Edit' : 'New'} product</h3>
          <div className="fm">
            <label className="fl">
              <span className="lbl">Product name</span>
              <input
                autoFocus
                type="text"
                placeholder="e.g. Kaju Katli"
                aria-label="Product name"
                value={f.name}
                onChange={(e) => setF((v) => ({ ...v, name: e.target.value }))}
              />
            </label>
            <label className="fl">
              <span className="lbl">Category</span>
              <select
                aria-label="Category"
                value={f.category}
                onChange={(e) => setF((v) => ({ ...v, category: e.target.value }))}
              >
                {PRODUCT_CATS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="fl">
              <span className="lbl">Price (₹/kg)</span>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="Price"
                aria-label="Price"
                value={f.price}
                onChange={(e) => setF((v) => ({ ...v, price: e.target.value }))}
              />
            </label>
            <label className="fl">
              <span className="lbl">Status</span>
              <select
                aria-label="Status"
                value={f.status}
                onChange={(e) => setF((v) => ({ ...v, status: e.target.value }))}
              >
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </label>
          </div>
          <div className="fa">
            <span className="sp" />
            <button className="btn" onClick={save} disabled={saving}>
              {saving ? 'Saving…' : editId ? 'Update product' : 'Save product'}
            </button>
            <button className="btn g" onClick={closeForm}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="panel tw">
        {!productsLoaded ? (
          <div className="empty">Loading products…</div>
        ) : visible.length === 0 ? (
          <div className="empty">No products found. Use “New product” to add one.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Product</th>
                <th>Category</th>
                <th>Price (₹/kg)</th>
                <th>Status</th>
                <th className="ac"></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p, i) => (
                <tr key={p.id}>
                  <td>{i + 1}</td>
                  <td>
                    <b>{p.name}</b>
                  </td>
                  <td>{p.category}</td>
                  <td>{inr(p.price)}</td>
                  <td>
                    <span className={'pill' + (p.status === 'Active' ? '' : ' w')}>
                      {p.status}
                    </span>
                  </td>
                  <td className="ac">
                    <button
                      className="x"
                      onClick={() => openEdit(p)}
                      aria-label="Edit product"
                      title="Edit"
                    >
                      <Ic name="edit" />
                    </button>
                    <button
                      className={'x' + (armed === p.id ? ' arm' : '')}
                      onClick={() => del(p.id)}
                      aria-label="Delete product"
                      title="Delete"
                    >
                      <Ic name="del" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
