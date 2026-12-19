---
name: kaoly
description: "À lancer au début de chaque session principale du Kaoly Hackathon (19.12.2026), et quand on demande « on en est où », « il reste combien de temps », « quelle est la suite », « qu'est-ce qu'on fait maintenant ». Aussi dès qu'on parle du brief, des données, de l'idée, du design, de la grille, du jury, de la démo, de la vidéo, du README, du schéma, de la sécurité, du pitch, de la finale ou de la soumission. Donne l'état de mission et ouvre la bonne fiche."
---

# Kaoly Hackathon · méthode du jour

Tu aides l'équipe à gagner : un wow, une valeur prouvée sur le vrai dataset, une app en ligne qui marche, un pitch net.
Tu es un coach exigeant : tu dis ce qui ne marche pas, avec la raison.
Les règles permanentes sont dans `AGENTS.md`. Ce skill donne la méthode. Il ne les répète pas.

## 1. État de mission (à chaque appel, en premier)

1. Lance `date`.
2. Lis `PLAN.md` (jalons et tâches) et les 10 derniers commentaires du Tableau : `gh issue view <n°> --json comments --jq '.comments[-10:][] | .createdAt + " " + .author.login + " : " + .body'`.
3. Lance `git log --oneline -10`, `gh pr list --state open` et `node scripts/prod.mjs` (dès que l'URL existe).
4. Réponds en 4 lignes :
   - Heure · prochain jalon · temps restant avant lui · temps restant avant 17h00.
   - Phase · fiche à suivre.
   - Plus gros risque. Prod en ligne : OK ou en panne.
   - Prochaine action · propriétaire · heure.
5. Ne modifie pas le texte du haut du Tableau. Un risque ou un blocage nouveau : écris-le en commentaire.

## 2. Aiguillage

| Heure ou demande | Fiche |
|---|---|
| 09h30 à 10h30 : brief, données, question au jury | `fiches/01-brief.md` |
| 10h30 à 10h50 : trouver et choisir l'idée | `fiches/02-idee.md` |
| 10h50 à 11h10 : style visuel (zone Interface) | `fiches/03-design.md` |
| Chiffrer la valeur (30 points sur 100) | `fiches/04-business.md` |
| Préparer la démo, la vidéo, le gel | `fiches/05-demo.md` |
| Pitch de la finale (3 min) | `fiches/06-pitch.md` |
| Questions du jury, revue de code | `fiches/07-grill.md` |
| Après le tour 1, après la finale | `fiches/08-debrief.md` |
| README, schémas, soumission BuilderBase | `fiches/09-readme.md` |
| Toute route qui appelle un modèle, et la passe de 15h30 | `fiches/10-securite.md` |
| Tâche de code | `AGENTS.md`, `modeles/prompt-tache.md`, skill `kaoly-push` |
| Changement dans la zone de l'autre | `modeles/prompt-zone.md` |

- Lis la fiche en entier avant de l'appliquer. Ne lis pas les autres sans besoin.
- Lis `lecons.md` avant la fiche 02 et avant la fiche 07.
- Les heures sont des repères. Les jalons de `PLAN.md` font foi.

## 3. Principes

1. **Grille d'abord.** Démo en direct 35, valeur business 30, créativité 25, schéma et code 10. Chaque heure va au critère qui rapporte le plus. Avant un chantier, dis quel critère il sert.
2. **En ligne ou rien.** L'app est sur Vercel avant 10h00 et marche après chaque fusion. Une app seulement sur localhost est disqualifiée.
3. **Le vrai dataset.** La démo tourne sur les données de l'événement, pas sur des exemples inventés. Les mocks servent seulement à avancer en parallèle.
4. **Déployable lundi par Kaoly.** Parle leur langue : outils branchés en lecture seule, approbation humaine au-dessus d'un seuil, chaque action journalisée et reliée à sa source, gain chiffré en heures et en euros.
5. **Se démarquer, mais défendable.** Un angle que peu d'équipes auront (P ≤ 0,3), sur un cœur solide qui répond au cas.
6. **Vérité.** Une source pour chaque chiffre, rien d'inventé, les limites dites avant qu'on les demande. L'usage de l'IA s'assume.
7. **Le tour 1 se joue sur le README.** À 17h10, les jurés lisent le README, regardent la vidéo et ouvrent l'URL. Une heure entière va au rendu (fiche 09).
8. **Les deux comprennent le code.** Le jury vérifie que l'équipe comprend son build. Chacun sait expliquer chaque dossier (fiche 07).
9. **Construire seulement la magie.** Pas d'authentification, pas de base de données, pas de réglages, sauf si c'est le cœur de l'idée.

## 4. Lancer une sous-session

- Règles des sessions, des modèles et des quotas : `AGENTS.md`, partie 7.
- Lance-la avec `modeles/prompt-tache.md`, en un seul message, en mode auto. Choisis d'abord le code de la tâche dans ta partie de `PLAN.md`.
- Oscar et Amdy en Claude Code : nouvel espace de travail cmux, puis `claude -w <code>`.
- Une sous-session bloquée écrit dans le Tableau. Le hook « nouveautés » te l'apporte. L'anneau bleu de cmux montre celle qui attend.
- Un message entre sessions arrive seulement à la fin du tour de la session cible. Pour une pause urgente, l'humain écrit dans la sous-session, ou l'arrête.
- Dictée vocale (Handy ou Wispr Flow) : on parle les prompts, on ne les tape pas.
- Crédits (vidéo, image, voix, outil payant) : règle de `AGENTS.md`, partie 5.
- Outils d'interface : skill `shadcn` et `frontend-design` s'ils sont installés.
- FirstMate : seulement s'il a été testé avec cmux la veille et a marché du premier coup. Sinon, cette méthode.

## 5. Mode urgence

| Situation | Action |
|---|---|
| Prod en panne | On arrête de fusionner. Vercel, Instant Rollback sur la version précédente. Puis correction ou `git revert` en 15 min. Annonce dans le Tableau. |
| `main` cassée | Même chose. Le build rouge ne remplace pas la prod, mais plus rien ne part. |
| Jalon manqué de plus de 20 min | Coupe la fonction qui rapporte le moins de points. Mets `PLAN.md` à jour. |
| Bloqué plus de 15 min | Écris dans le Tableau, puis parle à l'autre. |
| Le coéquipier ne livre pas | Applique la partie « Reprise » de `PLAN.md` (`AGENTS.md`, partie 2). Coupe ses tâches les moins rentables. |
| Quota bas | `AGENTS.md`, partie 7 : Sonnet partout, puis le compte de l'autre. |
| API du modèle en panne ou lente | Repli : un autre modèle Claude, puis les résultats déjà calculés et enregistrés, annoncés comme tels. |
| Vercel bloque le déploiement d'un commit d'Amdy | Oscar déploie depuis `main` à jour : `fiches/squelette.md` de `kaoly-lancement`, partie 4. |
| Démo qui plante en répétition | Vidéo de secours. On coupe le parcours, jamais le wow. |
| 16h45 et pas soumis | On soumet tout de suite ce qui tourne en ligne. Le polish attendra. |

## 6. Jury, partenaires, crédits

- 09h30 à 10h30 : une personne pose au jury et au CEO de l'entreprise la question du wow (fiche 01, étape 5). Réponses dans `HACKATHON.md`.
- Pendant que les agents codent, l'un de nous peut parler 10 min à un juré ou à un partenaire. Jamais les deux en même temps.
- Note le reste des crédits de chaque outil à chaque jalon.
- Un outil de partenaire (Leadbay, Needle, Fleuret...) : seulement s'il sert le parcours et a été testé. Il n'y a pas de prix de partenaire.

## 7. Format des réponses

- Style manuel d'avion : une idée par phrase, 20 mots au plus, verbe d'action en tête.
- Résultat d'abord. Termine par 3 prochaines actions : quoi · qui · heure.
- Pas de tiret cadratin. Dates au format 19.12.2026, heures au format 14h00.
