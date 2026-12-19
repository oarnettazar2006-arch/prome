import Image from "next/image";
import Link from "next/link";
import { ESPACES } from "@/components/prome/espaces";

const buildTime = new Date(
  process.env.NEXT_PUBLIC_BUILD_TIME ?? 0,
).toLocaleString("fr-FR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});

// Home: the logo on its fluted glass, the pitch line, and only the spaces that are ready.
export default function Home() {
  const prets = ESPACES.filter((e) => e.pret);
  return (
    <main className="flex flex-1 flex-col">
      <div className="relative h-[46dvh] min-h-64 w-full overflow-hidden">
        <Image
          src="/brand/prome-hero.jpg"
          alt="PROME"
          fill
          preload
          sizes="100vw"
          className="object-cover"
        />
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-10 sm:px-8">
        <h1 className="max-w-3xl text-[28px] leading-tight font-bold sm:text-[32px]">
          Chaque panne rend Brévane plus intelligente.{" "}
          <span className="text-secondaire">Aujourd&apos;hui, elle l&apos;oublie.</span>
        </h1>

        <nav aria-label="Espaces">
          <ul className="grid gap-3 sm:grid-cols-2">
            {prets.map((e) => (
              <li key={e.href}>
                <Link
                  href={e.href}
                  className="flex min-h-24 flex-col justify-center gap-1 rounded-xl border border-trait bg-surface p-5"
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-[20px] font-bold">{e.titre}</span>
                    <span className="font-mono text-[13px] text-secondaire">{e.format}</span>
                  </span>
                  <span className="text-[16px] text-secondaire">{e.pour}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <p className="mt-auto font-mono text-[13px] text-secondaire">Version du {buildTime}</p>
      </div>
    </main>
  );
}
