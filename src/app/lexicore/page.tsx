import type { Metadata, Viewport } from 'next';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { db, users, vocabUserProgress, vocabWords, vocabWordAltDefinitions, vocabWordContrasts } from '@/lib/db';
import { eq, and, isNotNull, or } from 'drizzle-orm';
import WelcomeFlow from './WelcomeFlow';
import type { LivingCardWord } from '@/components/vocab/LivingFlashcard';

export const metadata: Metadata = {
  title: 'LexiCore — learn words you can actually use',
  description: 'Most vocabulary apps check whether you remember a definition. LexiCore checks whether you can use the word.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F0F0F',
  viewportFit: 'cover',
};

function safeParseArray(json: string | null): string[] {
  if (!json) return [];
  try { return JSON.parse(json) as string[]; } catch { return []; }
}

/** A word rich enough to show every card option at once. */
async function getDemoWord(): Promise<LivingCardWord | null> {
  const [row] = await db
    .select({
      id:              vocabWords.id,
      word:            vocabWords.word,
      definition:      vocabWords.definition,
      partOfSpeech:    vocabWords.partOfSpeech,
      synonyms:        vocabWords.synonyms,
      exampleSentence: vocabWords.exampleSentence,
      connotation:     vocabWords.connotation,
      altDefinition:   vocabWordAltDefinitions.altDefinition,
      contrastWord:    vocabWordContrasts.contrastWord,
      contrastGloss:   vocabWordContrasts.contrastGloss,
    })
    .from(vocabWords)
    .innerJoin(vocabWordAltDefinitions, eq(vocabWordAltDefinitions.wordId, vocabWords.id))
    .leftJoin(vocabWordContrasts, eq(vocabWordContrasts.wordId, vocabWords.id))
    .where(and(
      isNotNull(vocabWords.exampleSentence),
      or(eq(vocabWords.connotation, 'positive'), eq(vocabWords.connotation, 'negative')),
    ))
    .limit(1);

  if (!row) return null;
  return {
    id:              row.id,
    word:            row.word,
    definition:      row.definition,
    altDefinition:   row.altDefinition,
    partOfSpeech:    row.partOfSpeech,
    synonyms:        safeParseArray(row.synonyms),
    exampleSentence: row.exampleSentence,
    connotation:     row.connotation,
    contrast:        row.contrastWord && row.contrastGloss
      ? { word: row.contrastWord, gloss: row.contrastGloss }
      : null,
  };
}

export default async function LexiCoreWelcomePage({ searchParams }: { searchParams: Promise<{ d?: string; from?: string }> }) {
  const sp = await searchParams;
  const session = await getServerSession(authOptions);
  const signedIn = !!session?.user?.email;
  if (session?.user?.email) {
    // Signed in on the main website ≠ onboarded to LexiCore: only skip this
    // (the first half of onboarding) once they've finished it. Staff skip
    // onboarding entirely (see /vocab/onboarding), so send them through too.
    const [row] = await db
      .select({ role: users.role, done: vocabUserProgress.onboardingComplete })
      .from(users)
      .leftJoin(vocabUserProgress, eq(vocabUserProgress.userId, users.id))
      .where(eq(users.email, session.user.email))
      .limit(1);
    const isStaff = row?.role === 'admin' || row?.role === 'super_admin' || row?.role === 'instructor';
    if (row?.done || isStaff) redirect('/vocab');
  }

  const demoWord = await getDemoWord();

  return <WelcomeFlow demoWord={demoWord} resume={sp.d} from={sp.from} signedIn={signedIn} />;
}
