// 3D-1: all 27 badges, each with its own emblem, rim and detail. Locked twin for each.
const B = (id, tier, rim, glyph, deco, extra = {}) => ({ id, tier, rim, glyph, deco, ...extra });
const defs = [
  B('first_step', 'bronze', 'round', 'first_step', 'beads'),
  B('quiz_starter', 'bronze', 'round', 'quiz_starter', 'ticks'),
  B('on_a_roll', 'bronze', 'scallop', 'on_a_roll', 'none', { gs: 0.95 }),
  B('perfectionist', 'bronze', 'round', 'perfectionist', 'laurel', { gs: 0.78 }),
  B('week_warrior', 'silver', 'shield', 'week_warrior', 'none'),
  B('sharp_shooter', 'silver', 'round', 'sharp_shooter', 'ticks'),
  B('unit_slayer', 'silver', 'hex', 'unit_slayer', 'none'),
  B('analogy_apprentice', 'silver', 'round', 'analogy_apprentice', 'beads'),
  B('halfway_there', 'silver', 'round', 'halfway_there', 'ticks'),
  B('streak_keeper', 'silver', 'hex', 'streak_keeper', 'none'),
  B('review_regular', 'silver', 'round', 'review_regular', 'beads'),
  B('speed_demon', 'silver', 'hex', 'speed_demon', 'ticks'),
  B('leaderboard_climber', 'silver', 'shield', 'leaderboard_climber', 'none'),
  B('vocab_explorer', 'silver', 'round', 'vocab_explorer', 'ticks'),
  B('vocab_game_explorer', 'silver', 'scallop', 'vocab_game_explorer', 'none'),
  B('the_800_club', 'gold', 'scallopL', 'the_800_club', 'none'),
  B('analogy_master', 'gold', 'hex', 'analogy_master', 'beads'),
  B('unit_conqueror', 'gold', 'shield', 'unit_conqueror', 'none'),
  B('review_legend', 'gold', 'scallop', 'review_legend', 'beads'),
  B('completionist', 'gold', 'scallop', 'completionist', 'beads'),
  B('leaderboard_legend', 'gold', 'round', 'leaderboard_legend', 'laurel'),
  B('vocab_game_builder', 'gold', 'shield', 'vocab_game_builder', 'none'),
  B('vocab_game_master', 'gold', 'round', 'vocab_game_master', 'laurel'),
  B('question_machine', 'obsidian', 'hex', 'question_machine', 'ticks'),
  B('flawless_run', 'obsidian', 'diamond', 'flawless_run', 'none'),
  B('word_sovereign', 'obsidian', 'scallopL', 'word_sovereign', 'laurel', { gs: 0.62, gy: 2 }),
  B('immortal', 'obsidian', 'round', 'immortal', 'ticks'),
];
const out = [];
for (const d of defs) {
  const { id, ...spec } = d;
  out.push({ name: `badge/${id}`, base: 96, spec: { kind: 'badge', ...spec } });
  out.push({ name: `badge/${id}-locked`, base: 96, spec: { kind: 'badge', ...spec, tier: 'locked' } });
}
module.exports = out;
