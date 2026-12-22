import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function QrPanel() {
  const [url, setUrl] = useState(window.location.origin + '/');
  const [img, setImg] = useState('');

  useEffect(() => {
    QRCode.toDataURL(url || ' ', { width: 1024, margin: 2, errorCorrectionLevel: 'H', color: { dark: '#2d4f3a', light: '#ffffff' } })
      .then(setImg).catch(() => setImg(''));
  }, [url]);

  return (
    <div className="qr-panel">
      <div className="no-print">
        <label className="field"><span className="field-label">Menu link the QR code opens</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} />
        </label>
        <p className="muted small">Make sure this is your live website address (e.g. https://malibu-cafe.vercel.app/), not localhost.</p>
        <div className="row gap">
          <a className="btn btn-primary" href={img} download="malibu-menu-qr.png">Download QR (PNG)</a>
          <button className="btn btn-ghost" onClick={() => window.print()}>Print table card</button>
        </div>
      </div>
      <div className="qr-card print-area">
        <img src="/logo.jpeg" alt="Cafe Malibu" className="qr-logo" />
        <div className="display qr-title">Scan to order</div>
        {img && <img src={img} alt="QR code" className="qr-img" />}
        <p>Browse the menu, order from your phone<br />and we’ll call your name when it’s ready ☕</p>
      </div>
    </div>
  );
}
