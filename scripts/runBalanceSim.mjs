import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const runsPerStrategy = Number(process.argv[2] ?? 200);

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

try {
  const mod = await server.ssrLoadModule('/scripts/balanceSim.ts');
  const start = Date.now();
  const report = mod.runBalanceSimulations(runsPerStrategy);
  const elapsedMs = Date.now() - start;

  console.log(`\n=== 1956: THE HUNGARIAN REVOLUTION — BALANCE SIMULATION (${report.totalGames} games in ${elapsedMs}ms) ===\n`);

  for (const s of report.strategies) {
    console.log(
      `[${s.strategy.toUpperCase()}] Wins: ${s.wins}/${s.runs} (${s.winRatePct}%) | Avg Day: ${s.avgSurvivalDayAll} (Defeat Avg: ${s.avgSurvivalDayDefeats}) | Softlocks: ${s.softlocks} | Replay Failures: ${s.replayCheckFailures}`
    );
    console.log(
      `  Defeats: ${JSON.stringify(s.defeatReasons)}`
    );
    console.log(
      `  Win Legacy: mean=${s.winLegacy.mean}, median=${s.winLegacy.median}, range=[${s.winLegacy.min}..${s.winLegacy.max}] (p10=${s.winLegacy.p10}, p90=${s.winLegacy.p90}) | Tiers: ${JSON.stringify(s.tierCounts)}`
    );
    console.log(
      `  Phase 2: earlyAlarm=${s.phase2Trigger.earlyAlarm}, oct31=${s.phase2Trigger.oct31}, never=${s.phase2Trigger.neverReached} | Avg Day9 Alarm=${s.phase2Trigger.avgDay9Alarm}, Final=${s.phase2Trigger.avgFinalAlarm}`
    );
    console.log(
      `  Combat: Rev Assaults=${s.combat.revAssaults} (${s.combat.revAssaultWinPct}% hit) | Enemy Attacks=${s.combat.enemyAttacks} (${s.combat.enemyAttackWinPct}% hit)`
    );
    console.log(
      `  Map/Econ: RadioLegacy/game=${s.economyAndMap.avgRadioLegacyEvents}, Isolations/game=${s.economyAndMap.avgIsolationEvents}, AvgHeldEnd=${s.economyAndMap.avgFinalHeldStrongholds}, AvgOutskirtsEnd=${s.economyAndMap.avgOutskirtsAtEnd}`
    );
    if (s.wins > 0) {
      console.log(`  Win Stronghold Hold %: ${JSON.stringify(s.economyAndMap.day13HoldRatesPct)}`);
    }
    console.log('');
  }

  // Print card breakdown for balanced_tactician
  const bt = report.strategies.find((x) => x.strategy === 'balanced_tactician');
  if (bt) {
    console.log('--- BALANCED TACTICIAN: REVOLUTIONARY CARD STATS ---');
    for (const [id, c] of Object.entries(bt.revCards)) {
      console.log(
        `  ${id} ${c.name.padEnd(32)} | Ops:${String(c.opsPlays).padStart(3)} Evt:${String(c.eventPlays).padStart(3)} Res:${String(c.reservePlays).padStart(3)} | Evt Win%: ${c.winRateWhenEventPct ?? '-'}`
      );
    }
    console.log('\n--- BALANCED TACTICIAN: SOVIET AI CARD STATS ---');
    for (const [id, c] of Object.entries(bt.sovietCards)) {
      console.log(
        `  ${id} ${c.name.padEnd(32)} | Drawn:${String(c.drawn).padStart(4)} StoodDown:${String(c.stoodDown).padStart(4)} Fatal:${String(c.fatalTrigger).padStart(3)}`
      );
    }
  }

  const outPath = path.resolve('C:/Users/Mark/.gemini/antigravity/brain/38b85f47-0752-4ce5-ad1b-7e5af441fd1b/scratch/balance_results.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(`\nSaved full JSON report to ${outPath}`);
} finally {
  await server.close();
}
