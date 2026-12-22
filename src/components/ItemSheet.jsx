import { useState } from 'react';
import Sheet from './Sheet';
import Stepper from './Stepper';
import { taka } from '../lib/format';

export default function ItemSheet({ item, onClose, onAdd }) {
  const [variantIdx, setVariantIdx] = useState(0);
  const [flavor, setFlavor] = useState(item.flavors?.[0] ?? '');
  const [qty, setQty] = useState(1);
  const variant = item.variants[variantIdx];
  const showVariants = item.variants.length > 1 || item.variants[0]?.label;

  const add = () => {
    onAdd({
      key: [item.id, variant.label, flavor].join('|'),
      itemId: item.id, name: item.name, variant: variant.label, flavor,
      price: Number(variant.price), qty,
    });
    onClose();
  };

  return (
    <Sheet onClose={onClose}>
      <h2 className="sheet-title">{item.name}</h2>
      {item.unit && <p className="muted">Per {item.unit}</p>}
      {item.description && <p className="muted">{item.description}</p>}

      {showVariants && (
        <div className="field">
          <div className="field-label">Choose</div>
          <div className="chips">
            {item.variants.map((v, i) => (
              <button key={i} className={`chip ${i === variantIdx ? 'on' : ''}`} onClick={() => setVariantIdx(i)}>
                {v.label || 'Regular'} <b>{taka(v.price)}</b>
              </button>
            ))}
          </div>
        </div>
      )}

      {item.flavors?.length > 0 && (
        <div className="field">
          <div className="field-label">Flavour</div>
          <div className="chips">
            {item.flavors.map((f) => (
              <button key={f} className={`chip ${f === flavor ? 'on' : ''}`} onClick={() => setFlavor(f)}>{f}</button>
            ))}
          </div>
        </div>
      )}

      <div className="field row-between">
        <div className="field-label">Quantity</div>
        <Stepper value={qty} onChange={setQty} />
      </div>

      <button className="btn btn-primary btn-block" onClick={add}>
        Add to order · {taka(variant.price * qty)}
      </button>
    </Sheet>
  );
}
