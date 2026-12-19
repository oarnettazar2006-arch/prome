# Fiche 07 · Questions du jury et revue de code

But : aucune question ne nous surprend, et les deux expliquent le code sans hésiter.
Le jury vérifie le code après la démo : le build marche comme annoncé et l'équipe le comprend (10 points, et le tour 1).
Entrée : `QUESTIONS-JURY.md` (pré-rempli), `HACKATHON.md`, le script, `lecons.md`, le code.
Sortie : réponses répétées, `docs/CODE.md`, notes du jury simulé, 3 corrections faites.

## Étape 1 · Carte du code (16h20, sous-agent, 10 min)

Écris `docs/CODE.md` : pour chaque dossier et chaque fichier important, une ligne (ce qu'il fait, qui l'appelle). Puis le chemin d'une requête de bout en bout, de l'écran au modèle et retour.
Le README renvoie à ce fichier.

## Étape 2 · Quiz de compréhension (16h30, 10 min, les deux)

L'agent pose 5 questions à chacun, tirées du vrai code :
- « Que se passe-t-il quand l'utilisateur clique sur ... ? »
- « Où est le prompt système, et qu'est-ce qui empêche une injection ? »
- « D'où vient ce chiffre à l'écran ? »
- « Qu'est-ce qui est simulé ? »
- « Si l'API du modèle tombe, que voit l'utilisateur ? »
Une réponse floue : l'agent réexplique le fichier en 3 phrases, puis repose la question.

## Étape 3 · Questions probables

Complète `QUESTIONS-JURY.md` : une réponse en 2 phrases et un répondant pour chaque question.
Catégories : problème, données, chiffres, faisabilité, technique, sécurité, coût, déployable lundi, réel ou simulé, alternatives.

## Étape 4 · Points faibles

- Les 3 points faibles du projet et la parade de chacun. On les dit avant qu'on les demande.
- Les 2 phrases de limites : ce que l'outil ne fait pas encore, et ce qu'il faut pour le faire.

## Étape 5 · Formule de réponse

- Réponse directe en une phrase, puis la preuve, puis le retour au message. 20 secondes au plus.
- Sans réponse : « Je ne sais pas. Voici comment on le vérifierait. »

## Étape 6 · Jury simulé

Joue chaque juré de `HACKATHON.md`, l'un après l'autre :
- un fondateur de Kaoly : « Je l'installe lundi chez un autre client ? Qu'est-ce qui est réutilisable ? »
- le CEO de l'entreprise : « Mes équipes doivent-elles changer d'outil ? Et quand l'agent se trompe ? »
- le CEO de Fleuret : il cherche la faille, l'injection, la clé exposée, le coût d'un abus ;
- le CEO de Leadbay : « Ça rapporte combien, et comment vous l'avez mesuré ? »
Puis : une note par critère de la grille avec une phrase de justification, une note sur 3 pour chaque réponse (claire, prouvée, honnête), et les 3 corrections qui rapportent le plus.

## Étape 7 · Répétition

- Passage complet chronométré, démo en ligne comprise. Deux fois au moins avant 18h45.
- Après chaque passage : 3 corrections, pas plus.

## Le jour J

- Chacun connaît le répondant de chaque catégorie.
- Une seule personne répond à la fois. L'autre complète en une phrase si besoin.
