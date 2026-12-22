import { useEffect, useState } from 'react';
import Sheet from './Sheet';
import { store } from '../lib/store';
import { taka, lineLabel, STATUS, clock } from '../lib/format';

const STEPS = ['new', 'preparing', 'ready'];

export default function OrderStatus({ orderId, onClose }) {
  const [order, setOrder] = useState(undefined);
  useEffect(() => store.subscribeOrder(orderId, setOrder, () => setOrder(null)), [orderId]);

  return (
    <Sheet onClose={onClose}>
      {order === undefined && <p className="muted center">Loading…</p>}
      {order === null && <p className="muted center">Order not found.</p>}
      {order && (
        <>
          <div className="status-hero">
            <div className="muted small">Order number</div>
            <div className="order-code">#{order.code}</div>
            <div className="status-name">{order.customerName} · {clock(order.createdAt)}</div>
          </div>
          {order.status === 'cancelled' ? (
            <p className="status-banner cancelled">{STATUS.cancelled.customer}</p>
          ) : (
            <>
              <ol className="progress">
                {STEPS.map((s) => {
                  const reached = order.status === 'done' || STEPS.indexOf(order.status) >= STEPS.indexOf(s);
                  return <li key={s} className={reached ? 'on' : ''}>{STATUS[s].label}</li>;
                })}
              </ol>
              <p className={`status-banner ${order.status}`}>{STATUS[order.status]?.customer}</p>
            </>
          )}
          <ul className="cart-lines compact">
            {order.items.map((l, i) => (
              <li key={i}><span>{l.qty} × {lineLabel(l)}</span><span>{taka(l.price * l.qty)}</span></li>
            ))}
          </ul>
          {order.note && <p className="note">“{order.note}”</p>}
          <div className="totals"><div className="grand"><span>Total (incl. VAT)</span><span>{taka(order.total)}</span></div></div>
          <p className="muted small center">This page updates automatically.</p>
        </>
      )}
    </Sheet>
  );
}
