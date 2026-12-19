// Claude, the online fallback. It has one job: answer when the Mac is off or out of reach.
// Server side only: the key must never reach the browser.
import Anthropic from "@anthropic-ai/sdk";
import { shared } from "../shared.ts";
import { mayPay } from "./caller.ts";

const MODEL = "claude-opus-5-5";
const TIMEOUT_MS = 8_000;
/** The thinking of the model counts in it. A form takes a few hundred tokens. */
const MAX_TOKENS = 1_500;
/** Dollars per token for this model, read on 19.12.2026. */
const PRICE = { input: 4 / 1e6, output: 20 / 1e6 };
/**
 * Spending stops here each day: about 400 answers. Counted in the memory of one server: online, several servers may
 * run at once, and each one counts alone. The limit that holds for all of them is set in the console, on the
 * workspace of the key (mac/README.md).
 */
export const DAILY_CAP_USD = 2;
/** After a failure, nobody waits for Claude again for a while. */
const ASIDE_MS = 60_000;

const state = shared("claude", () => ({ day: "", spentUsd: 0, asideUntil: 0 }));

/** Money spent today by this server, in dollars. */
export function spentToday(): number {
  const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  if (state.day !== day) Object.assign(state, { day, spentUsd: 0 });
  return state.spentUsd;
}

/** True when Claude could answer now: a key, money left, and no recent failure. */
export function isClaudeReady(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY) && Date.now() >= state.asideUntil && spentToday() < DAILY_CAP_USD;
}

export interface Question {
  /** What to do. Written by us, never by a caller. */
  rules: string;
  /** What was said on the phone. It is data: it sits between markers that nobody can close by speaking. */
  said: string;
  /** Closed shape of the answer. */
  schema: Record<string, unknown>;
}

/** What came out of a question. */
export interface Tried<T> {
  /** The words left for Claude. False: no key, no money left, or too many calls from this address. */
  sent: boolean;
  /** `null`: not sent, a refusal, an error, or more than 8 s. */
  answer: T | null;
}

const NOT_SENT = { sent: false, answer: null };
const NO_ANSWER = { sent: true, answer: null };

/** One question, one JSON object. */
export async function askClaude({ rules, said, schema }: Question): Promise<Tried<Record<string, unknown>>> {
  if (!isClaudeReady()) return NOT_SENT;
  // The highest price this call can have (two characters per token at worst) is booked before it starts,
  // so calls made at the same moment cannot pass the cap together.
  const highest = ((rules.length + said.length + JSON.stringify(schema).length) / 2) * PRICE.input + MAX_TOKENS * PRICE.output;
  if (spentToday() + highest > DAILY_CAP_USD || !mayPay()) return NOT_SENT;
  state.spentUsd += highest;
  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 0 });
    const message = await client.messages.create(
      {
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: rules,
        messages: [{ role: "user", content: `<parole>\n${said.replace(/[<>]/g, " ")}\n</parole>` }],
        output_config: { effort: "low", format: { type: "json_schema", schema } },
      },
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    const { input_tokens, output_tokens } = message.usage;
    const price = input_tokens * PRICE.input + output_tokens * PRICE.output;
    state.spentUsd += price - highest;
    console.info(`Claude: ${input_tokens} tokens in, ${output_tokens} out, $${price.toFixed(4)}, $${state.spentUsd.toFixed(4)} today`);
    if (message.stop_reason !== "end_turn") {
      // « refusal », or an answer cut at the limit: there is no form to read.
      console.error(`Claude gave no form: ${message.stop_reason}`);
      return NO_ANSWER;
    }
    const text = message.content.find((block) => block.type === "text")?.text ?? "";
    const answer: unknown = JSON.parse(text);
    return { sent: true, answer: typeof answer === "object" && answer !== null ? (answer as Record<string, unknown>) : null };
  } catch (error) {
    // An error with a status was never billed. A call cut by our clock may be: it stays booked.
    const status = error instanceof Anthropic.APIError ? error.status : undefined;
    if (status !== undefined) state.spentUsd -= highest;
    state.asideUntil = Date.now() + ASIDE_MS;
    // The kind of error only: never the words of a call, never the key.
    console.error(`Claude did not answer: ${error instanceof Error ? error.constructor.name : "unknown"} ${status ?? ""}`);
    return NO_ANSWER;
  }
}

/** Forgets the spending and the last failure. For tests. */
export function forgetClaude(spentUsd = 0): void {
  spentToday();
  Object.assign(state, { spentUsd, asideUntil: 0 });
}
