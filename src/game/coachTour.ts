/**
 * Spotlight coach tour: dims the screen, leaves a hole around one target element and shows a short tip.
 * Four dim panels surround the hole and swallow presses, so only the highlighted target (and the
 * tip's own buttons) can be pressed. The target gets the real click, so the game's own handlers run.
 */
export interface CoachStep {
  /** Element to highlight; the step waits briefly for it to appear. Pressing it moves on. */
  target?: () => HTMLElement | null;
  /** Or a screen area to highlight (e.g. a piece drawn on the game canvas). Needs nextLabel to move on. */
  rect?: () => DOMRect | null;
  title: string;
  text: string;
  /** Optional extra button that moves on without pressing the target. */
  nextLabel?: string;
}

export interface CoachTourOpts {
  steps: CoachStep[];
  /** Called once when the tour ends: finished = true after the last step, false on skip. */
  onEnd: (finished: boolean) => void;
  /** UI click sound (optional). */
  onTap?: () => void;
  /** Label of the skip button (default "Skip tutorial"). */
  skipLabel?: string;
  /** Small heading above the title (default "Tutorial"); "i/n" is added when there is more than one step. */
  stepLabel?: string;
}

const PAD = 6;
const WAIT_MS = 2500;

export class CoachTour {
  private opts: CoachTourOpts;
  private root: HTMLDivElement;
  private blocks: HTMLDivElement[];
  private hole: HTMLDivElement;
  private tip: HTMLDivElement;
  private titleEl: HTMLDivElement;
  private textEl: HTMLDivElement;
  private stepEl: HTMLDivElement;
  private nextBtn: HTMLButtonElement;
  private idx = -1;
  private cur: HTMLElement | null = null;
  private curRect: (() => DOMRect | null) | null = null;
  private raf = 0;
  private waitTimer = 0;
  private ended = false;
  private readonly onTargetClick = (): void => {
    // Runs before the game's delegated handler (target phase vs. document bubbling); move on after it.
    this.detachTarget();
    this.setWaiting(true);
    window.setTimeout(() => this.goTo(this.idx + 1), 160);
  };
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.end(false);
      return;
    }
    // Keep Enter/Space from pressing whatever button sits behind the dim layer; they press Next instead.
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && !this.root.classList.contains('is-waiting') && !this.nextBtn.classList.contains('hidden')) {
        this.opts.onTap?.();
        this.detachTarget();
        this.goTo(this.idx + 1);
      }
    }
  };

  constructor(opts: CoachTourOpts) {
    this.opts = opts;
    const root = document.createElement('div');
    root.id = 'coachTour';
    root.className = 'coach-root is-waiting';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.innerHTML = `
      <div class="coach-block"></div>
      <div class="coach-block"></div>
      <div class="coach-block"></div>
      <div class="coach-block"></div>
      <div class="coach-wait"></div>
      <div class="coach-hole"></div>
      <div class="coach-tip">
        <div class="coach-step"></div>
        <div class="coach-title"></div>
        <div class="coach-text"></div>
        <div class="coach-btns">
          <button type="button" class="b-wood coach-skip"></button>
          <button type="button" class="b-gold coach-next hidden">Next ▶</button>
        </div>
      </div>`;
    this.root = root;
    this.blocks = Array.from(root.querySelectorAll<HTMLDivElement>('.coach-block'));
    this.hole = root.querySelector('.coach-hole') as HTMLDivElement;
    this.tip = root.querySelector('.coach-tip') as HTMLDivElement;
    this.titleEl = root.querySelector('.coach-title') as HTMLDivElement;
    this.textEl = root.querySelector('.coach-text') as HTMLDivElement;
    this.stepEl = root.querySelector('.coach-step') as HTMLDivElement;
    this.nextBtn = root.querySelector('.coach-next') as HTMLButtonElement;
    const skipBtn = root.querySelector('.coach-skip') as HTMLButtonElement;
    skipBtn.textContent = opts.skipLabel ?? 'Skip tutorial';

    // Presses on the dim panels and the tip stop here; the game's own handlers never see them.
    const swallow = (e: Event): void => e.stopPropagation();
    root.addEventListener('pointerdown', swallow);
    root.addEventListener('pointerup', swallow);
    root.addEventListener('touchend', swallow);
    root.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = e.target as HTMLElement | null;
      if (t && skipBtn.contains(t)) {
        this.opts.onTap?.();
        this.end(false);
      } else if (t && this.nextBtn.contains(t)) {
        this.opts.onTap?.();
        this.detachTarget();
        this.goTo(this.idx + 1);
      }
    });
  }

  start(): void {
    document.body.appendChild(this.root);
    window.addEventListener('keydown', this.onKey, true);
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.goTo(0);
  }

  isActive(): boolean {
    return !this.ended;
  }

  end(finished: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.detachTarget();
    window.clearTimeout(this.waitTimer);
    window.removeEventListener('keydown', this.onKey, true);
    this.root.remove();
    this.opts.onEnd(finished);
  }

  private setWaiting(on: boolean): void {
    this.root.classList.toggle('is-waiting', on);
  }

  private detachTarget(): void {
    cancelAnimationFrame(this.raf);
    this.cur?.removeEventListener('click', this.onTargetClick);
    this.cur = null;
    this.curRect = null;
  }

  private goTo(i: number): void {
    if (this.ended) return;
    if (i >= this.opts.steps.length) {
      this.end(true);
      return;
    }
    this.idx = i;
    this.detachTarget();
    window.clearTimeout(this.waitTimer);
    this.setWaiting(true);
    const step = this.opts.steps[i];
    const started = performance.now();
    const tryShow = (): void => {
      if (this.ended) return;
      if (step.rect) {
        const r = step.rect();
        if (r && r.width > 0 && r.height > 0) {
          this.show(step, null);
          return;
        }
      } else {
        const el = step.target?.() ?? null;
        if (el && isShown(el)) {
          this.show(step, el);
          return;
        }
      }
      if (performance.now() - started > WAIT_MS) {
        // The screen this step needs never appeared; leave quietly rather than block the game.
        this.end(false);
        return;
      }
      this.waitTimer = window.setTimeout(tryShow, 80);
    };
    tryShow();
  }

  private show(step: CoachStep, el: HTMLElement | null): void {
    if (el) {
      this.cur = el;
      el.addEventListener('click', this.onTargetClick);
      el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    } else {
      this.curRect = step.rect ?? null;
    }
    const n = this.opts.steps.length;
    const label = this.opts.stepLabel ?? 'Tutorial';
    this.stepEl.textContent = n > 1 ? `${label} ${this.idx + 1}/${n}` : label;
    this.titleEl.textContent = step.title;
    this.textEl.textContent = step.text;
    this.nextBtn.textContent = step.nextLabel ?? '';
    this.nextBtn.classList.toggle('hidden', !step.nextLabel);
    this.place();
    this.setWaiting(false);
    const loop = (): void => {
      if (this.ended || (!this.cur && !this.curRect)) return;
      this.place();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Keep the hole, the panels and the tip on the target while the layout moves. */
  private place(): void {
    const el = this.cur;
    let r: DOMRect | null = null;
    if (el) {
      if (!isShown(el)) {
        // The screen changed some other way: go on to the next step's target.
        this.goTo(this.idx + 1);
        return;
      }
      r = el.getBoundingClientRect();
    } else if (this.curRect) {
      r = this.curRect();
      if (!r || r.width <= 0 || r.height <= 0) {
        this.goTo(this.idx + 1);
        return;
      }
    }
    if (!r) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x0 = Math.max(0, r.left - PAD);
    const y0 = Math.max(0, r.top - PAD);
    const x1 = Math.min(vw, r.right + PAD);
    const y1 = Math.min(vh, r.bottom + PAD);
    const [top, bottom, left, right] = this.blocks;
    setBox(top, 0, 0, vw, y0);
    setBox(bottom, 0, y1, vw, vh - y1);
    setBox(left, 0, y0, x0, y1 - y0);
    setBox(right, x1, y0, vw - x1, y1 - y0);
    setBox(this.hole, x0, y0, x1 - x0, y1 - y0);
    const tipW = Math.min(300, vw - 24);
    const ts = this.tip.style;
    ts.width = `${tipW}px`;
    ts.left = `${Math.max(12, Math.min(vw - tipW - 12, r.left + r.width / 2 - tipW / 2))}px`;
    const tipH = this.tip.offsetHeight || 120;
    const below = y1 + 14;
    ts.top = below + tipH <= vh - 8 ? `${below}px` : `${Math.max(8, y0 - 14 - tipH)}px`;
  }
}

function setBox(el: HTMLElement, x: number, y: number, w: number, h: number): void {
  const s = el.style;
  s.left = `${x}px`;
  s.top = `${y}px`;
  s.width = `${Math.max(0, w)}px`;
  s.height = `${Math.max(0, h)}px`;
}

function isShown(el: HTMLElement): boolean {
  if (!el.isConnected || el.closest('.hidden')) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}
