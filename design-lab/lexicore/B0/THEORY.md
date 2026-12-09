# B0 round 2 · Colour theory behind the options

Each line says how strong its evidence is: **Research** (peer-reviewed, with any replication problems noted), **Guideline** (accessibility standard or platform guidance) or **Convention** (design rule of thumb, no hard evidence).

| # | Idea | Evidence | What it means for LexiCore |
|---|---|---|---|
| T1 | **Isolation (Von Restorff) effect:** the one item that differs from its surroundings gets noticed and remembered (Von Restorff, 1933) | Research, robust | Red only works as a signal when it's rare. If there are 10 red things on a screen, none of them stands out. This is why red is limited to the CTA and errors |
| T2 | **Red in achievement settings:** seeing red before a test lowered scores and raised avoidance (Elliot et al., 2007). Red helped detail tasks, blue helped creative ones (Mehta & Zhu, 2009) | Research, **mixed**: large replications found little or no red effect on test scores (e.g. Gnambs, Appel & Kaspar, 2015) | Treat it as a caution, not a law. Don't wash study screens in red. Red on an error is still fine: it means "check this" |
| T3 | **Colour and brand personality:** red reads as exciting, blue as competent and trustworthy (Labrecque & Milne, 2012) | Research (consumer studies, US samples) | Crimson = energetic and bold. Ink blue = calm and credible. Earth tones = warm and grounded. This is the accent-colour choice |
| T4 | **Culture (Bangladesh):** red and green are the national flag colours. Red is festive (weddings, Pohela Boishakh) as well as a warning; green reads as positive and growth | Convention / cultural | A red CTA isn't culturally negative here, and green for "correct" reads well. A green CTA would compete with "correct" |
| T5 | **Saturated colour glows on dark backgrounds** (Helmholtz–Kohlrausch effect): it looks brighter than its measured luminance | Research (perception). Material dark-theme guidance agrees | Desaturate accents on near-black. B0 lowered chroma by 15–50% for this reason |
| T6 | **Warm vs cool neutrals:** warm greys read as paper, books and warmth; cool greys read as tech and precision | Convention | PRODUCT.md says "scholarly, warm", which favours warm or sepia. Graphite or inkwell would feel more like a tool |
| T7 | **Colour-vision deficiency:** roughly 1 in 12–25 men can't reliably tell red from green | Research (prevalence varies by population) | Correct and wrong must never rely on red vs green alone. LexiCore already pairs them with ✓/✕. F4 goes further, using the Okabe–Ito (2008) blue/orange set |
| T8 | **60-30-10 proportion:** 60% dominant neutral, 30% secondary, 10% accent | Convention | LexiCore is closer to 90-9-1 after B0, which suits an Operate-mode study app |
| T9 | **Contrast:** 4.5:1 for text, 3:1 for UI edges (WCAG 2.2 AA) | Guideline | Every option on the sheet was measured. Failures are marked on the tile |

## How each sheet row maps

- **Neutrals N1–N5** test T6 (temperature) under T5 (dark-mode rules). The accent is crimson in all of them, so only the neutral changes.
- **Accents A1–A6** test T3 and T4. Each tile notes the meaning it would clash with (one colour, one meaning).
- **Feedback F1–F4** test T1, T5 and T7: muted earth, jewel tones, mono-plus-one, and colour-blind safe.
