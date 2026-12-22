import { useEffect } from 'react';

/*
 * Makes an element tilt in 3D: follows the cursor on laptops, the phone's tilt
 * on mobile (asks iPhone for motion permission on the first tap), a finger drag,
 * and scrolling. With no input on a phone it sways gently by itself.
 * Writes --rx / --ry (degrees) onto the element.
 */
export function useTilt(ref, { x = 14, y = 10, alwaysSway = false } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const coarse = window.matchMedia('(pointer: coarse)').matches; // phones & tablets

    let tx = 0, ty = 0, cx = 0, cy = 0;
    let lastInput = 0;          // when the user last moved the cursor / phone / finger
    let base = null;            // phone angle treated as "straight", so any holding angle works
    let scrollKick = 0;
    let lastScroll = window.scrollY;

    let wake = () => {};
    const aim = (x, y) => { tx = clamp(x); ty = clamp(y); lastInput = performance.now(); wake(); };

    // Laptop: follow the cursor.
    const onPointer = (e) => { if (e.pointerType === 'mouse') aim(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };

    // Phone: follow the tilt of the device.
    const onTilt = (e) => {
      if (e.beta == null || e.gamma == null) return;
      const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      let x = e.gamma, y = e.beta; // left/right, front/back
      if (angle === 90) { x = e.beta; y = -e.gamma; }
      else if (angle === -90 || angle === 270) { x = -e.beta; y = e.gamma; }
      if (!base) base = { x, y };
      // Slowly re-centre on how the phone is being held.
      base.x += (x - base.x) * 0.01;
      base.y += (y - base.y) * 0.01;
      aim((x - base.x) / 18, (y - base.y) / 18);
    };

    // Phone: dragging a finger also tilts the scene.
    const onTouch = (e) => {
      const t = e.touches[0];
      if (t) aim((t.clientX / innerWidth * 2 - 1) * 0.8, (t.clientY / innerHeight * 2 - 1) * 0.6);
    };

    // Scrolling gives the scene a little bounce.
    const onScroll = () => {
      const y = window.scrollY;
      scrollKick = clamp(scrollKick + (y - lastScroll) / 120);
      lastScroll = y;
      wake();
    };

    // iPhone only sends tilt data after the visitor allows it, on a tap.
    const DOE = window.DeviceOrientationEvent;
    const needsPermission = DOE && typeof DOE.requestPermission === 'function';
    const askPermission = () => {
      DOE.requestPermission().then((r) => { if (r === 'granted') window.addEventListener('deviceorientation', onTilt); }).catch(() => {});
      window.removeEventListener('touchend', askPermission);
    };
    if (needsPermission) window.addEventListener('touchend', askPermission);
    else window.addEventListener('deviceorientation', onTilt);

    window.addEventListener('pointermove', onPointer);
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    // Only animate while the element is on screen, and stop when it has settled.
    let raf = 0;
    let visible = true;
    let lastRx = '', lastRy = '';
    const swaying = (now) => (coarse || alwaysSway) && now - lastInput > 2500;
    const tick = (now) => {
      raf = 0;
      if (!visible) return;
      const sway = swaying(now);
      if (sway) {
        const t = now / 1000;
        tx = Math.sin(t * 0.6) * 0.45;
        ty = Math.sin(t * 0.43 + 1) * 0.3;
      }
      scrollKick *= 0.92;
      cx += (tx - cx) * 0.08;
      cy += (ty + scrollKick - cy) * 0.08;
      const rx = `${(-cy * y).toFixed(1)}deg`, ry = `${(cx * x).toFixed(1)}deg`;
      if (rx !== lastRx) { el.style.setProperty('--rx', rx); lastRx = rx; }
      if (ry !== lastRy) { el.style.setProperty('--ry', ry); lastRy = ry; }
      const settled = Math.abs(tx - cx) + Math.abs(ty + scrollKick - cy) < 0.002 && Math.abs(scrollKick) < 0.002;
      if (sway || !settled) raf = requestAnimationFrame(tick);
    };
    wake = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
    io.observe(el.parentElement || el);
    wake();

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('deviceorientation', onTilt);
      window.removeEventListener('touchend', askPermission);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('scroll', onScroll);
    };
  }, [ref, x, y, alwaysSway]);
}
