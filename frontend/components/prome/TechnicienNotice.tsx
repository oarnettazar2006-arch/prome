import Image from "next/image";
import { cn } from "@/lib/utils";
import { briefExemple as brief } from "@/lib/mocks/machines-brief";
import { propositionsExemple as propositions } from "@/lib/mocks/propositions";
import { Portrait } from "./Portrait";

const technicien = propositions.technicien;
/** The site of the technician, read where the engine lists the trucks. */
const site = propositions.pieces
  .flatMap((p) => p.camions)
  .find((c) => c.matricule === technicien?.matricule)?.site;

type Bloc = {
  titre: string;
  /** The one big button of this screen of the app, if it has one. */
  bouton?: string;
  texte: string;
  /** What PROME reads for this screen, or what is not plugged in yet. */
  note: string;
  /** The example photo sits next to the screen that asks for one. */
  photo?: boolean;
};

/** One block per screen of the app, named with the words of the app itself. */
const ECRANS: Bloc[] = [
  {
    titre: "Le verdict",
    bouton: "Démarrer l'intervention",
    texte:
      "PROME annonce la panne répétée et les pièces probables. Il demande une photo de la pièce en place, et lit le brief à voix haute.",
    note: `Lu : les ${brief.nbVisites} déplacements faits sur cette machine, ${propositions.casSemblables} cas semblables, le stock du magasin et des camions.`,
    photo: brief.aDemander !== null,
  },
  {
    titre: "Le compte rendu",
    bouton: "Valider et envoyer",
    texte:
      "Le technicien écrit ce qu'il a fait, en quelques mots. La caméra reste éteinte tant qu'il ne l'allume pas, et seul le rapport est gardé.",
    note: "Pas encore branché au moteur : la voix et la caméra.",
  },
  {
    titre: "Rapport validé",
    texte:
      "Une fois branché, le rapport rejoindra l'historique de la machine : celui que PROME relit à la prochaine panne.",
    note: "Écran d'exemple : rien ne part chez Brévane.",
  },
];

/**
 * The explanations next to the phone, on a computer only: who holds the phone,
 * then one block per screen of the app. Rules and space, no boxes.
 * Every figure and every name comes from the example answers of the engine.
 */
export function TechnicienNotice({ className }: { className?: string }) {
  return (
    <aside
      aria-label="Ce que voit le technicien"
      className={cn("flex-col px-8 py-7 xl:px-12", className)}
    >
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between xl:gap-8">
        <div className="flex min-w-0 flex-col">
          <p className="etiquette text-secondaire">Ce que voit le technicien</p>
          <h2 className="titre mt-2 text-[clamp(36px,3.5vw,52px)]">Une visite, trois écrans.</h2>
          <p className="mt-3 max-w-[40ch] text-[17px] leading-snug text-secondaire">
            Un seul gros bouton par écran. Le reste, c&apos;est ce que PROME a retenu de la
            machine.
          </p>
        </div>

        {technicien ? (
          <div className="flex shrink-0 flex-wrap gap-x-8 gap-y-3 border-t border-trait pt-5 xl:w-[15rem] xl:flex-col xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6">
            <div className="flex items-center gap-3">
              <Portrait prenom={technicien.prenom} className="text-[48px]" />
              <p className="flex flex-col">
                <span className="text-[16px] leading-snug font-semibold">
                  {technicien.prenom}, technicienne
                </span>
                <span className="etiquette text-secondaire">
                  Matricule {technicien.matricule}
                  {site ? ` · ${site}` : ""}
                </span>
              </p>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="etiquette text-secondaire">Pourquoi PROME l&apos;envoie</p>
              <ul className="etiquette flex flex-col gap-0.5 font-normal">
                {technicien.raisons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </div>

      <ol className="mt-6 flex flex-col">
        {ECRANS.map((e) => (
          <li
            key={e.titre}
            className="grid gap-x-6 gap-y-3 border-t border-trait py-5 xl:grid-cols-[10rem_minmax(0,1fr)]"
          >
            <div className="flex flex-col gap-2">
              <span aria-hidden className="h-0.5 w-6 bg-texte" />
              <h3 className="titre text-[24px]">{e.titre}</h3>
              {e.bouton ? (
                <p className="etiquette text-secondaire">Bouton : {e.bouton}</p>
              ) : null}
            </div>
            <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p className="max-w-[52ch] text-[16px] leading-snug">{e.texte}</p>
                <p className="etiquette max-w-[60ch] text-secondaire">{e.note}</p>
              </div>
              {e.photo ? (
                <figure className="flex w-[180px] shrink-0 flex-col gap-1.5">
                  <Image
                    src="/brand/photos/machine-glacons.webp"
                    alt="Une machine à glaçons ouverte, le bac vide (image générée par IA)"
                    width={1152}
                    height={864}
                    sizes="180px"
                    className="aspect-[4/3] w-full object-cover ring-1 ring-trait"
                  />
                  <figcaption className="etiquette text-secondaire">
                    Photo d&apos;exemple, générée par IA
                  </figcaption>
                </figure>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <p className="etiquette mt-auto flex flex-wrap gap-x-6 gap-y-1 border-t border-trait pt-4 text-secondaire">
        <span>Portraits et photos générés par IA. Personnes fictives.</span>
        <span>
          Sur un vrai téléphone :{" "}
          <span className="text-texte">prome-plum.vercel.app/technicien</span>
        </span>
      </p>
    </aside>
  );
}
