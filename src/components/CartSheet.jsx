import { useState } from 'react';
import Sheet from './Sheet';
import Stepper from './Stepper';
import { taka, lineLabel } from '../lib/format';
import { totals } from '../lib/menu';
import { store } from '../lib/store';

export default function CartSheet({ cart, setQty, onClose, onPlaced }) {
  const [name, setName] = useState(() => localStorage.getItem('malibu.name') || '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = totals(cart);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setError('Please enter your name.'); return; }
    setBusy(true); setError('');
    try {
      const items = cart.map(({ name, variant, flavor, price, qty }) => ({ name, variant, flavor, price, qty }));
      const id = await store.placeOrder({ customerName: name.trim(), note: note.trim(), items, ...t });
      localStorage.setItem('malibu.name', name.trim());
      onPlaced(id);
    } catch (err) {
      console.error(err);
      setError('Could not place the order. Please check your internet and try again, or order at the counter.');
      setBusy(false);
    }
  };

  return (
    <Sheet onClose={onClose}>
      <h2 className="sheet-title">Your order</h2>
      <ul className="cart-lines">
        {cart.map((l) => (
          <li key={l.key}>
            <div>
              <div className="line-name">{lineLabel(l)}</div>
              <div className="muted small">{taka(l.price)} each</div>
            </div>
            <div className="line-right">
              <Stepper value={l.qty} min={0} onChange={(q) => setQty(l.key, q)} />
              <div className="line-total">{taka(l.price * l.qty)}</div>
            </div>
          </li>
        ))}
      </ul>

      <div className="totals">
        <div><span>Subtotal</span><span>{taka(t.subtotal)}</span></div>
        <div><span>VAT (5%)</span><span>{taka(t.vat)}</span></div>
        <div className="grand"><span>Total</span><span>{taka(t.total)}</span></div>
      </div>

      <form onSubmit={submit}>
        <label className="field">
          <span className="field-label">Your name *</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="e.g. Rafi" autoComplete="given-name" />
        </label>
        <label className="field">
          <span className="field-label">Note for the barista (optional)</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} placeholder="Less sugar, extra shot, oat milk…" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy || cart.length === 0}>
          {busy ? 'Placing order…' : `Place order · ${taka(t.total)}`}
        </button>
        <p className="muted small center">Pay at the counter when you collect.</p>
      </form>
    </Sheet>
  );
}
