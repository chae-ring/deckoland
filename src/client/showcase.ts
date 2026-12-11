// A ready-made, lived-in village for the title screen: every house built, paths and furniture laid out,
// and a slow camera that follows the river north. It is scenery only and never touches a saved world.

import { cellAt } from '../shared/gardening';
import type { WorldState } from '../shared/protocol';
import { type Point, villageMap } from '../shared/village';

const ROOFS = ['original', 'mint', 'coral', 'blue', 'mint', 'coral'];

/** World pixels per second along the river. */
const SPEED = 44;
const FROM = 1250;
const TO = -120;
/** Seconds for one trip up the river, plus the dark fade between trips. */
export const SHOWCASE_SECONDS = (FROM - TO) / SPEED;
export const SHOWCASE_FADE = 1.3;

function showcaseGround(): WorldState['ground'] {
  const cells: Record<string, number> = {};
  const objects: WorldState['ground']['objects'] = {};
  const lay = (a: Point, b: Point): void => {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 18);
    for (let i = 0; i <= steps; i++) {
      const index = cellAt({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps });
      if (index >= 0) cells[index] = -2;
    }
  };
  const put = (kind: 'bench' | 'flowers' | 'fence' | 'lantern', x: number, y: number): void => {
    const index = cellAt({ x, y });
    if (index >= 0 && !(index in cells)) objects[index] = { kind, made: 0, picked: 0 };
  };
  // Paths: bridge to plaza, plaza to shop, and a lane down to the south house.
  lay({ x: 1060, y: 513 }, { x: 1166, y: 623 });
  lay({ x: 1000, y: 623 }, { x: 1320, y: 623 });
  lay({ x: 1166, y: 623 }, { x: 1364, y: 425 });
  lay({ x: 1166, y: 623 }, { x: 1490, y: 880 });
  lay({ x: 1364, y: 425 }, { x: 1330, y: 190 });
  lay({ x: 330, y: 440 }, { x: 448, y: 470 });
  for (const [x, y] of [
    [1110, 560],
    [1230, 560],
    [1110, 690],
    [1230, 690],
    [1090, 240],
    [1100, 840],
    [380, 440],
  ] as const)
    put('lantern', x, y);
  for (const [x, y] of [
    [1300, 660],
    [1040, 600],
    [1440, 600],
  ] as const)
    put('bench', x, y);
  for (const [x, y] of [
    [1290, 180],
    [1380, 175],
    [1440, 930],
    [1530, 940],
    [1130, 330],
    [1110, 460],
    [1080, 760],
    [1100, 940],
    [410, 480],
    [500, 470],
    [1250, 400],
    [1300, 300],
    [1180, 700],
    [1260, 740],
  ] as const)
    put('flowers', x, y);
  for (let x = 1420; x <= 1580; x += 44) put('fence', x, 975);
  return { cells, objects };
}

export function showcaseWorld(): WorldState {
  return {
    title: '덱코랜드',
    rev: 0,
    plots: [],
    ground: showcaseGround(),
    homes: villageMap.homes.map(({ slot }) => ({
      slot,
      name: '덱코',
      roof: ROOFS[slot] ?? 'original',
      decor: slot % 2 ? 'planter' : 'lamp',
      potted: slot % 2 === 1,
      busy: false,
      busyUntil: 0,
    })),
  };
}

const bank = (points: Point[], y: number): number => {
  const sorted = [...points].sort((a, b) => a.y - b.y);
  const upper = sorted.findIndex((p) => p.y >= y);
  if (upper <= 0) return sorted[Math.max(0, upper)]!.x;
  const a = sorted[upper - 1]!;
  const b = sorted[upper]!;
  return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
};

const south = villageMap.river.findIndex((p) => p.y === Math.max(...villageMap.river.map((q) => q.y)));
const west = villageMap.river.slice(0, south + 1);
const east = villageMap.river.slice(south + 1);

/** Where the camera looks `seconds` into a trip: the middle of the river, heading north. */
export function showcaseView(seconds: number): Point {
  const y = FROM - Math.min(seconds, SHOWCASE_SECONDS) * SPEED;
  return { x: (bank(west, y) + bank(east, y)) / 2, y };
}

/** 1 when the screen should be fully dark (start and end of a trip), 0 in between. */
export function showcaseCurtain(seconds: number): number {
  return Math.max(0, 1 - seconds / SHOWCASE_FADE, (seconds - (SHOWCASE_SECONDS - SHOWCASE_FADE)) / SHOWCASE_FADE);
}
