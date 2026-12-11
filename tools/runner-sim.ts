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
console.log(`stage ${stage} road=${plan.road.id} offered=${plan.offered.join(',')} unitPower=${plan.unitPower} ref=${plan.refPower.toFixed(2)}`);

for (const g of [null, 'banner', 'iron', 'lancer', 'greed'] as (RunnerGimmick | null)[]) {
  const mods = gimmickMods(g);
  const rows = plan.events.map((e) => (e.kind === 'gates' ? { ...e, ops: modOps(e.baseOps, e.rowIdx, plan.road, mods) } : e));
  const finals: number[] = [];
  const walk = (i: number, n: number) => {
    if (n <= 0) return finals.push(0);
    if (i >= rows.length) return finals.push(n);
    const e = rows[i];
    if (e.kind === 'enemy') return walk(i + 1, n - enemyLoss(e, plan.unitPower, mods));
    for (const op of (e as GateRow).ops) walk(i + 1, applyOp(n, op));
  };
  walk(0, 1);
  const uniq = [...new Set(finals)].sort((a, b) => b - a);
  const guards = finaleGuards(plan, mods);
  const fmt = (n: number) => {
    const r = runnerReward(n > guards, n, guards, stage, s, mods);
    return `${n}${r.win ? ` (x${r.mult.toFixed(2)}, ${r.rubies}r ${r.gold}g)` : ' LOSE'}`;
  };
  const wins = finals.filter((n) => n > guards).length;
  console.log(`${(g ?? 'none').padEnd(6)} guards=${guards} best=${fmt(uniq[0])} 2nd=${fmt(uniq[1] ?? 0)} 5th=${fmt(uniq[4] ?? 0)} winPaths=${wins}/${finals.length}`);
}
for (const e of plan.events) if (e.kind === 'enemy') console.log(`  enemy d=${e.d} hp=${e.hp} bodies=${e.bodies} loss=${enemyLoss(e, plan.unitPower, gimmickMods(null))}`);
