// Data layer. Uses Firebase when configured, otherwise a localStorage "demo mode"
// that syncs between tabs of the same browser (handy for testing).
import {
  collection, doc, onSnapshot, query, where, orderBy, addDoc, setDoc,
  deleteDoc, updateDoc, serverTimestamp, Timestamp, writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { db, auth, firebaseEnabled } from './firebase';
import { DEFAULT_MENU, sortMenu } from './menu';

export const DEMO = !firebaseEnabled;
export const DEMO_PASSWORD = 'malibu123';

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const shortCode = () => String(Math.floor(100 + Math.random() * 900));

/* ---------------- Firebase ---------------- */
const fb = {
  subscribeMenu(cb, onErr) {
    return onSnapshot(collection(db, 'menu'),
      (s) => cb(sortMenu(s.docs.map((d) => ({ ...d.data(), id: d.id })))), onErr);
  },
  saveMenuItem({ id, ...rest }) { return setDoc(doc(db, 'menu', id), rest); },
  deleteMenuItem(id) { return deleteDoc(doc(db, 'menu', id)); },
  async seedMenu() {
    const b = writeBatch(db);
    DEFAULT_MENU.forEach(({ id, ...rest }) => b.set(doc(db, 'menu', id), rest));
    await b.commit();
  },
  async placeOrder(order) {
    const ref = await addDoc(collection(db, 'orders'), {
      ...order, code: shortCode(), status: 'new', createdAt: serverTimestamp(),
    });
    return ref.id;
  },
  subscribeOrder(id, cb, onErr) {
    return onSnapshot(doc(db, 'orders', id), (d) => cb(d.exists() ? fromSnap(d) : null), onErr);
  },
  subscribeOrders(cb, onErr) {
    const q = query(collection(db, 'orders'),
      where('createdAt', '>=', Timestamp.fromDate(startOfToday())), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (s) => cb(s.docs.map(fromSnap)), onErr);
  },
  // All orders between two dates (for the sales report).
  subscribeOrdersBetween(from, to, cb, onErr) {
    const q = query(collection(db, 'orders'),
      where('createdAt', '>=', Timestamp.fromDate(from)), where('createdAt', '<', Timestamp.fromDate(to)),
      orderBy('createdAt', 'desc'));
    return onSnapshot(q, (s) => cb(s.docs.map(fromSnap)), onErr);
  },
  updateOrderStatus(id, status) { return updateDoc(doc(db, 'orders', id), { status }); },
  onAuth(cb) { return onAuthStateChanged(auth, cb); },
  login(email, password) { return signInWithEmailAndPassword(auth, email, password); },
  logout() { return signOut(auth); },
};

function fromSnap(d) {
  const x = d.data({ serverTimestamps: 'estimate' });
  return { ...x, id: d.id, createdAt: x.createdAt?.toDate ? x.createdAt.toDate() : new Date() };
}

/* ---------------- Demo (localStorage) ---------------- */
const K = { menu: 'malibu.demo.menu', orders: 'malibu.demo.orders', auth: 'malibu.demo.auth' };
const listeners = new Set();
const read = (k, fallback) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
};
const write = (k, v) => { localStorage.setItem(k, JSON.stringify(v)); emit(); };
const emit = () => listeners.forEach((f) => f());
if (typeof window !== 'undefined') window.addEventListener('storage', emit);
const watch = (fn) => { listeners.add(fn); fn(); return () => listeners.delete(fn); };
const demoOrders = () => read(K.orders, []).map((o) => ({ ...o, createdAt: new Date(o.createdAt) }));

const demo = {
  subscribeMenu: (cb) => watch(() => cb(sortMenu(read(K.menu, DEFAULT_MENU)))),
  async saveMenuItem(item) {
    const menu = read(K.menu, DEFAULT_MENU).filter((m) => m.id !== item.id);
    write(K.menu, [...menu, item]);
  },
  async deleteMenuItem(id) { write(K.menu, read(K.menu, DEFAULT_MENU).filter((m) => m.id !== id)); },
  async seedMenu() { write(K.menu, DEFAULT_MENU); },
  async placeOrder(order) {
    const id = Math.random().toString(36).slice(2, 12);
    const all = read(K.orders, []);
    write(K.orders, [{ ...order, id, code: shortCode(), status: 'new', createdAt: new Date().toISOString() }, ...all]);
    return id;
  },
  subscribeOrder: (id, cb) => watch(() => cb(demoOrders().find((o) => o.id === id) ?? null)),
  subscribeOrders: (cb) => watch(() => cb(demoOrders().filter((o) => o.createdAt >= startOfToday()))),
  subscribeOrdersBetween: (from, to, cb) =>
    watch(() => cb(demoOrders().filter((o) => o.createdAt >= from && o.createdAt < to))),
  async updateOrderStatus(id, status) {
    write(K.orders, read(K.orders, []).map((o) => (o.id === id ? { ...o, status } : o)));
  },
  onAuth(cb) { return watch(() => cb(read(K.auth, false) ? { email: 'demo@malibu' } : null)); },
  async login(_email, password) {
    if (password !== DEMO_PASSWORD) throw new Error('Wrong password');
    write(K.auth, true);
  },
  async logout() { write(K.auth, false); },
};

export const store = DEMO ? demo : fb;
