import { useEffect, useMemo, useRef } from 'react';
import Logo3D, { Beans } from './Logo3D';
import BaristaScene from './BaristaScene';

/*
 * "Sunset at Cafe Malibu"
 * The 3D logo floats in a sunset sky, the barista works the counter below, and
 * the steam from the cup rises into the logo. Scrolling sets the sun and pulls
 * the layers apart; tapping the logo spins it and the sloth says something.
 */

const OPEN_HOUR = 10;
const CLOSE_HOUR = 23;

function openStatus(now = new Date()) {
  const h = now.getHours();
  if (h >= OPEN_HOUR && h < CLOSE_HOUR) return { open: true, text: 'Open now · until 11 PM' };
  return { open: false, text: h < OPEN_HOUR ? 'Opens today at 10 AM' : 'Closed now · opens 10 AM' };
}

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'Good morning! Coffee first? ☕';
  if (h < 17) return 'Afternoon pick-me-up? 🌴';
  return 'Good evening! Sunset & shakes? 🌅';
}

function Palm({ className }) {
  return (
    <svg className={`palm ${className}`} viewBox="0 0 200 320" aria-hidden>
      <path className="palm-trunk" d="M96 320 C 104 250, 88 170, 104 92" />
      <g className="palm-fronds">
        <path d="M104 92 C 70 62, 30 66, 4 98 C 36 80, 70 82, 104 92 Z" />
        <path d="M104 92 C 84 50, 50 30, 14 34 C 50 46, 80 62, 104 92 Z" />
        <path d="M104 92 C 108 50, 132 22, 168 14 C 140 36, 120 60, 104 92 Z" />
        <path d="M104 92 C 140 70, 176 74, 198 100 C 168 86, 136 84, 104 92 Z" />
        <path d="M104 92 C 140 92, 164 116, 172 150 C 152 120, 128 104, 104 92 Z" />
        <path d="M104 92 C 76 98, 52 124, 46 156 C 64 128, 84 108, 104 92 Z" />
      </g>
    </svg>
  );
}

export default function Hero({ onStart }) {
  const ref = useRef(null);
  const status = useMemo(() => openStatus(), []);
  const talk = useMemo(() => [
    greeting(),
    'Try the Peanut Butter Brew 🥜',
    'Iced Mocha = instant happiness',
    'Latte + PS5? Yes please 🎮',
    'Psst… the menu is right below ↓',
  ], []);

  // Scroll progress through the hero (0 → 1) drives the sunset & parallax.
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    let last = '';
    const update = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / (el.offsetHeight || 1))).toFixed(3);
      if (p !== last) { el.style.setProperty('--p', p); last = p; }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    // Pause every animation in the scene once it has scrolled out of view.
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) delete el.dataset.off; else el.dataset.off = '';
    });
    io.observe(el);
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <header className="hero2" ref={ref}>
      <div className="hero2-sky" />
      <div className="hero2-dusk" />
      <Beans mix />
      <Palm className="palm-left" />
      <Palm className="palm-right" />

      <div className="hero2-top">
        <span className={`open-chip ${status.open ? 'on' : ''}`}><i />{status.text}</span>
      </div>

      <h1 className="sr-only">Cafe Malibu menu</h1>
      <Logo3D talk={talk} className="hero2-logo" />
      <BaristaScene className="bs-inline" />

      <div className="hero2-cta">
        <button className="btn cta-btn" onClick={onStart}>
          Start your order <span className="cta-arrow" aria-hidden>↓</span>
        </button>
        <p>53/1 Clubhouse DHK · Level 5 · Dhanmondi 4/A</p>
      </div>
    </header>
  );
}
