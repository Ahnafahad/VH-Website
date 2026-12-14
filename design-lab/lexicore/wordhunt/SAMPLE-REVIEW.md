# Word Hunt sample review: 2027-01-02 to 2027-01-08 (rounds-d, first 7 of 89)

## Word-selection method

- Source: the LexiCore word bank export in the repo (`.claude/scratch/vocab-alt-defs/batch-*-input.json`: id, POS, definition, synonyms) plus `scripts/data/vocab-connotations.json` for tone. Unit/theme are INFERRED locally from word-id ranges around words already used in rounds a/b/c, so they must be confirmed against the DB (the seed script only matches on the word itself).
- Excluded: all 167 words in rounds a/b/c, and close family or near-synonym clashes with them (e.g. Evanescent vs Ephemeral, Mitigate for this batch because Assuage and Palliate are already used).
- Chosen for: a rich set of near-miss neighbours (the relatedGuesses), varied unit, theme, part of speech and tone; mostly mid difficulty, Peremptory and Ostensible harder.
- Seed script change needed for rounds-d: in `scripts/seed-game-rounds.mjs` set `LAST_DATE = '2027-03-31'` (once all 89 are written) and change the loop `['a','b','c']` to `['a','b','c','d']`. Not edited. Seeding the 7-round sample alone would fail the continuity check unless LAST_DATE is temporarily '2027-01-08'.

## The 7 sample rounds

### 2027-01-02: Proliferate  (Verb, neutral)
Unit / theme: Ubiquity, Causation & Consequences / Ubiquity, Proliferation & Excess  |  Topic shown: Rapid spread  |  Letters: 11

Definition: To increase rapidly in number or amount, spreading quickly and widely.

Clues in play order (wrong guess count that unlocks them):
1. (after 1 wrong) The hidden word is not about one thing simply getting bigger — it is about the NUMBER of things shooting up, one becoming many.
2. (after 2) A fast increase in how many there are; More and more copies or examples keep appearing; Often faster than anyone planned or expected; Used for shops, apps, rumours, weeds, and rules alike
3. (after 3) Note: Unlike a word for growing stronger or more successful, the hidden word is about multiplication — the count keeps climbing until the thing seems to be everywhere.
   Context: Within a few years of the first coaching centre opening on Rafiq's street, so many rivals began to ________ that he counted eleven on a single block.
4. (after 4) First letter P. A related word is "multiply."
5. (after 5) Choices: Proliferate, Prosper, Prolong

Related guesses:
- multiply: "Multiply" is the plain, everyday word for increasing in number; the hidden word is more formal and suggests rapid, widespread, often unchecked spreading.
- spread: "Spread" is about covering more ground or reaching more people; the hidden word is specifically about the number of things growing.
- flourish: "Flourish" means to do well and thrive; the hidden word says nothing about health or success, only that the numbers rise fast.
- burgeon: "Burgeon" means to grow and develop rapidly and often healthily; the hidden word focuses on the count of things multiplying.
- expand: "Expand" means to become larger in size or scope; the hidden word means there are many more separate things, not one bigger thing.

Model sentence: Mobile banking apps have proliferated across Bangladesh, and now almost every small shop displays a payment QR code at the counter.

Fail explanation: The hidden word was "proliferate" — to increase rapidly in number, spreading widely. Your guesses probably described growth or spreading in general; "proliferate" is specifically about one thing turning into many, and fast.

### 2027-01-03: Rapacious  (Adjective, negative)
Unit / theme: Wealth, Greed & Deprivation / Greed, Poverty & Material Extremes  |  Topic shown: Greed in action  |  Letters: 9

Definition: Aggressively greedy and grasping, determined to take as much money or property as possible, whoever suffers for it.

Clues in play order (wrong guess count that unlocks them):
1. (after 1 wrong) The hidden word is not about wanting a lot in a quiet or harmless way — it describes greed that actively GRABS and takes, with no concern for who loses.
2. (after 2) Greed that is aggressive, not passive; Seizes or extracts as much as possible; Little concern for fairness or the harm to others; Often used for landlords, lenders, and conquerors
3. (after 3) Note: Unlike a word for simply loving money or hoarding it, the hidden word is greed in motion — forceful, grasping, like an animal that seizes whatever it can reach.
   Context: Rafiq's uncle lost his shop to a ________ landlord who tripled the rent every year and evicted anyone who fell behind.
4. (after 4) First letter R. A related word is "predatory."
5. (after 5) Choices: Rapacious, Rambunctious, Rancorous

Related guesses:
- greedy: "Greedy" is the general word for wanting too much; the hidden word adds forceful, aggressive grabbing at what belongs to others.
- avaricious: "Avaricious" describes an intense, often hoarding love of wealth; the hidden word stresses seizing and extracting it from other people.
- insatiable: "Insatiable" means never able to be satisfied; the hidden word is about how aggressively the person takes, not about never having enough.
- ruthless: "Ruthless" means showing no pity in pursuing any goal; the hidden word is specifically about greed for money or property.
- selfish: "Selfish" means putting your own interests first, which can be mild; the hidden word is far stronger and involves actively grabbing from others.

Model sentence: The rapacious company bought up every small farm in the district, then resold the land at three times the price.

Fail explanation: The hidden word was "rapacious" — aggressively greedy, grabbing as much as possible regardless of others. Your guesses probably described wanting a lot; "rapacious" is greed that actively seizes and takes.

### 2027-01-04: Catharsis  (Noun, positive)
Unit / theme: Apathy, Stagnation & Inward Shame / Nostalgia, Shame & Inward Emotion  |  Topic shown: Emotional release  |  Letters: 9

Definition: The release of strong, pent-up emotions, through crying, art, talking, or action, that leaves a person feeling relieved and renewed.

Clues in play order (wrong guess count that unlocks them):
1. (after 1 wrong) The hidden word is not the painful emotion itself, such as sadness or anger — it is the RELEASE of those feelings and the relief that follows.
2. (after 2) Strong feelings that have been building up; Let out through crying, writing, art, talking, or exertion; A feeling of lightness or relief afterwards; Often used for stories, music, and therapy
3. (after 3) Note: Unlike words for the pain or worry itself, the hidden word names the moment the pressure is let out — like opening a valve and suddenly feeling lighter.
   Context: Rafiq had kept his anger about the unfair result bottled up for weeks, so shouting it out across the empty cricket field was a real ________ for him.
4. (after 4) First letter C. A related word is "purge," in the sense of an emotional cleansing.
5. (after 5) Choices: Catharsis, Cataclysm, Catastrophe

Related guesses:
- relief: "Relief" is the general feeling of a worry lifting; the hidden word is the specific relief that comes from letting emotion out.
- release: "Release" is any letting go; the hidden word is the emotional release that cleanses and renews.
- closure: "Closure" is the sense that a matter is finished and settled; the hidden word is about letting feelings out, whether or not anything is resolved.
- outburst: "Outburst" is the sudden explosion of emotion itself; the hidden word is the relief and cleansing that can follow it.
- therapy: "Therapy" is a treatment that usually unfolds over time; the hidden word is a single moment of emotional release.

Model sentence: Writing a long letter to her late grandfather was a catharsis for Nila, and that night she slept peacefully for the first time in weeks.

Fail explanation: The hidden word was "catharsis" — the emotional release of built-up feelings, bringing relief. Your guesses probably named the feeling or the relief alone; "catharsis" is the act of letting the feeling out and being renewed by it.

### 2027-01-05: Peremptory  (Adjective, negative)
Unit / theme: Public Judgment, Flattery & Governance / Governance, Privilege & State Apparatus  |  Topic shown: Giving orders  |  Letters: 10

Definition: Insisting on immediate obedience in a brisk, commanding way that allows no discussion, question, or refusal.

Clues in play order (wrong guess count that unlocks them):
1. (after 1 wrong) The hidden word is not about who holds power — it describes the MANNER of a single command: brisk, final, and closed to questions.
2. (after 2) Demands immediate obedience; Leaves no room for discussion or reply; Often describes a tone, gesture, or order; Brisk and impatient, sometimes rude
3. (after 3) Note: Unlike words for a whole system of one-person rule, the hidden word fits a single moment — one sharp order or wave of the hand that ends the conversation.
   Context: The headmaster's ________ order to leave the hall left no room for questions, and the students filed out in silence.
4. (after 4) First letter P. A related word is "imperious."
5. (after 5) Choices: Peremptory, Pensive, Petulant

Related guesses:
- bossy: "Bossy" is the informal word for liking to give orders; the hidden word is more formal and stresses a command that demands instant, unquestioning obedience.
- abrupt: "Abrupt" means sudden or very short in speech; the hidden word adds the expectation that the order must be obeyed at once.
- imperious: "Imperious" describes a haughty, domineering personality; the hidden word focuses on the command itself leaving no room to refuse.
- authoritative: "Authoritative" suggests respect earned through knowledge or confidence; the hidden word demands obedience without inviting discussion.
- autocratic: "Autocratic" describes how power is held overall; the hidden word describes the manner of one particular command.
- curt: "Curt" means rudely brief in speech; the hidden word is about insisting on being obeyed immediately.

Model sentence: With a peremptory wave of his hand, the manager cut off the discussion and told the team to start work at once.

Fail explanation: The hidden word was "peremptory" — insisting on immediate obedience in a way that allows no discussion. Your guesses probably described rudeness or bossiness; "peremptory" is specifically a command that cannot be questioned or refused.

### 2027-01-06: Eclectic  (Adjective, positive)
Unit / theme: Illness, Action & Exceptional Figures / The Once-in-a-Generation Figure  |  Topic shown: Wide-ranging taste  |  Letters: 8

Definition: Drawing ideas, styles, or tastes from a wide range of different sources rather than following just one.

Clues in play order (wrong guess count that unlocks them):
1. (after 1 wrong) The hidden word is not about merely having a lot of something — it is about CHOOSING from many different sources or styles and combining them.
2. (after 2) Mixes ideas or tastes from many different sources; The variety is chosen, not accidental; Describes taste, collections, music, style, or teaching; Usually a compliment: wide-ranging and open-minded
3. (after 3) Note: Unlike a word for something simply mixed up, the hidden word suggests a thoughtful picker — someone who selects the best from many places instead of sticking to one tradition.
   Context: Rafiq's playlist was wonderfully ________: Bangla folk, jazz, old Hindi film songs, and a little electronic music, all in one evening.
4. (after 4) First letter E. A related word is "diverse."
5. (after 5) Choices: Eclectic, Eccentric, Ecstatic

Related guesses:
- diverse: "Diverse" describes a group containing many different kinds; the hidden word describes a person's taste or approach that picks from many kinds.
- varied: "Varied" just means of many kinds; the hidden word implies a deliberate choice to draw on different sources.
- versatile: "Versatile" means able to do many different things well; the hidden word is about drawing on many sources of style or ideas.
- miscellaneous: "Miscellaneous" describes a random jumble with no pattern; the hidden word suggests selection with taste.
- eccentric: "Eccentric" means oddly unconventional; the hidden word is wide-ranging, not strange.

Model sentence: Her eclectic taste in books, from Tagore's poetry to detective novels to physics textbooks, made her the most interesting member of the club.

Fail explanation: The hidden word was "eclectic" — drawing ideas or tastes from many different sources. Your guesses probably described variety in general; "eclectic" adds the idea of choosing the best from many places.

### 2027-01-07: Debacle  (Noun, negative)
Unit / theme: Limits, Measurement & Conflict / When Every Door Slams Shut  |  Topic shown: Public failure  |  Letters: 7

Definition: A sudden and complete failure or collapse, usually chaotic, embarrassing, and widely noticed.

Clues in play order (wrong guess count that unlocks them):
1. (after 1 wrong) The hidden word is not about a small slip-up — it describes a failure so complete and public that the whole plan falls apart.
2. (after 2) A total or near-total failure; Often sudden, chaotic, and embarrassing; Usually about an event, plan, or campaign; Others notice it and talk about it afterwards
3. (after 3) Note: Unlike a word for a terrible natural event or mass suffering, the hidden word is about the messy failure of something organised — a plan meant to go well that spectacularly did not.
   Context: The school fair was a complete ________: the sound system failed, rain flooded the stalls, and the chief guest never arrived.
4. (after 4) First letter D. A related word is "fiasco."
5. (after 5) Choices: Debacle, Debut, Debris

Related guesses:
- disaster: "Disaster" is broad and can mean a deadly or natural event; the hidden word is an embarrassing collapse of a plan or event.
- fiasco: "Fiasco" is very close, often comic and humiliating; the hidden word stresses a complete, chaotic collapse.
- catastrophe: "Catastrophe" implies huge-scale ruin or suffering; the hidden word need not involve lasting harm, just total failure.
- failure: "Failure" is the general word for not succeeding; the hidden word is a sudden, total and public failure.
- setback: "Setback" is a temporary difficulty you can recover from; the hidden word is a complete collapse.

Model sentence: The product launch turned into a debacle when the website crashed ten minutes after the offer went live.

Fail explanation: The hidden word was "debacle" — a sudden, complete, embarrassing failure. Your guesses probably described disaster or failure in general; "debacle" is the messy public collapse of something that was meant to work.

### 2027-01-08: Ostensible  (Adjective, neutral)
Unit / theme: Deception, Evasion & Honesty / Evasion, Ambiguity & Misdirection  |  Topic shown: Stated versus real reasons  |  Letters: 10

Definition: Appearing or stated to be true or real, though often not actually so; the reason given on the surface.

Clues in play order (wrong guess count that unlocks them):
1. (after 1 wrong) The hidden word is not simply 'false' — it describes what is OFFERED on the surface as the reason or purpose, which may or may not be the whole truth.
2. (after 2) Describes the stated or apparent reason or purpose; Hints that something else may be going on underneath; Used before nouns like reason, purpose, aim, or goal; Neither proven true nor proven false
3. (after 3) Note: Unlike a word for something proven untrue or deliberately fake, the hidden word only points at the face-value story: this is what they say it is.
   Context: The ________ purpose of the visit was to inspect the school, but everyone knew the officer had really come to meet the local candidate.
4. (after 4) First letter O. A related word is "apparent."
5. (after 5) Choices: Ostensible, Obsolete, Obstinate

Related guesses:
- apparent: "Apparent" can also mean plainly obvious; the hidden word specifically suggests the stated reason may hide the real one.
- alleged: "Alleged" is used for claims, usually of wrongdoing, that are not yet proven; the hidden word is about an official or surface purpose.
- purported: "Purported" means claimed to be so, with doubt; the hidden word focuses on the reason or purpose given on the surface.
- supposed: "Supposed" is the everyday word for believed or claimed; the hidden word is more formal and points to a presented reason.
- fake: "Fake" means deliberately false; the hidden word does not say the reason is false, only that it is the one shown.
- superficial: "Superficial" means shallow; the hidden word is about the stated surface reason, not about lack of depth.

Model sentence: Her ostensible reason for leaving early was a headache, though her friends suspected she simply wanted to avoid the quiz.

Fail explanation: The hidden word was "ostensible" — apparently or officially so, though the real reason may differ. Your guesses probably said false or claimed; "ostensible" only describes the reason shown on the surface.

## 82 candidate words for the remaining dates (2027-01-09 to 2027-03-31)

| # | Word | Unit / theme (inferred) | Why it is a good hunt |
|---|---|---|---|
| 1 | Coerce (verb) | Power, Hierarchy & Legitimacy / Authoritarian Rule & Coercion | force vs persuade vs compel; classic near-miss trio |
| 2 | Pacify (verb) | Power, Hierarchy & Legitimacy / Authoritarian Rule & Coercion | calm, appease, subdue: rich neighbours |
| 3 | Usurp (verb) | Power, Hierarchy & Legitimacy / Social Hierarchy & Class Distinction | seize power vs steal vs overthrow |
| 4 | Genteel (adjective) | Power, Hierarchy & Legitimacy / Social Hierarchy & Class Distinction | polite and refined vs snobbish |
| 5 | Coup (noun) | Power, Hierarchy & Legitimacy / Seizing & Legitimizing Power | sudden takeover vs revolution vs rebellion |
| 6 | Anarchy (noun) | Power, Hierarchy & Legitimacy / Seizing & Legitimizing Power | no government vs chaos vs freedom |
| 7 | Bastion (noun) | Power, Hierarchy & Legitimacy / Seizing & Legitimizing Power | stronghold vs fortress vs defender of an idea |
| 8 | Martyr (noun) | Dissent, Ideology & Conspiracy / Rebellion, Subversion & Sedition | dies for a cause vs victim vs hero |
| 9 | Polemic (noun) | Dissent, Ideology & Conspiracy / Ideology & Political Doctrine | attack in writing vs debate vs argument |
| 10 | Partisan (adjective) | Dissent, Ideology & Conspiracy / Ideology & Political Doctrine | loyal to a side vs biased vs supporter |
| 11 | Furtive (adjective) | Dissent, Ideology & Conspiracy / Secrecy, Conspiracy & Hidden Agendas | secretive manner vs sly vs shy |
| 12 | Covert (adjective) | Dissent, Ideology & Conspiracy / Secrecy, Conspiracy & Hidden Agendas | hidden operation vs private vs undercover |
| 13 | Machination (noun) | Dissent, Ideology & Conspiracy / Secrecy, Conspiracy & Hidden Agendas | scheming plot vs plan vs trick |
| 14 | Castigate (verb) | Public Judgment, Flattery & Governance / Stripped of Honors Before the Nation | harsh criticism vs scold vs punish |
| 15 | Flagrant (adjective) | Public Judgment, Flattery & Governance / Stripped of Honors Before the Nation | openly shocking vs obvious vs blatant |
| 16 | Ignominy (noun) | Public Judgment, Flattery & Governance / Stripped of Honors Before the Nation | public shame vs disgrace vs dishonour |
| 17 | Cajole (verb) | Public Judgment, Flattery & Governance / Stripped of Honors Before the Nation | coax with flattery vs persuade vs beg |
| 18 | Servile (adjective) | Public Judgment, Flattery & Governance / Sycophancy, Flattery & Servility | over-eager to obey vs polite vs humble |
| 19 | Glut (noun) | Wealth, Greed & Deprivation / Greed, Poverty & Material Extremes | oversupply vs abundance vs surplus |
| 20 | Insatiable (adjective) | Wealth, Greed & Deprivation / Greed, Poverty & Material Extremes | can never be satisfied vs hungry vs greedy |
| 21 | Mercenary (adjective) | Wealth, Greed & Deprivation / Greed, Poverty & Material Extremes | motivated only by money vs soldier vs selfish |
| 22 | Connoisseur (noun) | Law, Justice & Intellectual Precision / Careful Judgment & Exacting Standards | expert judge of taste vs fan vs snob |
| 23 | Discern (verb) | Law, Justice & Intellectual Precision / Careful Judgment & Exacting Standards | perceive clearly vs notice vs judge |
| 24 | Fastidious (adjective) | Law, Justice & Intellectual Precision / Rigor, Precision & Intellectual Exactness | excessively particular vs careful vs fussy |
| 25 | Condone (verb) | Moral Failure, Guilt & Rebuke / Guilt, Remorse & Moral Reckoning | overlook wrongdoing vs forgive vs approve |
| 26 | Admonish (verb) | Moral Failure, Guilt & Rebuke / Reprimand, Censure & Formal Rebuke | gentle warning vs scold vs advise |
| 27 | Flout (verb) | Moral Failure, Guilt & Rebuke / Reprimand, Censure & Formal Rebuke | openly disregard rules vs break vs mock |
| 28 | Incorrigible (adjective) | Virtue, Resolve & Arrogance / Stubbornness, Resolve & Refusal to Yield | cannot be reformed vs stubborn vs naughty |
| 29 | Staunch (adjective) | Virtue, Resolve & Arrogance / Stubbornness, Resolve & Refusal to Yield | loyal and steadfast vs strong vs firm |
| 30 | Narcissism (noun) | Virtue, Resolve & Arrogance / Stubbornness, Resolve & Refusal to Yield | excessive self-admiration vs vanity vs confidence |
| 31 | Querulous (adjective) | Virtue, Resolve & Arrogance / Arrogance, Contempt & Self-Importance | habitually complaining vs grumpy vs fussy |
| 32 | Impetuous (adjective) | Temperament, Withdrawal & Warmth / Impulsiveness, Ardor & Volatile Temperament | acting without thinking vs brave vs hasty |
| 33 | Mercurial (adjective) | Temperament, Withdrawal & Warmth / Impulsiveness, Ardor & Volatile Temperament | unpredictably changing moods vs moody vs flexible |
| 34 | Petulant (adjective) | Temperament, Withdrawal & Warmth / Impulsiveness, Ardor & Volatile Temperament | childishly sulky vs angry vs bad-tempered |
| 35 | Aloof (adjective) | Temperament, Withdrawal & Warmth / Emotional Distance, Reserve & Withdrawal | distant by choice vs shy vs cold |
| 36 | Reclusive (adjective) | Temperament, Withdrawal & Warmth / Emotional Distance, Reserve & Withdrawal | avoids people vs lonely vs shy |
| 37 | Stoic (adjective) | Temperament, Withdrawal & Warmth / Emotional Distance, Reserve & Withdrawal | endures without complaint vs calm vs unfeeling |
| 38 | Affable (adjective) | Temperament, Withdrawal & Warmth / Emotional Distance, Reserve & Withdrawal | easy to talk to vs friendly vs polite |
| 39 | Avuncular (adjective) | Temperament, Withdrawal & Warmth / Dedication, Warmth & Social Grace | kindly like an uncle vs warm vs older |
| 40 | Convivial (adjective) | Temperament, Withdrawal & Warmth / Dedication, Warmth & Social Grace | cheerful, sociable atmosphere vs friendly vs lively |
| 41 | Urbane (adjective) | Temperament, Withdrawal & Warmth / Dedication, Warmth & Social Grace | smooth, cultured manners vs polite vs city-born |
| 42 | Incisive (adjective) | Community, Intelligence & Pedantry / Intellectual Sharpness & Mental Acuity | sharp, clear analysis vs smart vs blunt |
| 43 | Adroit (adjective) | Community, Intelligence & Pedantry / Intellectual Sharpness & Mental Acuity | skilful and quick-handed vs clever vs agile |
| 44 | Facile (adjective) | Community, Intelligence & Pedantry / Pedantry, Affectation & Superficiality | too easy, shallow answer vs simple vs fluent |
| 45 | Gauche (adjective) | Community, Intelligence & Pedantry / Pedantry, Affectation & Superficiality | socially awkward vs rude vs shy |
| 46 | Philistine (noun) | Community, Intelligence & Pedantry / Pedantry, Affectation & Superficiality | indifferent to arts vs ignorant vs boring person |
| 47 | Morose (adjective) | Grief, Joy & Hostility / Grief, Anxiety & Dark Emotional States | gloomy and withdrawn vs sad vs bitter |
| 48 | Beleaguer (verb) | Grief, Joy & Hostility / Resentment, Hostility & Bitter Antagonism | harass from all sides vs besiege vs annoy |
| 49 | Lament (verb) | Grief, Joy & Hostility / Grief, Anxiety & Dark Emotional States | express deep grief vs complain vs mourn |
| 50 | Exult (verb) | Grief, Joy & Hostility / Joy, Delight & High Spirits | show triumphant joy vs celebrate vs boast |
| 51 | Blithe (adjective) | Grief, Joy & Hostility / Joy, Delight & High Spirits | carefree, casually unconcerned vs happy vs careless |
| 52 | Propitious (adjective) | Grief, Joy & Hostility / Joy, Delight & High Spirits | favourable moment vs lucky vs promising |
| 53 | Rancour (noun) | Grief, Joy & Hostility / Resentment, Hostility & Bitter Antagonism | long-held bitterness vs hatred vs anger |
| 54 | Languish (verb) | Apathy, Stagnation & Inward Shame / Apathy, Inertia & Drained Will | weaken from neglect vs wait vs suffer |
| 55 | Indolent (adjective) | Apathy, Stagnation & Inward Shame / Apathy, Inertia & Drained Will | habitually lazy vs tired vs relaxed |
| 56 | Torpor (noun) | Apathy, Stagnation & Inward Shame / Nostalgia, Shame & Inward Emotion | sluggish inactivity vs sleep vs boredom |
| 57 | Maudlin (adjective) | Apathy, Stagnation & Inward Shame / Nostalgia, Shame & Inward Emotion | tearfully sentimental vs sad vs emotional |
| 58 | Mortify (verb) | Apathy, Stagnation & Inward Shame / Nostalgia, Shame & Inward Emotion | extreme embarrassment vs shame vs upset |
| 59 | Maverick (noun) | Individuality, Skepticism & Reasoning / Eccentricity, Individuality & Nonconformity | independent thinker vs rebel vs outsider |
| 60 | Iconoclast (noun) | Individuality, Skepticism & Reasoning / Eccentricity, Individuality & Nonconformity | attacks cherished beliefs vs rebel vs critic |
| 61 | Peripatetic (adjective) | Individuality, Skepticism & Reasoning / Eccentricity, Individuality & Nonconformity | travelling from place to place vs nomadic vs restless |
| 62 | Cynic (noun) | Individuality, Skepticism & Reasoning / Moral Skepticism, Cynicism & Desire | distrusts people's motives vs sceptic vs pessimist |
| 63 | Nihilism (noun) | Individuality, Skepticism & Reasoning / Moral Skepticism, Cynicism & Desire | belief in nothing vs despair vs rebellion |
| 64 | Deduce (verb) | Individuality, Skepticism & Reasoning / Logical Reasoning & Evidence-Based Argument | conclude from evidence vs guess vs infer |
| 65 | Obtuse (adjective) | Flawed Logic, Guiding Ideas & Hidden Knowledge / Flawed Reasoning & Empty Argument | slow to understand vs stupid vs blunt |
| 66 | Inane (adjective) | Flawed Logic, Guiding Ideas & Hidden Knowledge / Flawed Reasoning & Empty Argument | silly and empty vs foolish vs dull |
| 67 | Axiom (noun) | Flawed Logic, Guiding Ideas & Hidden Knowledge / Transformative Ideas & Guiding Principles | self-evident truth vs rule vs assumption |
| 68 | Salient (adjective) | Flawed Logic, Guiding Ideas & Hidden Knowledge / Obscure, Esoteric & Hidden Knowledge | most noticeable point vs important vs obvious |
| 69 | Cryptic (adjective) | Flawed Logic, Guiding Ideas & Hidden Knowledge / Obscure, Esoteric & Hidden Knowledge | puzzling meaning vs secret vs vague |
| 70 | Opaque (adjective) | Investigation, Perception & Abstract Thought / Investigation, Analysis & Systematic Study | cannot be seen through or understood vs dark vs vague |
| 71 | Palpable (adjective) | Investigation, Perception & Abstract Thought / Perception, Consciousness & Embodied Knowledge | so strong it can almost be felt vs obvious vs physical |
| 72 | Ruminate (verb) | Investigation, Perception & Abstract Thought / Perception, Consciousness & Embodied Knowledge | think deeply and long vs chew over vs worry |
| 73 | Immutable (adjective) | Investigation, Perception & Abstract Thought / Abstract Thought, Theory & Pure Concepts | cannot ever change vs permanent vs stubborn |
| 74 | Juxtapose (verb) | Investigation, Perception & Abstract Thought / Abstract Thought, Theory & Pure Concepts | place side by side to contrast vs compare vs combine |
| 75 | Paradox (noun) | Investigation, Perception & Abstract Thought / Abstract Thought, Theory & Pure Concepts | seemingly contradictory truth vs puzzle vs irony |
| 76 | Heresy (noun) | Belief, Secularism & Performative Language / Religious Belief, Heresy & Sacred Boundaries | belief against orthodoxy vs sin vs disbelief |
| 77 | Insular (adjective) | Belief, Secularism & Performative Language / Secular Skepticism, Parochialism & Narrow Views | narrow, cut off from outside views vs isolated vs shy |
| 78 | Terse (adjective) | Persuasion, Figurative Language & Moral Instruction / Brevity, Persuasion & Economy of Expression | abruptly brief vs rude vs concise |
| 79 | Banal (adjective) | Persuasion, Figurative Language & Moral Instruction / Brevity, Persuasion & Economy of Expression | boring from overuse vs simple vs dull |
| 80 | Tirade (noun) | Argument, Calming & Reconciliation / Calming, Soothing & De-escalation | long angry speech vs argument vs rant |
| 81 | Appease (verb) | Argument, Calming & Reconciliation / Calming, Soothing & De-escalation | give in to calm an aggressor vs please vs pacify |
| 82 | Extol (verb) | Culture, Praise & Rural Life / Praise, Honor & Public Commendation | praise enthusiastically vs thank vs exaggerate |
