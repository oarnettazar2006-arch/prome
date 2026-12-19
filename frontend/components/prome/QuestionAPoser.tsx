"use client";

import { useId, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";

type Props = {
  question: string;
  /** Left out while the client is still on the line: the answer will be heard. */
  onRepondre?: (reponse: string) => void;
};

/** When PROME doubts, it asks. One question, read from a distance, never a guess. */
export function QuestionAPoser({ question, onRepondre }: Props) {
  const champId = useId();

  function repondre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const reponse = String(new FormData(e.currentTarget).get("reponse") ?? "").trim();
    if (reponse !== "") onRepondre?.(reponse);
  }

  return (
    <section
      aria-label="Question to ask the customer"
      className="entre flex flex-col gap-4 border-l-[3px] border-vermilion pl-5"
    >
      <p className="etiquette text-vermilion-texte">PROME is unsure. Ask the customer:</p>
      <h2 aria-live="polite" className="titre max-w-[20em] text-[clamp(30px,7.4cqi,56px)]">
        {question}
      </h2>
      {onRepondre ? (
        <form onSubmit={repondre} className="flex max-w-[34rem] flex-wrap items-end gap-2">
          <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
            <label htmlFor={champId} className="text-[14px] text-secondaire">
              Their answer
            </label>
            <input
              id={champId}
              key={question}
              name="reponse"
              autoComplete="off"
              maxLength={200}
              className="min-h-[52px] w-full rounded-lg border border-input bg-transparent px-3 text-[17px]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[52px] items-center gap-3 rounded-xl bg-ink pr-4 pl-5 text-[17px] font-semibold text-frost transition-transform duration-150 active:scale-[0.97]"
          >
            Answer
            <ArrowRight aria-hidden className="size-5" />
          </button>
        </form>
      ) : (
        <p className="texte text-secondaire">Ask it now: PROME is listening for the answer.</p>
      )}
    </section>
  );
}
