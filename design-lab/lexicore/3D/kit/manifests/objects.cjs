// 3D-3 hero, 3D-4 seals, 3D-5 embers, 3D-6 win, 3D-7 podium/plaque, 3D-11 covers, 3D-12 empty states.
const S = (name, base, spec, budget) => ({ name, base, budget, spec: { px: 1024, ...spec } });
module.exports = [
  S('hero/onboarding-book', 200, { kind: 'book', margin: 0.94, dir: [0, 0.08, 1] }),
  S('seal/solid', 112, { kind: 'badge', px: 768, tier: 'bronze', rim: 'scallop', text: 'SOLID RECALL', glyph: 'check', gs: 0.62, ribbons: true, rot: [-0.1, -0.3, 0] }),
  S('seal/strong', 112, { kind: 'badge', px: 768, tier: 'silver', rim: 'scallop', text: 'STRONG RECALL', glyph: 'checkStars', gs: 0.6, ribbons: true, rot: [-0.1, -0.3, 0] }),
  S('seal/perfect', 112, { kind: 'badge', px: 768, tier: 'gold', rim: 'scallop', deco: 'laurel', glyph: 'star', gs: 0.5, ribbons: true, ribbon: 0x2a1f18, rot: [-0.1, -0.3, 0] }),
  ...[3, 7, 30, 100].map(n => S(`ember/streak-${n}`, 112, { kind: 'ember', level: n, px: 768, margin: 0.9 })),
  S('win/word-hunt-key', 160, { kind: 'winKey', margin: 0.9 }),
  S('podium/podium', 200, { kind: 'podium', margin: 0.92, dir: [0, 0.22, 1] }),
  S('podium/hall-of-fame-plaque', 200, { kind: 'plaque', margin: 0.9 }),
  S('cover/word-hunt', 180, { kind: 'coverHunt', margin: 0.9 }),
  S('cover/word-charge', 180, { kind: 'coverCharge', margin: 0.92 }),
  S('cover/last-word', 180, { kind: 'coverLast', margin: 0.9 }),
  S('empty/all-caught-up', 160, { kind: 'emptyBooks', px: 768 }),
  S('empty/nothing-due', 160, { kind: 'emptyHourglass', px: 768 }),
  S('empty/offline', 160, { kind: 'emptyArmillary', px: 768 }),
  S('empty/error', 160, { kind: 'emptyCoin', px: 768 }),
  S('empty/no-results', 160, { kind: 'emptyTray', px: 768, dir: [0, 0.55, 1] }),
  S('empty/locked', 160, { kind: 'emptyLock', px: 768 }),
];
