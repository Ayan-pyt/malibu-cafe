import { useEffect, useRef, useState } from 'react';
import { useTilt } from '../lib/tilt';

/*
 * The Cafe Malibu logo rebuilt in 3D from its own artwork:
 *   palms (far back, swaying) -> MALIBU letters (thick, extruded) -> sloth (popping out front).
 * The pieces fly in and assemble, then the whole logo tilts with the cursor / phone.
 */

const DEPTH = 8; // number of slices that make the letters thick

export default function Logo3D({ talk, className = '' }) {
  const stage = useRef(null);
  useTilt(stage, { x: 22, y: 14, alwaysSway: true });

  // Optional: the sloth says things. Tapping the logo spins it and shows the next line.
  const [line, setLine] = useState(-1);
  const [spin, setSpin] = useState(0);
  const timer = useRef();
  const said = useRef(-1);
  const say = (i) => {
    said.current = i;
    setLine(i);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLine(-1), 4200);
  };
  useEffect(() => {
    if (!talk) return undefined;
    const t = setTimeout(() => say(0), 2600); // greet once the logo has assembled
    return () => { clearTimeout(t); clearTimeout(timer.current); };
  }, [talk]);
  const onTap = () => {
    if (!talk) return;
    setSpin((n) => n + 1);
    say((said.current + 1) % talk.length);
  };

  return (
    <div className={`logo3d ${talk ? 'talks' : ''} ${className}`} aria-hidden={!talk} onClick={onTap}
      role={talk ? 'button' : undefined} aria-label={talk ? 'Cafe Malibu logo, tap to say hi' : undefined}>
      <div className="l3-sun" />
      <div className="l3-spin" key={spin} data-spun={spin > 0 || undefined}>
        <div className="l3-stage" ref={stage}>
          <div className="l3-shadow" />

          <div className="l3-layer l3-palms">
            <img src="/logo3d/palms.webp" alt="" draggable="false" />
          </div>

          <div className="l3-layer l3-letters">
            {Array.from({ length: DEPTH }, (_, i) => (
              <img
                key={i}
                src="/logo3d/letters-side.webp"
                alt=""
                draggable="false"
                className="l3-slice"
                style={{ transform: `translateZ(${-(i + 1) * 3.6}px)` }}
              />
            ))}
            <img src="/logo3d/letters.webp" alt="" draggable="false" className="l3-face" />
          </div>

          <div className="l3-layer l3-sloth">
            <div className="l3-bob">
              <img src="/logo3d/sloth.webp" alt="" draggable="false" />
            </div>
          </div>
        </div>
      </div>
      {talk && line >= 0 && <div className="l3-bubble" key={line} role="status">{talk[line]}</div>}
    </div>
  );
}

/* Little things floating up through the scene: coffee beans, and (with `mix`)
   the rest of what Cafe Malibu serves - drinks and the game zone. */
const BEAN = '#5b3421', CREAM = '#fbf5ea', BERRY = '#a6344a';

const ICONS = {
  bean: (
    <>
      <ellipse cx="14" cy="14" rx="8.5" ry="12.5" fill={BEAN} />
      <path d="M14 2.5 C 9 9, 19 18, 14 25.5" stroke="#f5e7cc" strokeOpacity=".55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  ),
  latte: ( // iced latte glass with a straw
    <>
      <path d="M17 1.5 L 14.5 12" stroke={BERRY} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7 6 L 21 6 L 19.2 26 L 8.8 26 Z" fill={CREAM} fillOpacity=".92" />
      <path d="M7.8 14.5 L 20.2 14.5 L 19.2 26 L 8.8 26 Z" fill="#a8703f" />
      <rect x="10" y="8.5" width="3.4" height="3.4" rx=".8" fill="#ffffff" opacity=".8" />
      <path d="M7 6 L 21 6 L 19.2 26 L 8.8 26 Z" fill="none" stroke={BEAN} strokeWidth="1.3" strokeLinejoin="round" />
    </>
  ),
};

// Mostly beans, with iced lattes mixed in.
const MIX = ['bean', 'latte', 'bean', 'bean', 'latte'];

const floaters = (count) => Array.from({ length: count }, (_, i) => {
  const r = (n) => { const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }; // stable pseudo-random 0..1
  return {
    left: `${Math.round(r(1) * 96)}%`,
    size: 14 + Math.round(r(2) * 20),
    dur: 16 + Math.round(r(3) * 18),
    delay: -Math.round(r(4) * 30),
    blur: r(5) > 0.65 ? 2 + Math.round(r(6) * 2) : 0,
    spin: r(7) > 0.5 ? 1 : -1,
  };
});
const PLAIN = floaters(14);
const MIXED = floaters(12);

export function Beans({ className = '', mix = false }) {
  const list = mix ? MIXED : PLAIN;
  return (
    <div className={`beans ${className}`} aria-hidden>
      {list.map((b, i) => {
        const kind = mix ? MIX[i % MIX.length] : 'bean';
        return (
          <svg
            key={i}
            viewBox="0 0 28 28"
            className={`bean float-${kind}`}
            style={{
              left: b.left, width: kind === 'bean' ? b.size : b.size + 8, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s`,
              opacity: b.blur && kind === 'bean' ? 0.6 : undefined, // "far away" beans: fainter, not blurred (blur is costly)
              // beans tumble; lattes just rock gently so they stay upright-ish
              '--spin': kind === 'bean' ? b.spin * 540 + 'deg' : b.spin * 40 + 'deg',
            }}
          >
            {ICONS[kind]}
          </svg>
        );
      })}
    </div>
  );
}

/* Gentle Malibu waves rolling along the bottom of the screen. */
export function Waves() {
  const wave = 'M0 20 Q 25 5 50 20 T 100 20 T 150 20 T 200 20 T 250 20 T 300 20 T 350 20 T 400 20';
  return (
    <div className="waves" aria-hidden>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 200 40" preserveAspectRatio="none" className={`wave wave-${i}`}>
          <path d={wave} />
        </svg>
      ))}
    </div>
  );
}
