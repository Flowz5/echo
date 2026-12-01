/**
 * Forgiveness sweep: tries many "human" timings of one input recipe and counts how many get
 * across. Recipe tokens in SWEEP: run r, jump hold j, then a list of dashes with waits, then an
 * optional double jump. Prints the success ratio and a few winning paths.
 *   SOLVE_WORLD=chapter1 SWEEP='{"room":"rose_garden","from":[25,12],"dashes":2,"goalX":42}' npm run solve:sweep
 */
import { it } from "vitest";
import { simulateTrace } from "./solver";

it("sweep", () => {
  const cfg = JSON.parse(process.env.SWEEP ?? "{}") as { room: string; from: [number, number]; dashes: number; goalX: number };
  const rep = (t: string, n: number) => Array(n).fill(t);
  let ok = 0, total = 0;
  const wins: string[] = [];
  const waits = [0, 1, 2, 3, 4, 5];
  const combos = (k: number): number[][] => (k === 0 ? [[]] : combos(k - 1).flatMap((c) => waits.map((w) => [...c, w])));
  // where the double jump goes: -1 none, k = after the k-th dash (0 = before any dash)
  const djSlots = Array.from({ length: cfg.dashes + 2 }, (_, i) => i - 1);
  for (const run of [2, 3, 4, 5, 6])
    for (const hold of [1, 2, 3, 4])
      for (const ws of combos(cfg.dashes))
        for (const slot of djSlots)
          for (const djWait of slot < 0 ? [0] : [0, 1, 2, 3]) {
            const path = [...rep("R", run), ...rep("RJ", hold)];
            const dj = () => path.push(...rep("R", djWait + 1), "RJ", "RJ", "RJ");
            if (slot === 0) dj();
            ws.forEach((w, i) => { path.push(...rep("R", w + (i || slot === 0 ? 1 : 0)), "DR"); if (slot === i + 1) dj(); });
            path.push(...rep("R", 16));
            const { end } = simulateTrace(cfg.room, cfg.from, ["doubleJump", "wallJump", "dash"], path.join(" "));
            total++;
            if (!end.dead && end.x >= cfg.goalX) { ok++; if (wins.length < 4) wins.push(path.join(" ")); }
          }
  console.log(`SWEEP ${ok}/${total} (${((100 * ok) / total).toFixed(1)}%)`);
  for (const w of wins) console.log("  " + w);
});
