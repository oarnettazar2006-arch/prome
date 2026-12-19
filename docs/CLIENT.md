# docs/CLIENT.md · du micro à la fiche, prêt à afficher

Tenue par la zone Moteur. Code : `frontend/lib/client/`. Les routes derrière : [API.md](API.md).
Cinq hooks. Chacun donne un état et des actions. L'écran affiche, il ne calcule rien.

```ts
import { useAppel, useBrief, useCompteRendu, useDossiers, useLecons } from "@/lib/client";
```

## `useAppel()` · l'appel

| Champ | Valeur |
|---|---|
| `etat` | `repos`, `ecoute`, `calcul`, `pret`, `erreur` |
| `ecoute` | Qui écrit la voix : `mac` ou `navigateur`. `null` tant que le micro n'est pas ouvert, et pour un texte tapé |
| `texte` | Les mots entendus jusqu'ici |
| `appel` | La réponse de `/api/appels`. Elle se remplit pendant l'appel (`appel.enCours`), puis devient définitive |
| `propositions` | La réponse de `/api/propositions`, quand `etat` vaut `pret` |
| `moteur`, `moteurDetail` | Le voyant. Avant l'appel : ce que dit `/api/moteur`. Ensuite : la dernière réponse de l'appel |
| `incomplet` | `true` : le Mac s'est arrêté pendant l'appel, quelques mots ont pu manquer |
| `dureeFicheMs`, `dureeMs` | Du raccroché à la fiche, puis du raccroché aux propositions. Mesuré dans le navigateur, réseau compris |
| `arretAutomatique`, `arretMessage` | `"duree"` quand l'écoute s'est arrêtée seule, avec la phrase à afficher. Sinon `null` |
| `dossier`, `lien` | Après `choisirTechnicien` : le dossier gardé sur le Mac, et la page du technicien. Mac éteint : `dossier` vaut `null`, `lien` reste donné |
| `dossierEnCours`, `erreurDossier` | L'envoi du dossier, et pourquoi il n'est pas partagé |
| `erreur` | `{ code, message }`, message prêt à afficher, ou `null` |

Actions : `decrocher()`, `raccrocher()`, `recommencer()`, `envoyerTexte(texte)`, `choisirTechnicien(option)`.

```tsx
"use client";
import { useAppel } from "@/lib/client";

const LECTEUR = { modele_local: "l'IA du Mac", claude: "Claude, en ligne", regles: "règles simples" };

export function AppelExemple() {
  const { etat, ecoute, texte, appel, propositions, moteurDetail, dureeMs, erreur, ...a } = useAppel();
  return (
    <section>
      <p>{etat} · écoute : {ecoute ?? "personne"} · lecture : {moteurDetail ? LECTEUR[moteurDetail] : "inconnue"}</p>
      {ecoute === "navigateur" && <p>La voix passe par le service du navigateur (Google dans Chrome).</p>}
      <button onClick={etat === "ecoute" ? a.raccrocher : a.decrocher} disabled={etat === "calcul"}>
        {etat === "ecoute" ? "Raccrocher" : "Décrocher"}
      </button>
      <p aria-live="polite">{texte}</p>
      {a.arretMessage && <p role="status">{a.arretMessage}</p>}
      {a.incomplet && <p>Quelques mots ont pu manquer.</p>}
      {erreur && <p role="alert">{erreur.message}</p>}
      <h2>{appel?.questionsAPoser[0]}</h2>
      <p>{appel?.fiche.client?.nom} · {appel?.fiche.machine?.type} · {appel?.fiche.symptome}</p>
      {appel?.fiche.symptome && <p>{appel.gravite.niveau} : {appel.gravite.raisons.join(", ")}</p>}
      {propositions?.pieces.map((p) => <p key={p.ref}>{p.libelle} : {p.disponibilite.texte}</p>)}
      {propositions?.options.map((o) => <button key={o.type} onClick={() => a.choisirTechnicien(o)}>Envoyer {o.techniciens[0].prenom}</button>)}
      {a.dossier && <p>{a.dossier.technicien?.prenom} a reçu le dossier.</p>}
      {a.lien && <a href={a.lien}>Page du technicien</a>}
      {dureeMs !== null && <p>Prêt {(dureeMs / 1000).toFixed(1)} s après le raccroché</p>}
      <form action={(form) => a.envoyerTexte(String(form.get("texte")))}>
        <textarea name="texte" aria-label="Écrire l'appel" key={etat} defaultValue={texte} />
        <button>Envoyer</button>
      </form>
    </section>
  );
}
```

- **La fiche arrive avant les propositions.** Quand `appel.enCours` vaut `false` et que `etat` vaut encore `calcul`, affiche déjà la fiche.
- **Répondre à la question de Prome** : `envoyerTexte(texte + " " + reponse)`. Tout est recalculé.
- **`pret` avec une `erreur`** : la fiche est là, les propositions ont échoué. Garde la fiche à l'écran.
- `decrocher()` se lance dans un clic. Certains navigateurs n'ouvrent le micro que là.
- Les leçons de `useLecons` partent seules avec l'appel et les propositions.
- **L'écoute s'arrête seule** un peu avant la limite : 45 s avec le Mac pour le public, 2 min pour l'ordinateur de scène ou avec le navigateur, 4 Mo au plus. Tout ce qui a été dit est envoyé. Affiche `arretMessage`.
- `choisirTechnicien(option)` prend une ligne de `propositions.options`. La rappeler remplace le dossier.

## `useBrief(machineId, date)` · le brief lu par le téléphone

```tsx
"use client";
import { useBrief } from "@/lib/client";

export function BriefExemple({ machineId, date }: { machineId: string; date: string }) {
  const { etat, brief, erreur, lecture, lectureImpossible, lire, arreter } = useBrief(machineId, date);
  if (etat === "chargement") return <p>Le brief arrive.</p>;
  if (!brief) return <p role="alert">{erreur?.message}</p>;
  return (
    <section>
      <button onClick={lecture ? arreter : lire}>{lecture ? "Arrêter" : "Écouter le brief"}</button>
      {lectureImpossible && <p>Ce téléphone ne sait pas lire à voix haute.</p>}
      <p>{brief.texteALire}</p>
      {brief.visites.map((v) => <p key={v.source}>{v.date} · {v.technicien} : {v.compteRendu}</p>)}
    </section>
  );
}
```

- Sur iPhone, la voix ne part qu'après un geste : appelle `lire()` dans un clic, jamais au chargement.
- La voix est celle du téléphone. Une voix du téléphone passe avant une voix en ligne.

## `useCompteRendu(machineId)` · le compte rendu dicté

Même micro et même secours que l'appel. Mêmes champs `etat`, `ecoute`, `texte`, `moteur`, `moteurDetail`, `incomplet`, `dureeMs`, `arretAutomatique`, `arretMessage`, `erreur`.

```tsx
"use client";
import { useCompteRendu } from "@/lib/client";

export function CompteRenduExemple({ machineId }: { machineId: string }) {
  const { etat, texte, compteRendu, valide, erreur, ...actions } = useCompteRendu(machineId);
  const pieces = compteRendu ? [compteRendu.piece, ...compteRendu.autresPieces] : [];
  const aChoisir = pieces.flatMap((p) => (p?.certitude === "a_confirmer" ? p.candidats : []));
  return (
    <section>
      {etat === "ecoute" ? (
        <button onClick={actions.terminer}>J&apos;ai fini</button>
      ) : (
        <button onClick={actions.dicter} disabled={etat === "calcul"}>Dicter</button>
      )}
      {erreur && <p role="alert">{erreur.message}</p>}
      <p>{compteRendu?.texte ?? texte}</p>
      <p>{compteRendu?.questionsAPoser[0]}</p>
      {aChoisir.map((c) => (
        <button key={c.ref} onClick={() => actions.choisirPiece(c.ref)}>{c.ref} : {c.raison}</button>
      ))}
      {compteRendu && <button onClick={actions.valider} disabled={valide}>{valide ? "Validé" : "Valider"}</button>}
    </section>
  );
}
```

- Avec le Mac, le texte arrive à la fin. Avec le navigateur, il s'écrit pendant la dictée.
- `valider()` change `valide`, et rien d'autre : **aucune route n'enregistre encore le compte rendu**. N'écris pas « envoyé » à l'écran.

## `useDossiers(technicien)` · les dossiers sur le téléphone

```tsx
"use client";
import { useDossiers } from "@/lib/client";

export function DossiersExemple({ technicien }: { technicien: string }) {
  const { etat, dossiers, erreur } = useDossiers(technicien);
  return (
    <section>
      {etat === "chargement" && <p>Les dossiers arrivent.</p>}
      {erreur && <p role="alert">{erreur.message}</p>}
      {etat === "pret" && dossiers.length === 0 && <p>Aucun dossier pour le moment.</p>}
      {dossiers.map((d) => (
        <a key={d.lien} href={d.lien}>{d.gravite} · {d.client?.nom} · {d.machine.type} · {d.creneau}</a>
      ))}
    </section>
  );
}
```

- `technicien` est le matricule : `"E073"`. La liste est relue 5 s après la réponse précédente, quand la page est visible.
- Les dossiers vivent sur le Mac. Mac éteint : `erreur`, et les derniers dossiers reçus restent affichés.
- La scène et le public ont chacun leurs dossiers : ouvre aussi `/api/scene?cle=...` sur le téléphone montré sur scène.

## `useLecons()` · corriger Prome

```tsx
"use client";
import { useState } from "react";
import { useLecons } from "@/lib/client";
import type { Fiche } from "@/lib/api/types";

export function CorrectionExemple({ fiche, propose }: { fiche: Fiche; propose: string }) {
  const { lecons, corriger, oublier } = useLecons();
  const [message, setMessage] = useState("");
  const enP3 = () =>
    corriger({ champ: "gravite", propose, decide: "P3", raison: "Le client a une autre machine.", fiche })
      .then((lecon) => setMessage(lecon.motif))
      .catch((erreur: Error) => setMessage(erreur.message));
  return (
    <section>
      <button onClick={enP3}>Mettre en P3</button>
      <p role="status">{message}</p>
      {lecons.map((l) => (
        <p key={l.id}>{l.texte} ({l.statut}) <button onClick={() => oublier(l.id)}>Oublier</button></p>
      ))}
    </section>
  );
}
```

- Les leçons restent dans ce navigateur, 50 au plus. Un autre ordinateur ne les voit pas.
- `garder(lecon)` ajoute une leçon déjà reçue. `toutOublier()` vide la liste : utile entre deux jurés.

## Qui écoute
1. Le Mac répond (`/api/moteur`) : le son part au Mac, toutes les 3 s, une demande à la fois.
2. Il ne répond pas, ou il est réservé à la scène : la reconnaissance vocale du navigateur prend le relais, même au milieu de l'appel. Les mots déjà écrits restent devant.
3. Si le Mac revient pendant l'appel, il relit le son qu'il avait manqué, et `incomplet` repasse à `false`.
4. Ni l'un ni l'autre (Firefox sans le Mac) : `erreur.code` vaut `navigateur_sans_ecoute`. Montre le champ de texte.

**Dis la vérité à l'écran.** `ecoute: "navigateur"` dans Chrome : la voix passe par les serveurs de Google. Le son n'y va jamais tant que `ecoute` vaut `mac`.

Le micro s'éteint au raccroché, à la première erreur, quand on quitte la page, et à la limite de durée.

| `erreur.code` | Quand |
|---|---|
| `micro_refuse`, `micro_absent` | Micro bloqué, ou aucun micro |
| `navigateur_sans_ecoute` | Pas de Mac, et un navigateur qui ne sait pas écouter |
| `ecoute_impossible` | La reconnaissance du navigateur ne répond pas (Brave, ou pas de réseau) |
| `voix_absente`, `texte_vide` | Rien n'a été dit, ou écrit |
| `mac_perdu` | Le Mac s'est arrêté avant d'écrire un seul mot. Le prochain essai passe par le navigateur |
| `reseau`, `delai` | Pas de connexion, ou réponse trop lente |
| Les autres | Codes des routes, dans [API.md](API.md) |
