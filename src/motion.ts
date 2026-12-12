export interface Edges {
  l: number;
  r: number;
  t: number;
  b: number;
}

interface PillState {
  l: number;
  r: number;
  t: number;
  b: number;
  rafId?: number;
}

type PillHost = HTMLElement & { __st?: PillState };

function clip(s: Edges, radius = 10): string {
  return `inset(${s.t}px ${s.r}px ${s.b}px ${s.l}px round ${radius}px)`;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Animates a sliding Liquid Glass highlight pill behind the active nav item
 * (works seamlessly for both horizontal floating dock and vertical lists).
 */
export function slidePill(
  pill: HTMLElement | null,
  el: HTMLElement | null,
  radius = 10
): void {
  if (!pill || !el || !pill.parentElement) return;

  const box = pill.parentElement;
  const W = box.offsetWidth;
  const H = box.offsetHeight;

  const to: Edges = {
    l: el.offsetLeft,
    r: Math.max(0, W - el.offsetLeft - el.offsetWidth),
    t: el.offsetTop,
    b: Math.max(0, H - el.offsetTop - el.offsetHeight),
  };

  const host = pill as PillHost;
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!host.__st || prefersReduced) {
    host.__st = { ...to };
    pill.style.clipPath = clip(to, radius);
    pill.style.opacity = '1';
    return;
  }

  const from: Edges = { ...host.__st };
  if (host.__st.rafId) {
    cancelAnimationFrame(host.__st.rafId);
  }

  const isHorizontal = Math.abs(to.l - from.l) >= Math.abs(to.t - from.t);
  const leadDuration = 280;
  const trailDuration = 420;
  const startTime = performance.now();

  const step = (now: number) => {
    const elapsed = now - startTime;
    const pLead = Math.min(1, elapsed / leadDuration);
    const pTrail = Math.min(1, elapsed / trailDuration);

    const kLead = easeOutCubic(pLead);
    const kTrail = easeInOutCubic(pTrail);

    let kL = kLead;
    let kR = kLead;
    let kT = kLead;
    let kB = kLead;

    if (isHorizontal) {
      const movingRight = to.l > from.l;
      kR = movingRight ? kLead : kTrail;
      kL = movingRight ? kTrail : kLead;
    } else {
      const movingDown = to.t > from.t;
      kB = movingDown ? kLead : kTrail;
      kT = movingDown ? kTrail : kLead;
    }

    const current: Edges = {
      l: from.l + (to.l - from.l) * kL,
      r: from.r + (to.r - from.r) * kR,
      t: from.t + (to.t - from.t) * kT,
      b: from.b + (to.b - from.b) * kB,
    };

    host.__st = { ...current };
    pill.style.clipPath = clip(current, radius);
    pill.style.opacity = '1';

    if (pLead < 1 || pTrail < 1) {
      host.__st.rafId = requestAnimationFrame(step);
    } else {
      host.__st = { ...to };
      pill.style.clipPath = clip(to, radius);
    }
  };

  host.__st.rafId = requestAnimationFrame(step);
}
