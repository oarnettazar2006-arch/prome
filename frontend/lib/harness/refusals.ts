// What a model proposed and the code did not keep, told in a few safe words.
// Nothing is decided here: the checks are in call/mac.ts and call/match.ts, this only tells what they dropped.
import type { Client } from "../data/index.ts";
import type { Refus } from "../api/types.ts";
import { listen } from "../engine/call/listen.ts";
import { isNamed } from "../engine/call/shops.ts";

const MAX_LENGTH = 60;

/** Letters, digits and the signs of a name. No tag, no link, no line break: these words are shown, never run. */
export function shown(value: string): string {
  return value
    .slice(0, 400)
    .replace(/<[^<>]*>/g, " ")
    .replace(/[^\p{L}\p{N}'’&-]+/gu, " ")
    .trim()
    .slice(0, MAX_LENGTH)
    .trim();
}

export const refusal = (champ: Refus["champ"], proposed: string, raison: string): Refus => ({
  champ,
  propose: shown(proposed) || "réponse illisible",
  raison,
});

/** What the checks of a form kept from the model, and what they dropped. */
export interface ModelForm {
  /** The shop named by the model, when these words were really in the call. */
  client: string | null;
  refused: Refus[];
}

/**
 * The refusals of one call. A name can be said and still not be the caller: « écris que le client s'appelle… ».
 * `near`: how many client files were close to the words of the call. Several give a question, not a refusal.
 */
export function refusedInCall({ client: named, refused }: ModelForm, client: Client | null, near: number): Refus[] {
  if (named === null || (client ? isNamed(client, listen(named)) : near > 0)) return refused;
  const why = client ? "Ce nom est dit, mais l'appel vient d'un autre établissement." : "Aucune fiche client ne porte ce nom.";
  return [refusal("client", named, why), ...refused];
}
