# 3D materials mapped to lx tokens (direction 3D-AD1, Brass & ink)

Every material below comes from a token in `src/app/globals.css`. Colours in the render are the token hue, darkened or lightened so the *lit* result matches the token (metal reflects the studio, so a metal's base colour is a few steps off its token). Crimson (`--color-lx-accent-red`) appears nowhere in the set except, at most, a small play accent that is not used in this round. No candy gradients, no neon, no pure-white fields.

| Material | Used for | Base colour (render) | Params | lx token it answers to |
|---|---|---|---|---|
| Brass (gold tier) | long-term badge rims, seal gold grade, laurel and glyph relief, hero trims | `0xC79C45` rim, `0xE5BF6C` relief | metalness 1, roughness 0.28 (rim), 0.22 (relief) | `--color-lx-accent-gold` `#D9A441` (light theme `#8C6302` is for text, not renders) |
| Pewter (silver tier) | mid-term badge rims, second place, seal silver grade | `0xB3B0AA` rim, `0xDEDBD4` relief | metalness 1, roughness 0.30 | `--color-lx-accent-silver` `#A9A6A0` |
| Bronze (bronze tier) | short-term badge rims, third place, seal bronze grade | `0xA56F43` rim, `0xCF9460` relief | metalness 1, roughness 0.34 | `--color-lx-accent-bronze` `#B98352` |
| Obsidian | the 4 ultimate badges, Last Word cover | `0x15110F` body, relief stays brass | metalness 0.25, roughness 0.12, clearcoat 1; relief carries a faint ember emissive (0.22) | `--color-lx-base` `#0E0E0D` (body), gold token (relief), `--color-lx-warning` `#DD9653` hue for the ember |
| Ink enamel | the field inside every rim, dark leather | `0x1A1714` (silver `0x17191B`, bronze `0x1E1612`) | roughness 0.2, clearcoat 1 | `--color-lx-surface` `#191817` and `--color-lx-base` |
| Matte graphite (locked) | every locked badge | `0x3C3A37` body, `0x66625C` relief | metalness 0, roughness 0.88 | `--color-lx-text-disabled` `#6B6863` (relief), `--color-lx-border` `#33322F` (body) |
| Ivory paper | page block of the book, tags | `0xE9DFCB` | roughness 0.9 | `--color-lx-text-primary` `#EDEBE6`, warmed |
| Gilt edge | book fore-edge and top | `0xC79B4B` with fine grain streaks | metalness 0.9, roughness 0.35 | gold token |
| Cloth ribbon | seal tails, bookmark | `0x2A1F18` with weave bump | roughness 0.9, sheen 0.7 (`0xB89A63`), env 0.3 | `--color-lx-elevated` `#242321`, gold sheen |
| Success inlay | correct, got it, pass icons | `0x67BE84` | metalness 0.5, roughness 0.3, emissive 0.12 | `--color-lx-success` `#67BE84` |
| Warning inlay | unsure, timer-urgent, overdue | `0xDD9653` | same | `--color-lx-warning` `#DD9653` |
| Danger inlay | missed, incorrect, danger zone | `0xF2787F` | same | `--color-lx-danger` `#F2787F` (a muted rose, not the old `#E63946`) |
| Study inlay | review, study, spaced repetition | `0x86A8D2` | same | `--color-lx-study` / `--color-lx-mastery-familiar` `#86A8D2` |
| Strong inlay | mastery stages | `0x5FB9B9` | same | `--color-lx-mastery-strong` `#5FB9B9` |
| Ember (flame) | streak embers, Last Word glow | `0xC2410C` outer, `0xF59E0B` mid, `0xFDE68A` core, unlit (`toneMapped: false`) | alpha 0.8, layered, glow sprite | `--color-lx-mastery-learning` `#D1815F` and warning token, warmed; never red |

## Lighting (shared by every asset)
- Studio: RoomEnvironment (intensity 0.85), warm key (3 o'clock high left), cool low fill, warm rim from behind. ACES filmic tone mapping.
- Transparent background; no baked shadows except a soft contact shadow under things that stand (book, podium, covers).
- Every asset is checked on `--color-lx-base` (dark) and `#F6F5F2` (light theme base).

## Not used on purpose
- Porcelain white fields (AD2): glare on the dark base.
- Black glass bodies (AD3) for common badges: disappear at 48 px. Kept only for the 4 ultimate badges, where a rare, quieter object is the point.
- Red enamel: reserved for play, not used in this stage.
