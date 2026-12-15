'use client'

import { useMemo } from 'react'
import { MODULES, fd, inr, todayStr, unit, type GroupRec, type ImportEntry } from '@/lib/erp-data'
import { Ic } from './ErpIcons'

interface DashboardProps {
  go: (id: string) => void
  groups: Record<string, GroupRec[]>
  imports: ImportEntry[]
}

// yyyy-mm-dd for today minus n days
const dayStr = (offset: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// sum a numeric column of a module's rows, optionally filtered by date
const sumCol = (rows: GroupRec[] | undefined, col: number, date?: string) =>
  (rows ?? [])
    .filter((r) => !date || r.date === date)
    .reduce((a, r) => a + r.items.reduce((s, it) => s + (Number(it[col]) || 0), 0), 0)

const latest = (rows: GroupRec[] | undefined) =>
  (rows ?? []).slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))[0]

export default function Dashboard({ go, groups, imports }: DashboardProps) {
  const t0 = useMemo(() => todayStr(), [])
  const t1 = useMemo(() => dayStr(-1), [])

  const salesToday = useMemo(() => sumCol(groups.sale, 3, t0), [groups, t0])
  const salesYday = useMemo(() => sumCol(groups.sale, 3, t1), [groups, t1])
  const prodToday = useMemo(() => sumCol(groups.prod, 2, t0), [groups, t0])
  const batchesToday = useMemo(
    () => (groups.prod ?? []).filter((r) => r.date === t0).reduce((a, r) => a + r.items.length, 0),
    [groups, t0]
  )
  const balLatest = useMemo(() => latest(groups.bal), [groups])
  const balKg = useMemo(() => sumCol(balLatest ? [balLatest] : [], 3), [balLatest])
  const pendingBills = useMemo(
    () => ({
      amt: (groups.bill ?? []).reduce(
        (a, r) => a + r.items.reduce((s, it) => s + (String(it[3]) === 'Pending' ? Number(it[2]) || 0 : 0), 0),
        0
      ),
      n: (groups.bill ?? []).reduce(
        (a, r) => a + r.items.filter((it) => String(it[3]) === 'Pending').length,
        0
      ),
    }),
    [groups]
  )

  const stats = useMemo(() => {
    const pct = salesYday > 0 ? Math.round(((salesToday - salesYday) / salesYday) * 100) : null
    return [
      {
        label: 'Today’s sales',
        value: inr(Math.round(salesToday)),
        trend:
          pct === null
            ? 'no sales yesterday'
            : `${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)}% vs yesterday`,
        down: pct !== null && pct < 0,
      },
      {
        label: 'Production today',
        value: `${prodToday.toLocaleString('en-IN')} kg`,
        trend: batchesToday ? `${batchesToday} item${batchesToday > 1 ? 's' : ''} prepared` : 'nothing prepared yet',
        down: !batchesToday,
      },
      {
        label: 'Closing stock',
        value: `${balKg.toLocaleString('en-IN')} kg`,
        trend: balLatest ? `balance of ${fd(balLatest.date)}` : 'no balance entry yet',
        down: !balLatest,
      },
      {
        label: 'Pending bills',
        value: inr(Math.round(pendingBills.amt)),
        trend: pendingBills.n ? `${pendingBills.n} invoice${pendingBills.n > 1 ? 's' : ''} open` : 'all bills cleared',
        down: pendingBills.n > 0,
      },
    ]
  }, [salesToday, salesYday, prodToday, batchesToday, balKg, balLatest, pendingBills])

  // last 7 days of real sales
  const week = useMemo(() => {
    const days: { label: string; v: number; today: boolean }[] = []
    for (let i = -6; i <= 0; i++) {
      const ds = dayStr(i)
      const [y, m, dnum] = ds.split('-').map(Number)
      const d = new Date(y, m - 1, dnum)
      days.push({
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        v: sumCol(groups.sale, 3, ds),
        today: i === 0,
      })
    }
    return days
  }, [groups])
  const mx = Math.max(1, ...week.map((d) => d.v))

  const activity = useMemo(() => {
    const acts: { title: string; meta: string; date: string }[] = []
    const imp = imports.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))[0]
    if (imp)
      acts.push({
        title: 'Material received',
        meta: `${imp.material}, ${imp.qty.toLocaleString('en-IN')} ${unit(imp.material)} · ${fd(imp.date)}`,
        date: imp.date,
      })
    const p = latest(groups.prod)
    if (p)
      acts.push({
        title: 'Production recorded',
        meta: `${p.items.length} item${p.items.length > 1 ? 's' : ''} prepared · ${fd(p.date)}`,
        date: p.date,
      })
    const s = latest(groups.sale)
    if (s)
      acts.push({
        title: 'Sale recorded',
        meta: `${inr(Math.round(s.items.reduce((a, it) => a + (Number(it[3]) || 0), 0)))} · ${fd(s.date)}`,
        date: s.date,
      })
    const b = latest(groups.bal)
    if (b)
      acts.push({
        title: 'Closing stock saved',
        meta: `${b.items.length} item${b.items.length > 1 ? 's' : ''} balanced · ${fd(b.date)}`,
        date: b.date,
      })
    const r = latest(groups.ret)
    if (r)
      acts.push({
        title: 'Return recorded',
        meta: `${String(r.items[0]?.[0] ?? '')} · ${fd(r.date)}`,
        date: r.date,
      })
    const bl = latest(groups.bill)
    if (bl)
      acts.push({
        title: `Bill ${String(bl.items[0]?.[0] ?? '')}`,
        meta: `${String(bl.items[0]?.[1] ?? '')} · ${String(bl.items[0]?.[3] ?? '')} · ${fd(bl.date)}`,
        date: bl.date,
      })
    return acts
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      .slice(0, 4)
  }, [groups, imports])

  return (
    <>
      <div className="ph">
        <div>
          <div className="crumb">Overview</div>
          <h2>Dashboard</h2>
          <div className="sub">Welcome back, Ram. Here is how the shop is doing today.</div>
        </div>
      </div>

      <div className="stats">
        {stats.map((s) => (
          <div className="stat" key={s.label}>
            <p>{s.label}</p>
            <strong>{s.value}</strong>
            <span className={'tr' + (s.down ? ' dn' : '')}>{s.trend}</span>
          </div>
        ))}
      </div>

      <div className="two">
        <div className="panel">
          <h3>Sales this week</h3>
          <div className="chart">
            {week.map((d, i) => (
              <div className={d.today ? 't' : ''} key={i}>
                <span>{inr(d.v)}</span>
                <i style={{ height: Math.round((d.v / mx) * 100) + '%' }} />
                {d.label}
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <h3>Recent activity</h3>
          <ul className="act">
            {activity.length ? (
              activity.map((a) => (
                <li key={a.title + a.meta}>
                  <div>
                    {a.title}
                    <em>{a.meta}</em>
                  </div>
                </li>
              ))
            ) : (
              <li>
                <div>
                  No activity yet
                  <em>Entries will appear here as you add them</em>
                </div>
              </li>
            )}
          </ul>
        </div>
      </div>

      <h3>Modules</h3>
      <div className="grid">
        {MODULES.map((m) => (
          <button className="card" key={m.id} onClick={() => go(m.id)}>
            <div className="ci">
              <Ic name={m.id} />
            </div>
            <div>
              <b>{m.n}</b>
              <span>{m.d}</span>
            </div>
          </button>
        ))}
      </div>
    </>
  )
}
