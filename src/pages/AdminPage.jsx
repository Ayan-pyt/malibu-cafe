import { useCallback, useEffect, useRef, useState } from 'react';
import { store } from '../lib/store';
import { unlockAudio, audioReady, chime, enableSystemNotifications, keepScreenOn } from '../lib/alerts';
import Login from '../components/admin/Login';
import OrdersBoard from '../components/admin/OrdersBoard';
import MenuEditor from '../components/admin/MenuEditor';
import QrPanel from '../components/admin/QrPanel';
import SalesReport from '../components/admin/SalesReport';

const TABS = [['orders', 'Orders'], ['sales', 'Sales'], ['menu', 'Menu'], ['qr', 'QR code']];

export default function AdminPage() {
  const [user, setUser] = useState(undefined);
  const [tab, setTab] = useState('orders');
  const [alertsReady, setAlertsReady] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const alertsOn = useRef(true);

  useEffect(() => store.onAuth(setUser), []);
  useEffect(() => { document.title = newCount ? `(${newCount}) New order · Malibu Admin` : 'Malibu Admin'; }, [newCount]);

  // Browsers only allow sound after a tap, so unlock audio on the first interaction.
  useEffect(() => {
    const unlock = () => { unlockAudio(); setTimeout(() => setAlertsReady(audioReady()), 100); keepScreenOn(); };
    document.addEventListener('pointerdown', unlock);
    const onVis = () => document.visibilityState === 'visible' && keepScreenOn();
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('pointerdown', unlock); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  const enableAlerts = async () => {
    unlockAudio();
    await enableSystemNotifications();
    keepScreenOn();
    setTimeout(() => { setAlertsReady(audioReady()); chime(); }, 150);
  };
  const onNewCount = useCallback((n) => setNewCount(n), []);

  if (user === undefined) return <p className="muted center pad">Loading…</p>;
  if (!user) return <Login />;

  return (
    <div className="admin">
      <header className="admin-top no-print">
        <img src="/logo.jpeg" alt="" className="admin-logo" />
        <nav className="admin-tabs">
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              {label}{id === 'orders' && newCount > 0 && <span className="badge hot">{newCount}</span>}
            </button>
          ))}
        </nav>
        <button className="btn btn-ghost btn-sm" onClick={() => store.logout()}>Log out</button>
      </header>

      {!alertsReady && (
        <button className="alert-banner no-print" onClick={enableAlerts}>🔔 Tap here to turn on order sounds & notifications</button>
      )}

      <main className="admin-main">
        <div hidden={tab !== 'orders'}><OrdersBoard alertsOn={alertsOn} onNewCount={onNewCount} /></div>
        {tab === 'sales' && <SalesReport />}
        {tab === 'menu' && <MenuEditor />}
        {tab === 'qr' && <QrPanel />}
      </main>
    </div>
  );
}
