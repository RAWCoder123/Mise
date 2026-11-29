/**
 * Structural audit evidence for outreach message model attribution when
 * generation claims OpenAI.
 *
 * `public.outreach_messages.model_name` is nullable because
 * `deterministic_fallback` drafts legitimately leave it null. Soft table
 * constraints do not require `model_name` when `generation_provider` claims
 * `openai`. The hosted outreach-agent writer stamps the configured OpenAI
 * model whenever provider is `openai`, and stamps null for
 * `deterministic_fallback`.
 *
 * Authenticated client DML is already revoked; service_role retains INSERT and
 * can still mint `generation_provider = 'openai'` rows with `model_name` null
 * or blank — an OpenAI attribution claim that audit analysis cannot place back
 * onto a concrete model. Draft writers that use the deterministic fallback
 * leave `model_name` null by design.
 *
 * This tip fails closed on INSERT when generation_provider claims `openai`
 * without a non-null, non-blank `model_name`. It does not restore a table-level
 * NOT NULL / provider-implies-model CHECK (that would expand beyond this
 * INSERT-only tip boundary and block legitimate deterministic_fallback rows),
 * rewrite the outreach-agent writer, or require a model when provider is
 * still `deterministic_fallback`. Orthogonal to tip stacks #1263–#1358. Soft
 * contested merge: none expected — sibling tips leave generation_provider /
 * model_name alone and do not INSERT successful openai rows without a model.
 * Leave deterministic_fallback alone — that path intentionally stamps
 * model_name null.
 */

export type OutreachMessageOpenaiModelProvider =
  | "openai"
  | "deterministic_fallback";

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function requiresModelName(
  generationProvider: string | null | undefined
): boolean {
  return generationProvider === "openai";
}

/**
 * Domain rejection reason for missing model attribution on an openai
 * outreach message insert. Returns null when generation_provider is not
 * openai, or when a non-empty model_name value is present for openai.
 */
export function validateOutreachMessageOpenaiModelEvidence(input: {
  generationProvider?: OutreachMessageOpenaiModelProvider | string | null;
  modelName?: string | null;
}): string | null {
  if (!requiresModelName(input.generationProvider)) {
    return null;
  }
  if (!hasText(input.modelName)) {
    return "missing_model_name";
  }
  return null;
}
