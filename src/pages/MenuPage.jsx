import { useEffect, useMemo, useRef, useState } from 'react';
import { store } from '../lib/store';
import { CATEGORIES, DEFAULT_MENU, minPrice } from '../lib/menu';
import { taka, STATUS } from '../lib/format';
import { totals } from '../lib/menu';
import ItemSheet from '../components/ItemSheet';
import CartSheet from '../components/CartSheet';
import OrderStatus from '../components/OrderStatus';
import Hero from '../components/Hero';
import { Beans } from '../components/Logo3D';

const CART_KEY = 'malibu.cart';
const MY_ORDERS_KEY = 'malibu.myOrders';
const DAY = 24 * 60 * 60 * 1000;

const loadMyOrders = () => {
  try {
    return JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || '[]').filter((o) => Date.now() - o.at < DAY);
  } catch { return []; }
};

export default function MenuPage() {
  const [menu, setMenu] = useState(null);
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } });
  const [selected, setSelected] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [statusId, setStatusId] = useState(null);
  const [myOrders, setMyOrders] = useState(loadMyOrders);
  const [toast, setToast] = useState('');
  const navRef = useRef(null);

  useEffect(() => store.subscribeMenu(setMenu, () => setMenu([])), []);
  useEffect(() => { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }, [cart]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 1800); return () => clearTimeout(t); }, [toast]);

  // If the online menu hasn't been set up yet, show the printed menu.
  const items = menu && menu.length ? menu : menu ? DEFAULT_MENU : null;
  const sections = useMemo(() => CATEGORIES
    .map((c) => ({ ...c, items: (items || []).filter((i) => i.category === c.id) }))
    .filter((c) => c.items.length), [items]);

  // Menu cards slide in as they scroll into view.
  useEffect(() => {
    const cards = document.querySelectorAll('.item-card:not([data-in])');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cards.forEach((c) => { c.dataset.in = ''; });
      return undefined;
    }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.dataset.in = ''; io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    cards.forEach((c, i) => { c.style.setProperty('--stagger', `${(i % 4) * 60}ms`); io.observe(c); });
    return () => io.disconnect();
  }, [sections]);

  const addLine = (line) => {
    setCart((c) => {
      const found = c.find((l) => l.key === line.key);
      return found ? c.map((l) => (l.key === line.key ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l)) : [...c, line];
    });
    setToast(`Added ${line.qty} × ${line.name}`);
  };
  const setQty = (key, qty) => setCart((c) => (qty <= 0 ? c.filter((l) => l.key !== key) : c.map((l) => (l.key === key ? { ...l, qty } : l))));

  const onPlaced = (id) => {
    const next = [{ id, at: Date.now() }, ...myOrders].slice(0, 5);
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(next));
    setMyOrders(next);
    setCart([]);
    setCartOpen(false);
    setStatusId(id);
  };

  const count = cart.reduce((s, l) => s + l.qty, 0);
  const t = totals(cart);

  return (
    <div className="menu-page">
      <Beans className="beans-page" mix />
      <Hero onStart={() => navRef.current?.scrollIntoView({ behavior: 'smooth' })} />

      {myOrders.length > 0 && (
        <div className="my-orders">
          {myOrders.slice(0, 2).map((o) => <MyOrderChip key={o.id} id={o.id} onOpen={() => setStatusId(o.id)} />)}
        </div>
      )}

      <nav className="cat-nav" ref={navRef}>
        {sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.name}</a>)}
      </nav>

      {!items && <p className="muted center pad">Loading menu…</p>}

      {sections.map((s) => (
        <section key={s.id} id={s.id} className="menu-section">
          <h2 className="display section-title">{s.name}</h2>
          {s.id === 'play' && <p className="section-note">Add an activity to your order and enjoy playing at Clubhouse DHK. Ask our staff about availability.</p>}
          <div className="item-list">
            {s.items.map((it) => (
              <button key={it.id} className={`item-card ${it.available ? '' : 'soldout'}`} disabled={!it.available} onClick={() => setSelected(it)}>
                <div className="item-main">
                  <div className="item-name">{it.name}</div>
                  <div className="item-sub">
                    {it.unit && <span>{it.unit}</span>}
                    {it.flavors?.length > 0 && <span>{it.flavors.join(' / ')}</span>}
                    {it.variants.length > 1 && <span>{it.variants.map((v) => v.label).join(' / ')}</span>}
                    {it.description && <span>{it.description}</span>}
                  </div>
                </div>
                <div className="item-price">
                  {it.available ? (
                    <>
                      {it.variants.map((v, i) => <span key={i}>{taka(v.price)}</span>)}
                      <span className="add-btn" aria-hidden>+</span>
                    </>
                  ) : <span className="soldout-tag">Sold out</span>}
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}

      <footer className="site-footer">
        <p><b>5% VAT</b> is applicable on all orders.</p>
        <p>53/1 Clubhouse DHK, Level 5, Dhanmondi 4/A, Dhaka</p>
        <p><a href="tel:01851155131">01851155131</a></p>
      </footer>

      {count > 0 && (
        <button className="cart-bar" onClick={() => setCartOpen(true)}>
          <span className="cart-count" key={count}>{count}</span>
          <span>View order</span>
          <span>{taka(t.total)}</span>
        </button>
      )}

      {toast && <div className="toast">{toast}</div>}
      {selected && <ItemSheet item={selected} onClose={() => setSelected(null)} onAdd={addLine} />}
      {cartOpen && <CartSheet cart={cart} setQty={setQty} onClose={() => setCartOpen(false)} onPlaced={onPlaced} />}
      {statusId && <OrderStatus orderId={statusId} onClose={() => setStatusId(null)} />}
    </div>
  );
}

function MyOrderChip({ id, onOpen }) {
  const [order, setOrder] = useState(null);
  useEffect(() => store.subscribeOrder(id, setOrder, () => {}), [id]);
  if (!order || order.status === 'done') return null;
  return (
    <button className={`my-order-chip ${order.status}`} onClick={onOpen}>
      <span>Your order <b>#{order.code}</b></span>
      <span>{STATUS[order.status]?.label}</span>
    </button>
  );
}
