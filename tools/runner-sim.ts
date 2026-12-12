// Bonus Run balance check: brute-forces every lane choice and prints best / greedy / 2nd-best outcomes per gimmick.
// Run: npx rolldown tools/runner-sim.ts --format esm --platform node -o /tmp/runner-sim.mjs && node /tmp/runner-sim.mjs [stage] [hpLv]
import { defaultSave } from '../src/game/stages';
import {
  buildRunnerPlan,
  gimmickMods,
  modOps,
  applyOp,
  enemyLoss,
  finaleGuards,
  bestArmy,
  runnerReward,
  type RunnerGimmick,
  type GateRow,
} from '../src/game/runner/runnerData';

const stage = Number(process.argv[2] ?? 9);
const hpLv = Number(process.argv[3] ?? Math.min(10, 1 + Math.floor(stage / 7)));
const s = defaultSave();
s.unlocked = stage + 1;
s.soldierHpLv = hpLv;
const plan = buildRunnerPlan(stage, s);
console.log(`stage ${stage} bestArmy hit1=${bestArmy(plan)} hit.5=${bestArmy(plan, 0.5)} hit0=${bestArmy(plan, 0)} road=${plan.road.id} offered=${plan.offered.join(',')} unitPower=${plan.unitPower} ref=${plan.refPower.toFixed(2)}`);

for (const g of [null, 'banner', 'iron', 'lancer', 'greed'] as (RunnerGimmick | null)[]) {
  const mods = gimmickMods(g);
  const rows = plan.events.map((e) => (e.kind === 'gates' ? { ...e, ops: modOps(e.baseOps, e.rowIdx, plan.road, mods) } : e));
  const guards = finaleGuards(plan, mods);
  const run = (hit: number) => {
    const finals: number[] = [];
    const walk = (i: number, n: number) => {
      if (n <= 0) return finals.push(0);
      if (i >= rows.length) return finals.push(n);
      const e = rows[i];
      if (e.kind === 'enemy') return walk(i + 1, n - Math.round(enemyLoss(e, plan.unitPower, mods) * hit));
      for (const op of (e as GateRow).ops) walk(i + 1, applyOp(n, op));
    };
    walk(0, 1);
    const wins = finals.filter((n) => n > guards).length;
    return { best: Math.max(...finals), pct: ((100 * wins) / finals.length).toFixed(1) };
  };
  const all = run(1), half = run(0.5), none = run(0);
  const fmt = (n: number) => {
    const r = runnerReward(n > guards, n, guards, stage, s, mods);
    return `${n}${r.win ? `(x${r.mult.toFixed(2)},${r.rubies}r)` : '(LOSE)'}`;
  };
  console.log(`${(g ?? 'none').padEnd(6)} boss=${guards}  allHit best=${fmt(all.best)} win=${all.pct}%  halfHit best=${fmt(half.best)} win=${half.pct}%  noHit best=${fmt(none.best)} win=${none.pct}%`);
}
{
  const boss = finaleGuards(plan, gimmickMods(null));
  const row = (h: number) => [0, 1, 2].map((g) => `${g}giant=${bestArmy(plan, h, g)}`).join(' ');
  console.log(`giants rows=${plan.giants.map((g) => g.rowIdx + '@lane' + g.lane).join(',')} boss(none)=${boss}`);
  console.log(`  best gates, no enemy hits: ${row(0)}`);
  console.log(`  best gates, half enemy hits: ${row(0.5)}`);
}
for (const e of plan.events) if (e.kind === 'enemy') console.log(`  enemy d=${e.d} hp=${e.hp} bodies=${e.bodies} units=${e.units.length} loss=${enemyLoss(e, plan.unitPower, gimmickMods(null))}`);
