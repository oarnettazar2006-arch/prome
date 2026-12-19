/**
 * French wording for the FR/EN switch.
 * The interface is written in English. When the reader picks FR, `Langue.tsx`
 * reads every text node on screen and swaps it for its French wording.
 *
 * `exact`: the full text of one text node (spaces collapsed, trimmed) and its French wording.
 * `motifs`: for a text node that holds a variable part. First match wins.
 */
export type Lexique = {
  exact: Record<string, string>;
  motifs?: [RegExp, string][];
};
