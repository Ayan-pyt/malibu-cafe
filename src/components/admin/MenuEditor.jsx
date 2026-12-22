import { useEffect, useState } from 'react';
import { store } from '../../lib/store';
import { CATEGORIES } from '../../lib/menu';
import { taka } from '../../lib/format';
import Sheet from '../Sheet';

const blank = { name: '', category: 'coffee', description: '', variants: [{ label: '', price: '' }], flavors: [], unit: '', available: true, sort: 100 };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'item';

export default function MenuEditor() {
  const [menu, setMenu] = useState(null);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => store.subscribeMenu(setMenu, () => setMsg('Could not load the menu.')), []);

  const run = async (fn, ok) => { try { await fn(); if (ok) setMsg(ok); } catch (e) { console.error(e); setMsg('Save failed. Are you signed in as the admin?'); } };
  const toggle = (it) => run(() => store.saveMenuItem({ ...it, available: !it.available }));
  const remove = (it) => confirm(`Delete "${it.name}" from the menu?`) && run(() => store.deleteMenuItem(it.id), `Deleted ${it.name}`);

  if (!menu) return <p className="muted center pad">Loading menu…</p>;

  return (
    <div className="menu-editor">
      <div className="row-between wrap gap">
        <p className="muted">Changes appear instantly on the customer menu. Tap <b>Sold out</b> to hide an item for today.</p>
        <button className="btn btn-primary" onClick={() => setEditing({ ...blank })}>+ Add item</button>
      </div>
      {msg && <p className="info" onClick={() => setMsg('')}>{msg}</p>}

      {menu.length === 0 && (
        <div className="empty-card">
          <p>Your online menu is empty. Customers currently see the printed Malibu menu.</p>
          <button className="btn btn-primary" onClick={() => run(() => store.seedMenu(), 'Malibu menu loaded.')}>Load the Malibu menu</button>
        </div>
      )}

      {CATEGORIES.map((c) => {
        const list = menu.filter((m) => m.category === c.id);
        if (!list.length) return null;
        return (
          <section key={c.id} className="editor-section">
            <h3>{c.name}</h3>
            {list.map((it) => (
              <div key={it.id} className={`editor-row ${it.available ? '' : 'off'}`}>
                <div className="editor-name">
                  <b>{it.name}</b>
                  <span className="muted small">
                    {it.variants.map((v) => `${v.label ? v.label + ' ' : ''}${taka(v.price)}`).join(' · ')}
                    {it.unit && ` · ${it.unit}`}{it.flavors?.length ? ` · ${it.flavors.join('/')}` : ''}
                  </span>
                </div>
                <div className="editor-actions">
                  <button className={`toggle ${it.available ? 'on' : ''}`} onClick={() => toggle(it)}>{it.available ? 'Available' : 'Sold out'}</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(it)}>Edit</button>
                  <button className="btn btn-ghost btn-sm danger" onClick={() => remove(it)}>Delete</button>
                </div>
              </div>
            ))}
          </section>
        );
      })}

      {editing && <ItemForm initial={editing} onClose={() => setEditing(null)}
        onSave={(it) => run(() => store.saveMenuItem(it), `Saved ${it.name}`).then(() => setEditing(null))} />}
    </div>
  );
}

function ItemForm({ initial, onClose, onSave }) {
  const [f, setF] = useState({ ...initial, flavorsText: (initial.flavors || []).join(', ') });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const setVariant = (i, k, v) => set('variants', f.variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const submit = (e) => {
    e.preventDefault();
    const variants = f.variants.filter((v) => v.price !== '').map((v) => ({ label: v.label.trim(), price: Number(v.price) }));
    if (!f.name.trim() || !variants.length) return;
    const { flavorsText, ...rest } = f;
    onSave({
      ...rest,
      id: f.id || `${slug(f.name)}-${Math.random().toString(36).slice(2, 6)}`,
      name: f.name.trim(), description: f.description.trim(), unit: f.unit.trim(),
      sort: Number(f.sort) || 100, variants,
      flavors: flavorsText.split(',').map((s) => s.trim()).filter(Boolean),
    });
  };

  return (
    <Sheet onClose={onClose}>
      <h2 className="sheet-title">{initial.id ? 'Edit item' : 'New item'}</h2>
      <form onSubmit={submit}>
        <label className="field"><span className="field-label">Name *</span>
          <input value={f.name} onChange={(e) => set('name', e.target.value)} required maxLength={60} />
        </label>
        <div className="grid-2">
          <label className="field"><span className="field-label">Category</span>
            <select value={f.category} onChange={(e) => set('category', e.target.value)}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="field"><span className="field-label">Position (lower = first)</span>
            <input type="number" value={f.sort} onChange={(e) => set('sort', e.target.value)} />
          </label>
        </div>
        <div className="field">
          <span className="field-label">Prices (৳) — use labels like Hot / Iced, or leave the label empty for one price</span>
          {f.variants.map((v, i) => (
            <div key={i} className="variant-row">
              <input placeholder="Label (e.g. Iced)" value={v.label} onChange={(e) => setVariant(i, 'label', e.target.value)} />
              <input type="number" min="0" placeholder="Price" value={v.price} onChange={(e) => setVariant(i, 'price', e.target.value)} required />
              {f.variants.length > 1 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => set('variants', f.variants.filter((_, j) => j !== i))}>×</button>}
            </div>
          ))}
          <button type="button" className="link" onClick={() => set('variants', [...f.variants, { label: '', price: '' }])}>+ Add price option</button>
        </div>
        <label className="field"><span className="field-label">Flavours (comma separated, optional)</span>
          <input value={f.flavorsText} onChange={(e) => set('flavorsText', e.target.value)} placeholder="Hazelnut, Caramel" />
        </label>
        <div className="grid-2">
          <label className="field"><span className="field-label">Duration (optional)</span>
            <input value={f.unit} onChange={(e) => set('unit', e.target.value)} placeholder="30 min" />
          </label>
          <label className="field checkbox"><input type="checkbox" checked={f.available} onChange={(e) => set('available', e.target.checked)} /> Available</label>
        </div>
        <label className="field"><span className="field-label">Short description (optional)</span>
          <input value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={120} />
        </label>
        <button className="btn btn-primary btn-block">Save</button>
      </form>
    </Sheet>
  );
}
