import { useEffect, useMemo, useState } from 'react';
import { store } from '../../lib/store';
import { CATEGORIES, DEFAULT_MENU } from '../../lib/menu';
import { taka, clock, lineLabel } from '../../lib/format';

/* Daily sales tracking. "Sales" = completed orders; cancelled ones are excluded. */

const DAY = 24 * 60 * 60 * 1000;
const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const toInput = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromInput = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dayLabel = (d) => d.toLocaleDateString([], { day: 'numeric', month: 'short' });
const longDay = (d) => d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const PRESETS = {
  today: () => { const s = dayStart(new Date()); return [s, addDays(s, 1)]; },
  yesterday: () => { const s = addDays(dayStart(new Date()), -1); return [s, addDays(s, 1)]; },
  week: () => { const e = addDays(dayStart(new Date()), 1); return [addDays(e, -7), e]; },
  month: () => { const n = new Date(); return [new Date(n.getFullYear(), n.getMonth(), 1), addDays(dayStart(n), 1)]; },
};
const PRESET_LABELS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'Last 7 days'], ['month', 'This month'], ['custom', 'Pick dates']];

export default function SalesReport() {
  const [preset, setPreset] = useState('today');
  const [custom, setCustom] = useState(() => { const t = dayStart(new Date()); return { from: toInput(t), to: toInput(t) }; });
  const [orders, setOrders] = useState(null);
  const [menu, setMenu] = useState(DEFAULT_MENU);
  const [error, setError] = useState('');

  const [from, to] = useMemo(() => {
    if (preset !== 'custom') return PRESETS[preset]();
    let a = fromInput(custom.from), b = fromInput(custom.to);
    if (b < a) [a, b] = [b, a];
    return [a, addDays(b, 1)];
  }, [preset, custom]);

  useEffect(() => store.subscribeMenu((m) => m.length && setMenu(m), () => {}), []);
  useEffect(() => {
    setOrders(null);
    setError('');
    return store.subscribeOrdersBetween(from, to, setOrders, (e) => {
      console.error(e);
      setError('Could not load sales. Check your internet / Firebase setup.');
    });
  }, [from, to]);

  const days = Math.round((to - from) / DAY);
  const report = useMemo(() => (orders ? buildReport(orders, menu, from, days) : null), [orders, menu, from, days]);

  return (
    <div className="sales">
      <div className="sales-filters no-print">
        <div className="chips">
          {PRESET_LABELS.map(([id, label]) => (
            <button key={id} className={`chip ${preset === id ? 'on' : ''}`} onClick={() => setPreset(id)}>{label}</button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="sales-dates">
            <label>From <input type="date" value={custom.from} max={toInput(new Date())} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, from: e.target.value }))} /></label>
            <label>To <input type="date" value={custom.to} max={toInput(new Date())} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, to: e.target.value }))} /></label>
          </div>
        )}
      </div>

      <div className="sales-head">
        <h2>{days === 1 ? longDay(from) : `${longDay(from)} – ${longDay(addDays(to, -1))}`}</h2>
        {report && report.completed.length > 0 && (
          <div className="no-print row gap">
            <button className="btn btn-ghost btn-sm" onClick={() => downloadCsv(report.completed, from, to)}>Download CSV</button>
            <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print</button>
          </div>
        )}
      </div>

      {error && <p className="error">{error}</p>}
      {!report && !error && <p className="muted center pad">Loading sales…</p>}

      {report && (
        <>
          <div className="sales-hero">
            <div className="sales-hero-main">
              <span className="sales-hero-label">Total sales</span>
              <span className="sales-hero-value">{taka(report.total)}</span>
              <span className="muted small">{taka(report.subtotal)} + {taka(report.vat)} VAT · completed orders only</span>
            </div>
            <div className="sales-tiles">
              <Tile value={report.completed.length} label="Orders completed" />
              <Tile value={taka(report.avg)} label="Average order" />
              <Tile value={report.itemsSold} label="Items sold" />
              <Tile value={report.cancelled} label="Cancelled" />
              {report.open > 0 && <Tile value={report.open} label="Still in progress" />}
            </div>
          </div>

          {report.completed.length === 0 ? (
            <div className="empty-card">No completed orders in this period yet.</div>
          ) : (
            <>
              {days > 1 && (
                <section className="sales-card">
                  <h3>Sales by day</h3>
                  <BarChart data={report.byDay} />
                </section>
              )}
              <section className="sales-card">
                <h3>Busiest hours</h3>
                <BarChart data={report.byHour} />
              </section>

              <div className="sales-grid">
                <section className="sales-card">
                  <h3>Best sellers</h3>
                  <table className="sales-table">
                    <thead><tr><th>Item</th><th>Qty</th><th>Sales</th></tr></thead>
                    <tbody>
                      {report.items.map((r) => (
                        <tr key={r.name}><td>{r.name}</td><td>{r.qty}</td><td>{taka(r.amount)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </section>
                <section className="sales-card">
                  <h3>By category</h3>
                  <table className="sales-table">
                    <thead><tr><th>Category</th><th>Qty</th><th>Sales</th><th>Share</th></tr></thead>
                    <tbody>
                      {report.categories.map((r) => (
                        <tr key={r.name}>
                          <td>{r.name}</td><td>{r.qty}</td><td>{taka(r.amount)}</td>
                          <td><span className="share"><span style={{ width: `${r.share}%` }} /></span>{r.share}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="muted small">Before VAT.</p>
                </section>
              </div>

              <section className="sales-card">
                <details>
                  <summary><b>All completed orders ({report.completed.length})</b></summary>
                  {report.completed.map((o) => (
                    <div key={o.id} className="history-row">
                      <span>#{o.code} · {days > 1 ? `${dayLabel(o.createdAt)}, ` : ''}{clock(o.createdAt)}</span>
                      <span>{o.customerName}</span>
                      <span className="muted">{o.items.map((l) => `${l.qty}× ${lineLabel(l)}`).join(', ')}</span>
                      <span>{taka(o.total)}</span>
                    </div>
                  ))}
                </details>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

function Tile({ value, label }) {
  return <div className="sales-tile"><span>{value}</span>{label}</div>;
}

/* Single-series bar chart with hover tooltips. data: [{ label, value, tip }] */
function BarChart({ data }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const every = Math.ceil(data.length / 12); // thin out x labels on long ranges
  return (
    <div className="bars" onMouseLeave={() => setHover(null)}>
      {data.map((d, i) => (
        <div
          key={i}
          className={`bar-slot ${hover === i ? 'hover' : ''}`}
          onMouseEnter={() => setHover(i)}
          onClick={() => setHover(i)}
        >
          <div className="bar-track">
            {d.value > 0 && <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />}
          </div>
          <span className="bar-label">{i % every === 0 ? d.label : ''}</span>
          {hover === i && (
            <div className={`bar-tip ${i > data.length / 2 ? 'left' : ''}`}>
              <b>{d.tip}</b>
              <span>{taka(d.value)} · {d.count} order{d.count === 1 ? '' : 's'}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function buildReport(orders, menu, from, days) {
  const completed = orders.filter((o) => o.status === 'done').sort((a, b) => b.createdAt - a.createdAt);
  const cancelled = orders.filter((o) => o.status === 'cancelled').length;
  const open = orders.length - completed.length - cancelled;
  const sum = (k) => completed.reduce((s, o) => s + (Number(o[k]) || 0), 0);
  const total = sum('total'), subtotal = sum('subtotal'), vat = sum('vat');

  const catOf = Object.fromEntries(menu.map((m) => [m.id, m.category]));
  const items = {}, cats = {};
  let itemsSold = 0;
  completed.forEach((o) => o.items.forEach((l) => {
    const amount = (Number(l.price) || 0) * l.qty;
    itemsSold += l.qty;
    const it = (items[l.name] ||= { name: l.name, qty: 0, amount: 0 });
    it.qty += l.qty; it.amount += amount;
    const c = catOf[l.itemId] || 'other';
    const ct = (cats[c] ||= { qty: 0, amount: 0 });
    ct.qty += l.qty; ct.amount += amount;
  }));
  const catTotal = Object.values(cats).reduce((s, c) => s + c.amount, 0) || 1;
  const categories = [...CATEGORIES, { id: 'other', name: 'Other' }]
    .filter((c) => cats[c.id])
    .map((c) => ({ name: c.name, ...cats[c.id], share: Math.round((cats[c.id].amount / catTotal) * 100) }));

  // Sales by hour (only the hours the cafe actually had orders, padded to a sensible window).
  const hours = Array.from({ length: 24 }, (_, h) => ({ h, value: 0, count: 0 }));
  completed.forEach((o) => { const x = hours[o.createdAt.getHours()]; x.value += o.total || 0; x.count += 1; });
  const used = hours.filter((x) => x.count).map((x) => x.h);
  const first = Math.min(10, ...used), last = Math.max(22, ...used);
  const hourName = (h) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;
  const byHour = hours.slice(first, last + 1).map((x) => ({
    label: hourName(x.h), tip: `${hourName(x.h)} – ${hourName((x.h + 1) % 24)}`, value: x.value, count: x.count,
  }));

  const byDay = Array.from({ length: days }, (_, i) => {
    const d = addDays(from, i);
    return { label: dayLabel(d), tip: longDay(d), value: 0, count: 0, key: d.toDateString() };
  });
  const dayIdx = Object.fromEntries(byDay.map((d, i) => [d.key, i]));
  completed.forEach((o) => { const d = byDay[dayIdx[o.createdAt.toDateString()]]; if (d) { d.value += o.total || 0; d.count += 1; } });

  return {
    completed, cancelled, open, total, subtotal, vat, itemsSold,
    avg: completed.length ? Math.round(total / completed.length) : 0,
    items: Object.values(items).sort((a, b) => b.qty - a.qty || b.amount - a.amount),
    categories, byHour, byDay,
  };
}

function downloadCsv(orders, from, to) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Date', 'Time', 'Order', 'Customer', 'Items', 'Subtotal', 'VAT', 'Total']];
  [...orders].reverse().forEach((o) => rows.push([
    toInput(o.createdAt), clock(o.createdAt), o.code, o.customerName,
    o.items.map((l) => `${l.qty}x ${lineLabel(l)}`).join('; '), o.subtotal, o.vat, o.total,
  ]));
  const blob = new Blob(['\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const end = addDays(to, -1);
  a.download = `malibu-sales-${toInput(from)}${end > from ? `_to_${toInput(end)}` : ''}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
