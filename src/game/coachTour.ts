/**
 * Spotlight coach tour: dims the screen, cuts a hole around one target element and shows a short tip.
 * Only the highlighted target (and the tip's own buttons) can be pressed; a tap on the target is
 * forwarded to it with a real click, so the game's normal button handlers run.
 */
export interface CoachStep {
  /** Element to highlight; the step waits briefly for it to appear. */
  target: () => HTMLElement | null;
  title: string;
  text: string;
  /** Optional extra button that moves on without pressing the target. */
  nextLabel?: string;
}

export interface CoachTourOpts {
  steps: CoachStep[];
  /** Called once when the tour ends: finished = true when the last step was completed, false on skip. */
  onEnd: (finished: boolean) => void;
  /** UI click sound (optional). */
  onTap?: () => void;
}

const PAD = 6;
const WAIT_MS = 2500;

export class CoachTour {
  private root: HTMLDivElement;
  private hole: HTMLDivElement;
  private tip: HTMLDivElement;
  private titleEl: HTMLDivElement;
  private textEl: HTMLDivElement;
  private stepEl: HTMLDivElement;
  private nextBtn: HTMLButtonElement;
  private idx = -1;
  private cur: HTMLElement | null = null;
  private raf = 0;
  private waitTimer = 0;
  private advancing = false;
  private ended = false;
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.code === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.end(false);
      return;
    }
    // Keep Enter/Space from pressing whatever button sits behind the dim layer.
    if (e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space") {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };

  private opts: CoachTourOpts;

  constructor(opts: CoachTourOpts) {
    this.opts = opts;
    const root = document.createElement("div");
    root.id = "coachTour";
    root.className = "coach-root";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.innerHTML = `
      <div class="coach-hole"></div>
      <div class="coach-tip">
        <div class="coach-step"></div>
        <div class="coach-title"></div>
        <div class="coach-text"></div>
        <div class="coach-btns">
          <button type="button" class="b-wood coach-skip">Skip tutorial</button>
          <button type="button" class="b-gold coach-next hidden">Next ▶</button>
        </div>
      </div>`;
    this.root = root;
    this.hole = root.querySelector(".coach-hole") as HTMLDivElement;
    this.tip = root.querySelector(".coach-tip") as HTMLDivElement;
    this.titleEl = root.querySelector(".coach-title") as HTMLDivElement;
    this.textEl = root.querySelector(".coach-text") as HTMLDivElement;
    this.stepEl = root.querySelector(".coach-step") as HTMLDivElement;
    this.nextBtn = root.querySelector(".coach-next") as HTMLButtonElement;
    const skipBtn = root.querySelector(".coach-skip") as HTMLButtonElement;

    // All presses on the dim layer stop here; the game's own click handlers never see them.
    const swallow = (e: Event): void => {
      e.stopPropagation();
    };
    root.addEventListener("pointerdown", swallow);
    root.addEventListener("pointerup", swallow);
    root.addEventListener("touchend", swallow);
    root.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      const t = e.target as HTMLElement | null;
      if (t === skipBtn || skipBtn.contains(t)) {
        this.opts.onTap?.();
        this.end(false);
        return;
      }
      if (t === this.nextBtn || this.nextBtn.contains(t)) {
        this.opts.onTap?.();
        this.goTo(this.idx + 1);
        return;
      }
      if (this.tip.contains(t)) return;
      if (!this.cur || this.advancing) return;
      const r = this.cur.getBoundingClientRect();
      const x = e.clientX;
      const y = e.clientY;
      if (
        x >= r.left - PAD &&
        x <= r.right + PAD &&
        y >= r.top - PAD &&
        y <= r.bottom + PAD
      ) {
        this.pressTarget();
      }
    });
  }

  start(): void {
    document.body.appendChild(this.root);
    window.addEventListener("keydown", this.onKey, true);
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.goTo(0);
  }

  isActive(): boolean {
    return !this.ended;
  }

  end(finished: boolean): void {
    if (this.ended) return;
    this.ended = true;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.waitTimer);
    window.removeEventListener("keydown", this.onKey, true);
    this.root.remove();
    this.opts.onEnd(finished);
  }

  private pressTarget(): void {
    const el = this.cur;
    if (!el) return;
    this.advancing = true;
    cancelAnimationFrame(this.raf);
    this.cur = null;
    this.root.classList.add("is-waiting");
    // A real click runs the game's normal handler for this button.
    el.click();
    window.setTimeout(() => {
      this.advancing = false;
      this.goTo(this.idx + 1);
    }, 160);
  }

  private goTo(i: number): void {
    if (this.ended) return;
    if (i >= this.opts.steps.length) {
      this.end(true);
      return;
    }
    this.idx = i;
    this.cur = null;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.waitTimer);
    this.root.classList.add("is-waiting");
    const step = this.opts.steps[i];
    const started = performance.now();
    const tryShow = (): void => {
      if (this.ended) return;
      const el = step.target();
      if (el && isShown(el)) {
        this.show(step, el);
        return;
      }
      if (performance.now() - started > WAIT_MS) {
        // The screen the step needs never appeared; leave quietly rather than block the game.
        this.end(false);
        return;
      }
      this.waitTimer = window.setTimeout(tryShow, 80);
    };
    tryShow();
  }

  private show(step: CoachStep, el: HTMLElement): void {
    this.cur = el;
    el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    this.stepEl.textContent = `Tutorial ${this.idx + 1}/${this.opts.steps.length}`;
    this.titleEl.textContent = step.title;
    this.textEl.textContent = step.text;
    if (step.nextLabel) {
      this.nextBtn.textContent = step.nextLabel;
      this.nextBtn.classList.remove("hidden");
    } else {
      this.nextBtn.classList.add("hidden");
    }
    this.root.classList.remove("is-waiting");
    const loop = (): void => {
      if (this.ended) return;
      this.place();
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  /** Keep the hole and the tip on the target while the layout moves (resize, animations). */
  private place(): void {
    const el = this.cur;
    if (!el) return;
    if (!isShown(el)) {
      // Target vanished (screen changed by other means): wait for the next step's target instead.
      this.cur = null;
      this.goTo(this.idx + 1);
      return;
    }
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const hs = this.hole.style;
    hs.left = `${r.left - PAD}px`;
    hs.top = `${r.top - PAD}px`;
    hs.width = `${r.width + PAD * 2}px`;
    hs.height = `${r.height + PAD * 2}px`;
    const tipW = Math.min(300, vw - 24);
    const ts = this.tip.style;
    ts.width = `${tipW}px`;
    const left = Math.max(
      12,
      Math.min(vw - tipW - 12, r.left + r.width / 2 - tipW / 2),
    );
    ts.left = `${left}px`;
    const tipH = this.tip.offsetHeight || 120;
    const below = r.bottom + PAD + 14;
    if (below + tipH <= vh - 8) {
      ts.top = `${below}px`;
    } else {
      ts.top = `${Math.max(8, r.top - PAD - 14 - tipH)}px`;
    }
  }
}

function isShown(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.closest(".hidden")) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}
