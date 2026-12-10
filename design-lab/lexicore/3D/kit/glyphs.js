// Glyph library: each glyph is drawn by hand on a 100x100 box (white = raised, cut() = recessed).
// Strokes are kept >= 6 units so every glyph reads at 48 px. Opts: o.n (number/text), o.lvl (0..1 fill level).
const TAU = Math.PI * 2;
const flame = (u, s = 1, cx = 50, cy = 50) => {
  u.D(`M${cx} ${cy - 36 * s} C${cx + 8 * s} ${cy - 22 * s} ${cx + 24 * s} ${cy - 12 * s} ${cx + 24 * s} ${cy + 8 * s} C${cx + 24 * s} ${cy + 23 * s} ${cx + 13 * s} ${cy + 34 * s} ${cx} ${cy + 34 * s} C${cx - 13 * s} ${cy + 34 * s} ${cx - 24 * s} ${cy + 23 * s} ${cx - 24 * s} ${cy + 8 * s} C${cx - 24 * s} ${cy - 1 * s} ${cx - 19 * s} ${cy - 7 * s} ${cx - 14 * s} ${cy - 12 * s} C${cx - 13 * s} ${cy - 4 * s} ${cx - 9 * s} ${cy} ${cx - 5 * s} ${cy} C${cx - 8 * s} ${cy - 12 * s} ${cx - 6 * s} ${cy - 25 * s} ${cx} ${cy - 36 * s}Z`);
  u.cut(() => u.D(`M${cx} ${cy + 2 * s} C${cx + 6 * s} ${cy + 10 * s} ${cx + 10 * s} ${cy + 14 * s} ${cx + 10 * s} ${cy + 20 * s} C${cx + 10 * s} ${cy + 27 * s} ${cx + 5 * s} ${cy + 30 * s} ${cx} ${cy + 30 * s} C${cx - 5 * s} ${cy + 30 * s} ${cx - 10 * s} ${cy + 27 * s} ${cx - 10 * s} ${cy + 20 * s} C${cx - 10 * s} ${cy + 14 * s} ${cx - 4 * s} ${cy + 10 * s} ${cx} ${cy + 2 * s}Z`));
};
const check = (u, w = 12, x = 0, y = 0, s = 1) => u.L(w, 50 + (-24 + x) * s, 52 + y * s, 50 + (-8 + x) * s, 68 + y * s - 0 * s, 50 + (24 + x) * s, 34 + y * s);
const cross = (u, w = 12, r = 22) => { u.L(w, 50 - r, 50 - r, 50 + r, 50 + r); u.L(w, 50 + r, 50 - r, 50 - r, 50 + r); };
const crown = (u, y = 0) => {
  u.P(16, 70 + y, 12, 32 + y, 32, 48 + y, 50, 22 + y, 68, 48 + y, 88, 32 + y, 84, 70 + y); u.R(16, 74 + y, 68, 11, 4);
  u.c(12, 30 + y, 5); u.c(50, 20 + y, 5.5); u.c(88, 30 + y, 5);
  u.cut(() => { u.c(50, 56 + y, 4.5); u.c(33, 60 + y, 3); u.c(67, 60 + y, 3); });
};
const bars = (u) => { u.R(18, 56, 16, 28, 3); u.R(42, 40, 16, 44, 3); u.R(66, 22, 16, 62, 3); };
const watch = (u, hand = true) => {
  u.C(50, 57, 28, 8); u.R(42, 12, 16, 9, 3); u.L(7, 50, 21, 50, 29);
  u.L(7, 74, 28, 80, 22);
  if (hand) { u.L(8, 50, 57, 50, 40); u.L(7, 50, 57, 62, 64); }
};
const mag = (u, cx = 42, cy = 42) => { u.C(cx, cy, 24, 9); u.L(11, cx + 18, cy + 18, 84, 84); };
const lock = (u, open = false) => {
  u.R(26, 46, 48, 38, 7); u.Ds(open ? 'M36 46 V32 A14 14 0 0 1 64 32' : 'M36 46 V36 A14 14 0 0 1 64 36 V46', 9);
  u.cut(() => { u.c(50, 62, 6); u.R(47.5, 64, 5, 12, 2); });
};
const cog = (u, teeth = 8) => {
  for (let i = 0; i < teeth; i++) u.rot(50, 50, i * TAU / teeth, () => u.R(44, 12, 12, 20, 2));
  u.C(50, 50, 24, 12);
  u.cut(() => u.c(50, 50, 9));
};
const speaker = (u) => { u.P(14, 40, 32, 40, 52, 22, 52, 78, 32, 60, 14, 60); u.A(54, 50, 20, -0.9, 0.9, 7); u.A(54, 50, 34, -0.9, 0.9, 7); };
const bolt = (u, s = 1) => u.P(...[[58, 8], [26, 54], [45, 54], [38, 92], [74, 40], [53, 40]].flat().map((v, i) => 50 + (v - 50) * s));
const dots4 = (u) => { u.c(31, 31, 11); u.c(31, 69, 11); u.c(69, 31, 11); u.c(69, 69, 11); };
const calendar = (u, label) => {
  u.Rs(20, 24, 60, 56, 8, 7); u.R(20, 24, 60, 17, 7); u.L(8, 34, 15, 34, 30); u.L(8, 66, 15, 66, 30);
  if (label != null) u.T(String(label), 50, 62, label.length > 1 ? 30 : 36, 'Cormorant', 700);
  else { u.c(36, 56, 4.5); u.c(50, 56, 4.5); u.c(64, 56, 4.5); u.c(36, 69, 4.5); u.c(50, 69, 4.5); }
};
const hourglass = (u, sand = true) => {
  u.R(24, 12, 52, 8, 3); u.R(24, 80, 52, 8, 3);
  u.P(30, 22, 70, 22, 54, 50, 70, 78, 30, 78, 46, 50);
  u.cut(() => { u.P(38, 27, 62, 27, 50, 44); if (sand) u.P(50, 58, 64, 74, 36, 74); });
};
const book = (u, y = 0) => {
  u.D(`M50 ${28 + y} C40 ${22 + y} 26 ${22 + y} 14 ${26 + y} L14 ${72 + y} C26 ${68 + y} 40 ${68 + y} 50 ${75 + y}Z`);
  u.D(`M50 ${28 + y} C60 ${22 + y} 74 ${22 + y} 86 ${26 + y} L86 ${72 + y} C74 ${68 + y} 60 ${68 + y} 50 ${75 + y}Z`);
};
const gem = (u) => {
  u.P(26, 36, 38, 20, 62, 20, 74, 36, 50, 82);
  u.cut(() => { u.L(3.5, 26, 36, 74, 36); u.L(3.5, 38, 20, 46, 36, 50, 82, 54, 36, 62, 20); });
};
const pin = (u) => { u.c(50, 38, 20); u.P(34, 50, 66, 50, 50, 84); u.cut(() => u.c(50, 38, 8)); };
const star = (u, s = 1, y = 0) => u.star(50, 53 + y, 36 * s, 15 * s, 5);
const medal = (u, n) => {
  u.P(30, 10, 44, 10, 56, 38, 42, 42); u.P(70, 10, 56, 10, 44, 38, 58, 42);
  u.C(50, 62, 22, 9); if (n) u.T(String(n), 50, 63, 34, 'Cormorant', 700); else u.star(50, 63, 11, 5, 5);
};
const arrowsCycle = (u, r = 26) => { u.arrowArc(50, 50, r, 0.35, 2.85, 9); u.arrowArc(50, 50, r, 3.5, 6.0, 9); };
const orbit = (u, n = 3) => { u.C(50, 50, 32, 6); for (let i = 0; i < n; i++) { const a = -1.2 + i * 2.1; u.c(50 + Math.cos(a) * 32, 50 + Math.sin(a) * 32, 8.5); } u.c(50, 50, 11); };
const pencilLines = (u) => { u.Rs(24, 14, 52, 72, 7, 7); u.L(6, 36, 36, 64, 36); u.L(6, 36, 52, 64, 52); u.L(6, 36, 68, 52, 68); };

const chargeN = (u, o) => {
  const L = o.lvl;
  for (let i = 0; i < 8; i++) { const a0 = -Math.PI / 2 + i * Math.PI / 4 + 0.1, a1 = a0 + Math.PI / 4 - 0.2; u.A(50, 50, 40, a0, a1, i < L ? 10 : 3.5); }
  const pts = [[58, 8], [26, 54], [45, 54], [38, 92], [74, 40], [53, 40]].map(([x, y]) => [50 + (x - 50) * 0.58, 50 + (y - 50) * 0.58]);
  if (L > 0) u.P(...pts.flat()); else { u.L(5, ...pts.flat(), pts[0][0], pts[0][1]); }
};
export const GLYPHS = {
  charge: chargeN,
  flameN: (u, o) => { flame(u, 0.7, 50, 38); u.T(String(o.n), 50, 80, 36, 'Cormorant', 700); },
  cycle: (u) => arrowsCycle(u),
  cal: (u, o) => calendar(u, o.n),
  exam: (u) => pencilLines(u),
  // ---- badge / achievement
  first_step: (u) => { u.P(14, 82, 14, 68, 34, 68, 34, 54, 54, 54, 54, 40, 74, 40, 74, 26, 90, 26, 90, 82); u.star(78, 14, 8, 3.4, 5); },
  quiz_starter: (u) => { u.Rs(22, 18, 56, 64, 8, 7); u.T('?', 50, 54, 66, 'Cormorant', 700); },
  on_a_roll: (u) => { flame(u, 0.82, 50, 44); u.T('3', 50, 78, 30, 'Cormorant', 700); },
  perfectionist: (u) => { u.C(50, 50, 33, 7); u.C(50, 50, 17, 7); u.c(50, 50, 5.5); },
  week_warrior: (u) => { for (const a of [0.78, -0.78]) u.rot(50, 50, a, () => { u.P(45.5, 18, 54.5, 18, 50, 8); u.R(45.5, 17, 9, 46, 1.5); u.R(35, 62, 30, 7, 3); u.R(47, 69, 6, 14, 2); u.c(50, 87, 5); }); },
  sharp_shooter: (u) => { u.C(50, 50, 27, 7); u.L(7, 50, 10, 50, 32); u.L(7, 50, 68, 50, 90); u.L(7, 10, 50, 32, 50); u.L(7, 68, 50, 90, 50); u.c(50, 50, 6); },
  unit_slayer: (u) => bolt(u, 1.0),
  analogy_apprentice: (u) => dots4(u),
  halfway_there: (u) => { u.C(50, 50, 36, 7); u.D('M50 28 A22 22 0 0 0 50 72Z'); u.L(6, 50, 8, 50, 20); },
  streak_keeper: (u) => calendar(u, '14'),
  review_regular: (u) => arrowsCycle(u),
  speed_demon: (u) => { watch(u, false); bolt(u, 0.42); },
  leaderboard_climber: (u) => { bars(u); u.L(7, 14, 40, 40, 22, 58, 28); u.head(84, 8, 0.2, 10); },
  vocab_explorer: (u) => { u.C(50, 50, 36, 6); u.P(50, 14, 58, 50, 50, 86, 42, 50); u.P(14, 50, 50, 42, 86, 50, 50, 58); u.cut(() => u.c(50, 50, 5)); },
  vocab_game_explorer: (u) => mag(u),
  the_800_club: (u) => u.T('800', 50, 54, 52, 'Cormorant', 700),
  analogy_master: (u) => { dots4(u); u.star(50, 12, 8, 3.4, 5); },
  unit_conqueror: (u) => { u.P(10, 84, 38, 38, 54, 60, 64, 46, 90, 84); u.L(5, 38, 38, 38, 12); u.P(38, 12, 62, 19, 38, 27); },
  review_legend: (u) => { arrowsCycle(u, 31); u.star(50, 52, 13, 5.6, 5); },
  completionist: (u) => check(u, 14),
  leaderboard_legend: (u) => crown(u),
  vocab_game_builder: (u) => { u.R(14, 62, 34, 22, 4); u.R(52, 62, 34, 22, 4); u.R(33, 38, 34, 22, 4); u.R(33, 14, 34, 22, 4); u.cut(() => { u.T('A', 50, 49, 20, 'Cormorant', 700); }); },
  vocab_game_master: (u) => { mag(u, 40, 40); u.star(40, 40, 12, 5, 5); },
  question_machine: (u) => { cog(u, 10); u.T('?', 50, 51, 28, 'Cormorant', 700); },
  flawless_run: (u) => gem(u),
  word_sovereign: (u) => { crown(u, 2); },
  immortal: (u) => u.Ds('M50 50 C40 28 14 28 14 50 C14 72 40 72 50 50 C60 28 86 28 86 50 C86 72 60 72 50 50Z', 10),
  // ---- generic
  flame: (u) => flame(u, 1),
  check: (u) => check(u, 14),
  cross: (u) => cross(u, 14),
  question: (u) => u.T('?', 50, 52, 80, 'Cormorant', 700),
  bang: (u) => { u.L(14, 50, 20, 50, 56); u.c(50, 78, 8); },
  star: (u) => star(u),
  starLaurel: (u) => star(u, 0.85, 0),
  checkStars: (u) => { check(u, 12, 0, 6, 0.9); u.star(26, 22, 8, 3.4, 5); u.star(74, 22, 8, 3.4, 5); u.star(50, 10, 8, 3.4, 5); },
  checkRing: (u) => { u.C(50, 50, 34, 7); check(u, 10, 0, 0, 0.78); },
  bolt: (u) => bolt(u),
  book: (u) => { book(u); u.cut(() => u.L(2.5, 50, 30, 50, 74)); },
  crown: (u) => crown(u),
  trophy: (u) => { u.D('M28 14 H72 V42 C72 58 62 66 50 66 C38 66 28 58 28 42Z'); u.Ds('M28 24 H16 C16 40 22 48 31 50', 6); u.Ds('M72 24 H84 C84 40 78 48 69 50', 6); u.R(44, 66, 12, 12); u.R(30, 78, 40, 9, 3); },
  stopwatch: (u) => watch(u),
  stopwatchBolt: (u) => { watch(u, false); bolt(u, 0.42); },
  clock: (u) => { u.C(50, 50, 33, 8); u.L(7, 50, 50, 50, 28); u.L(7, 50, 50, 68, 58); },
  clockBang: (u) => { u.C(50, 50, 36, 8); u.L(9, 50, 28, 50, 52); u.c(50, 70, 5.5); },
  clockBack: (u) => { u.arrowArc(50, 50, 33, -2.2, -5.4, 8, 14); u.L(7, 50, 50, 50, 30); u.L(7, 50, 50, 64, 58); },
  hourglass: (u) => hourglass(u),
  mag: (u) => mag(u),
  magQ: (u) => { mag(u, 42, 42); u.T('?', 42, 44, 34, 'Cormorant', 700); },
  lock: (u) => lock(u), unlock: (u) => lock(u, true),
  key: (u) => { u.C(30, 50, 15, 9); u.L(9, 44, 50, 88, 50); u.L(8, 70, 50, 70, 66); u.L(8, 82, 50, 82, 62); },
  speaker, cog: (u) => cog(u, 8),
  user: (u) => { u.c(50, 34, 17); u.D('M20 86 C20 62 34 54 50 54 C66 54 80 62 80 86Z'); },
  moon: (u) => u.D('M62 14 A38 38 0 1 0 86 64 A30 30 0 0 1 62 14Z'),
  warn: (u) => { u.D('M50 14 L90 82 L10 82Z'); u.cut(() => { u.L(9, 50, 38, 50, 58); u.c(50, 71, 5); }); },
  signout: (u) => { u.Ds('M42 18 H22 V82 H42', 8); u.L(8, 38, 50, 78, 50); u.head(88, 50, 0, 15); },
  bars: (u) => { bars(u); u.L(5, 12, 90, 88, 90); },
  medal: (u) => medal(u),
  cardStack: (u) => { u.Rs(30, 14, 52, 66, 8, 6); u.R(16, 28, 52, 66, 8); u.cut(() => check(u, 8, -16, 14, 0.5)); },
  flashFlow: (u) => { u.Rs(14, 26, 38, 50, 6, 6); u.Rs(48, 26, 38, 50, 6, 6); u.arrowArc(50, 16, 20, Math.PI * 1.15, Math.PI * 1.85, 6, 11); },
  stairs: (u) => { u.P(14, 84, 14, 70, 34, 70, 34, 54, 54, 54, 54, 38, 74, 38, 74, 22, 90, 22, 90, 84); },
  stairsStars: (u) => { u.R(14, 62, 16, 22, 3); u.R(34, 48, 16, 36, 3); u.R(54, 34, 16, 50, 3); u.R(74, 20, 16, 64, 3); u.star(82, 11, 7, 3, 5); },
  pointsCoin: (u) => { u.C(50, 50, 34, 8); u.star(50, 51, 17, 7, 5); },
  checklist: (u) => { for (const y of [24, 50, 76]) { u.Rs(14, y - 9, 18, 18, 4, 5); u.L(7, 42, y, 86, y); } check(u, 5, -26, 0, 0.0); u.L(5, 17, 25, 22, 29, 30, 18); },
  spaced: (u) => orbit(u),
  flameRing: (u) => { u.C(50, 50, 38, 6); flame(u, 0.58, 50, 52); },
  recallPulse: (u) => { u.C(50, 50, 38, 6); u.C(50, 50, 24, 6); u.c(50, 50, 9); },
  mastery: (u) => { u.R(16, 62, 14, 24, 3); u.R(34, 46, 14, 40, 3); u.R(52, 30, 14, 56, 3); u.R(70, 14, 14, 72, 3); },
  folder: (u) => { u.D('M12 26 Q12 20 18 20 H38 L46 30 H82 Q88 30 88 36 V76 Q88 82 82 82 H18 Q12 82 12 76Z'); u.cut(() => u.L(3.5, 12, 42, 88, 42)); },
  tag: (u) => { u.D('M14 14 H52 L88 50 L50 88 L14 52Z'); u.cut(() => u.c(32, 32, 7)); },
  list: (u) => { for (const y of [26, 50, 74]) { u.c(18, y, 6); u.L(8, 34, y, 86, y); } },
  ringEmpty: (u) => u.C(50, 50, 28, 9),
  dotSolid: (u) => { u.C(50, 50, 33, 6); u.c(50, 50, 18); },
  play: (u) => u.P(32, 16, 32, 84, 84, 50),
  download: (u) => { u.L(11, 50, 14, 50, 56); u.head(50, 66, Math.PI / 2, 22); u.Ds('M16 66 V84 H84 V66', 9); },
  sparkle: (u) => { u.D('M50 8 C53 34 66 47 92 50 C66 53 53 66 50 92 C47 66 34 53 8 50 C34 47 47 34 50 8Z'); },
  flag: (u) => { u.L(8, 28, 12, 28, 90); u.D('M32 16 H84 L70 34 L84 52 H32Z'); },
  mountain: (u) => { u.P(8, 84, 38, 36, 54, 60, 66, 44, 92, 84); u.L(5, 38, 36, 38, 10); u.P(38, 10, 62, 17, 38, 25); },
  laurelHead: (u) => crown(u),
  chargeBolt: (u, o) => { bolt(u, 0.82); },
  chain: (u) => { u.Rs(8, 30, 50, 40, 20, 9); u.Rs(42, 30, 50, 40, 20, 9); },
  numeral: (u, o) => u.T(String(o.n), 50, 55, 78, 'Cormorant', 700),
  plus: (u) => { u.L(13, 50, 22, 50, 78); u.L(13, 22, 50, 78, 50); },
  sun: (u) => { u.c(50, 50, 18); for (let i = 0; i < 8; i++) u.rot(50, 50, i * TAU / 8, () => u.R(46, 10, 8, 16, 3)); },
  shield: (u) => { u.D('M50 12 L84 24 V50 C84 70 68 82 50 90 C32 82 16 70 16 50 V24Z'); u.cut(() => check(u, 8, 0, 0, 0.7)); },
  emblemA: (u) => u.T('A', 50, 56, 78, 'Cormorant', 700),
  L: (u) => u.T('L', 50, 56, 82, 'Cormorant', 700),
  pulseHeart: (u) => u.C(50, 50, 30, 8),
  hint: (u) => { u.c(50, 38, 20); u.R(40, 62, 20, 9, 3); u.R(43, 74, 14, 7, 3); },
};
