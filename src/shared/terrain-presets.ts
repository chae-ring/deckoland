// Six hand-picked islands a new village can start on. Each one is just a v3 recipe seed, so the
// server and every other client build exactly the same land from it.
export const TERRAIN_PRESETS = [
  { seed: '00000000000000000000000000005ccd', name: '긴 모래 해변' },
  { seed: '00000000000000000000000000015445', name: '작은 연못 마을' },
  { seed: '00000000000000000000000000009aab', name: '구불구불 강마을' },
  { seed: '0000000000000000000000000000d889', name: '곧은 강마을' },
  { seed: '00000000000000000000000000003dde', name: '동쪽 모래톱' },
  { seed: '00000000000000000000000000007bbc', name: '호숫가 마을' },
] as const;
