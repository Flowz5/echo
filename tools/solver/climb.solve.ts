/**
 * Upward room transitions, checked the way the game does them (game-scene checkTransition: shift
 * into the room above and get a little hop). From a standing spot under an opening, tries many
 * natural "jump, double jump, drift" timings and counts how many land safely in the room above.
 *   SOLVE_WORLD=chapter1 CLIMB='{"room":"crumbling_walk","from":[24,4]}' npm run solve:climb
 */
import { it } from "vitest";
import { Effects } from "../../src/game/particles";
import { Player } from "../../src/game/player";
import { World } from "../../src/game/world";
import { DT, FakeInput } from "../../src/game/test-helpers";
import { touchStrips } from "../../src/game/room";

const UP_BOOST = 230; // keep in sync with src/scenes/game-scene.ts

it("climb", () => {
  const { room: name, from } = JSON.parse(process.env.CLIMB ?? "{}") as { room: string; from: [number, number] };
  const world = new World(process.env.SOLVE_WORLD ?? "chapter1");
  const start = world.rooms.find((r) => r.name === name)!;
  let ok = 0, total = 0, okFull = 0, totalFull = 0;
  const fails: string[] = [];
  // jump held j frames, wait w frames, double jump held d frames, drift direction h after k frames
  for (const j of [4, 8, 12])
    for (const w of [0, 4, 8, 12, 16])
      for (const d of [4, 8, 12])
        for (const h of [-1, 1])
          for (const k of [0, 10, 20, 30]) {
            for (const mech of world.rooms) mech.level.mech.reset();
            let cur = start;
            const p = new Player(cur.level, new Effects(), () => {}, () => true);
            p.respawnAt({ x: from[0] * 16 + 8, y: from[1] * 16 });
            const inp = new FakeInput();
            for (let i = 0; i < 30; i++) p.update(DT, inp.asInput); // settle onto the ground
            let landedAbove = false;
            for (let f = 0; f < 150 && !p.dead; f++) {
              const jumpHeld = f < j || (f >= j + w && f < j + w + d);
              if (jumpHeld) inp.press("jump"); else inp.release("jump");
              if (h > 0 && f >= k) inp.press("right"); else inp.release("right");
              if (h < 0 && f >= k) inp.press("left"); else inp.release("left");
              p.update(DT, inp.asInput);
              inp.endFrame();
              cur.level.mech.update(DT, touchStrips(p.hitbox, p.wallSide), [p.hitbox]);
              const cx = p.x + 4, cy = p.y + 6;
              if (cy < 0) {
                const next = world.roomAt(cur.x + cx, cur.y + cy, cur);
                if (!next) break;
                p.shift(cur.x - next.x, cur.y - next.y);
                p.vy = Math.min(p.vy, -UP_BOOST);
                cur = next;
                p.setCollider(cur.level);
              }
              if (cur !== start && p.grounded) { landedAbove = true; break; }
            }
            total++;
            const full = j >= 8 && d >= 8 && w > 0; // a real double jump (released, pressed again), both held
            if (full) totalFull++;
            if (landedAbove && !p.dead) { ok++; if (full) okFull++; }
            else if (full && fails.length < 4) fails.push(`j${j} w${w} d${d} h${h} k${k}`);
          }
  console.log(`CLIMB ${name} ${ok}/${total} (${((100 * ok) / total).toFixed(0)}%), held jumps ${okFull}/${totalFull} (${((100 * okFull) / totalFull).toFixed(0)}%) fails e.g. ${fails.join(", ")}`);
});
