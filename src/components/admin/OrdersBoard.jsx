import { useEffect, useRef, useState } from 'react';
import { store } from '../../lib/store';
import { taka, lineLabel, timeAgo, clock, STATUS } from '../../lib/format';
import { chime, systemNotify } from '../../lib/alerts';

const COLUMNS = ['new', 'preparing', 'ready'];
const NEXT = { new: ['preparing', 'Start preparing'], preparing: ['ready', 'Mark ready'], ready: ['done', 'Complete'] };

export default function OrdersBoard({ alertsOn, onNewCount }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [popups, setPopups] = useState([]);
  const [, tick] = useState(0);
  const seen = useRef(null);

  useEffect(() => store.subscribeOrders((list) => {
    setError('');
    setOrders(list);
    if (seen.current === null) { seen.current = new Set(list.map((o) => o.id)); return; }
    const fresh = list.filter((o) => !seen.current.has(o.id));
    fresh.forEach((o) => seen.current.add(o.id));
    const brandNew = fresh.filter((o) => o.status === 'new');
    if (brandNew.length) {
      setPopups((p) => [...brandNew, ...p].slice(0, 4));
      if (alertsOn.current) chime();
      brandNew.forEach((o) => systemNotify(`New order #${o.code} · ${o.customerName}`,
        o.items.map((l) => `${l.qty} × ${lineLabel(l)}`).join(', ')));
    }
  }, (e) => { console.error(e); setError('Cannot load orders. Check your internet / Firebase setup.'); }), [alertsOn]);

  const newCount = orders?.filter((o) => o.status === 'new').length ?? 0;
  useEffect(() => { onNewCount(newCount); }, [newCount, onNewCount]);

  // Keep ringing every 20s while there are orders nobody has accepted yet.
  useEffect(() => {
    if (!newCount) return;
    const t = setInterval(() => alertsOn.current && chime(), 20000);
    return () => clearInterval(t);
  }, [newCount, alertsOn]);

  // Refresh "x min ago" labels.
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t); }, []);

  const setStatus = (id, status) => {
    setPopups((p) => p.filter((o) => o.id !== id));
    store.updateOrderStatus(id, status).catch(() => setError('Could not update the order. Try again.'));
  };

  if (!orders) return <p className="muted center pad">{error || 'Loading orders…'}</p>;

  const finished = orders.filter((o) => o.status === 'done');
  const cancelled = orders.filter((o) => o.status === 'cancelled');
  const revenue = finished.reduce((s, o) => s + (o.total || 0), 0);

  return (
    <div>
      {error && <p className="error">{error}</p>}

      <div className="popups">
        {popups.map((o) => (
          <div key={o.id} className="popup">
            <div className="popup-head">
              <b>🔔 New order #{o.code}</b>
              <button onClick={() => setPopups((p) => p.filter((x) => x.id !== o.id))} aria-label="Dismiss">×</button>
            </div>
            <div className="popup-name">{o.customerName}</div>
            <ul>{o.items.map((l, i) => <li key={i}><b>{l.qty} ×</b> {lineLabel(l)}</li>)}</ul>
            {o.note && <div className="note">“{o.note}”</div>}
            <button className="btn btn-primary btn-sm" onClick={() => setStatus(o.id, 'preparing')}>Accept & start preparing</button>
          </div>
        ))}
      </div>

      <div className="stats">
        <div><span>{orders.length - cancelled.length}</span>orders today</div>
        <div><span>{finished.length}</span>completed</div>
        <div><span>{taka(revenue)}</span>completed sales</div>
      </div>

      <div className="board">
        {COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col).sort((a, b) => a.createdAt - b.createdAt);
          return (
            <section key={col} className={`column col-${col}`}>
              <h3>{STATUS[col].label} <span className="badge">{list.length}</span></h3>
              {list.length === 0 && <p className="muted small">No orders</p>}
              {list.map((o) => <OrderCard key={o.id} o={o} onStatus={setStatus} />)}
            </section>
          );
        })}
      </div>

      {(finished.length > 0 || cancelled.length > 0) && (
        <details className="history">
          <summary>Completed & cancelled today ({finished.length + cancelled.length})</summary>
          {[...finished, ...cancelled].map((o) => (
            <div key={o.id} className="history-row">
              <span>#{o.code} · {clock(o.createdAt)}</span>
              <span>{o.customerName}</span>
              <span className="muted">{o.items.map((l) => `${l.qty}× ${l.name}`).join(', ')}</span>
              <span>{o.status === 'cancelled' ? 'Cancelled' : taka(o.total)}</span>
              {o.status === 'cancelled' && <button className="link" onClick={() => setStatus(o.id, 'new')}>Restore</button>}
            </div>
          ))}
        </details>
      )}
    </div>
  );
}

function OrderCard({ o, onStatus }) {
  const [next, label] = NEXT[o.status];
  return (
    <article className={`order-card status-${o.status}`}>
      <header>
        <span className="order-no">#{o.code}</span>
        <span className="muted small" title={clock(o.createdAt)}>{timeAgo(o.createdAt)}</span>
      </header>
      <div className="order-customer">{o.customerName}</div>
      <ul className="order-items">
        {o.items.map((l, i) => <li key={i}><b>{l.qty} ×</b> {lineLabel(l)}</li>)}
      </ul>
      {o.note && <div className="note">“{o.note}”</div>}
      <div className="order-foot">
        <span className="order-total">{taka(o.total)}</span>
        <div className="order-actions">
          {o.status !== 'ready' && <button className="btn btn-ghost btn-sm" onClick={() => confirm(`Cancel order #${o.code}?`) && onStatus(o.id, 'cancelled')}>Cancel</button>}
          <button className="btn btn-primary btn-sm" onClick={() => onStatus(o.id, next)}>{label}</button>
        </div>
      </div>
    </article>
  );
}
