import type { QuizQuestionInput } from '../quiz-generator';

const w = (id: number, word: string) => ({
  id, word, definition: `def of ${word}`, synonyms: [], antonyms: [], exampleSentence: '', partOfSpeech: 'adjective', difficultyBase: 3,
}) as unknown as QuizQuestionInput['correct'];

/** Minimal QuizQuestionInput for assembly tests. */
export function registerFixture(): { input: QuizQuestionInput } {
  const correct = w(7, 'sanguine');
  const all = [w(1, 'a'), correct, w(2, 'b'), w(3, 'c'), w(4, 'd')];
  return {
    input: {
      correct,
      type: 'fill_blank',
      difficulty: 'easy',
      selection: { correctLetter: 'B', distractors: all.filter((x) => x.id !== 7), allOptions: all } as unknown as QuizQuestionInput['selection'],
    },
  };
}
