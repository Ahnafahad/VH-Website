/**
 * Single source of truth for LLM model ids (spec §4.1).
 *
 * Env overrides: AI_PRIMARY_MODEL, AI_FALLBACK_MODEL, AI_CRITIC_MODEL.
 * Defaults are the ids that were previously hard-coded, so behaviour is unchanged
 * until an env var is set. Provider endpoints are derived from the model id
 * prefix: `gemini-*` goes to Google, everything else to DeepSeek's
 * OpenAI-compatible API.
 */

export const DEFAULT_PRIMARY_MODEL  = 'deepseek-v4-flash';
export const DEFAULT_FALLBACK_MODEL = 'gemini-2.5-flash-lite';

const read = (name: string, fallback: string) => process.env[name]?.trim() || fallback;

export const primaryModel  = () => read('AI_PRIMARY_MODEL', DEFAULT_PRIMARY_MODEL);
export const fallbackModel = () => read('AI_FALLBACK_MODEL', DEFAULT_FALLBACK_MODEL);
/** Critic pass of the question-bank pipeline; defaults to the primary model. */
export const criticModel   = () => read('AI_CRITIC_MODEL', primaryModel());

export type AiProvider = 'deepseek' | 'gemini';
export const providerFor = (model: string): AiProvider => (model.startsWith('gemini') ? 'gemini' : 'deepseek');

export const DEEPSEEK_CHAT_URL = 'https://api.deepseek.com/v1/chat/completions';
export const geminiUrl = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
