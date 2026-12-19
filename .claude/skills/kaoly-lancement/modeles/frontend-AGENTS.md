
<!-- Règles de l'équipe, ajoutées sous le bloc Next.js. Ne retire pas le bloc Next.js au-dessus : next dev le réécrit. -->

# frontend/AGENTS.md · règles d'interface de l'équipe

Ce fichier complète `AGENTS.md` (racine) pour tout travail dans `frontend/`. Il ne le remplace pas.
Claude Code le lit par `frontend/CLAUDE.md` (`@AGENTS.md`) ; le prompt d'une tâche d'interface dit aussi de le lire d'abord.

1. Lis `DESIGN.md` en entier avant d'écrire une ligne d'interface. N'utilise que ses couleurs, polices et espacements.
2. Composants : shadcn/ui d'abord (`frontend/components/ui/`). N'en crée un nouveau que si shadcn n'a rien d'équivalent.
3. Tailles tactiles : 44 px au moins pour tout bouton ou lien cliquable.
4. Texte : pas de tiret cadratin, pas d'emoji. Langue de l'interface : celle de `PROJET.md`.
5. Écran simulé : le bandeau « données simulées » reste visible.
6. Fausses données : `frontend/lib/mocks/`, au format exact de `docs/API.md`, tirées du vrai dataset.
7. Chaque chiffre affiché montre sa source au survol ou au clic (fichier du dataset, ou « mesuré par l'app »).
8. Aucun secret côté navigateur : seuls les noms `NEXT_PUBLIC_` arrivent dans le navigateur, et jamais une clé.
9. Écris les fichiers avec l'outil d'écriture de l'agent, jamais par script : le rappel DESIGN.md et le formatage en dépendent.
10. Vérifie à 1280 px et à 375 px, sur la préversion Vercel de la PR. Montre le résultat à l'humain avant de dire « fini ».
