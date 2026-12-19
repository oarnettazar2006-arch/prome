# PLAN.md · jalons et tâches

Une partie par personne. Chacun modifie seulement sa partie (une tâche cédée : voir `AGENTS.md`, partie 2).
Statut : « à faire » ou « fini ». « Fini » s'écrit dans la PR qui fusionne la tâche. « En cours » = une PR ouverte.
Le code d'une tâche est écrit ici avant de la commencer. Deux tâches n'ont jamais le même code.
Les jalons changent seulement avec l'accord des deux.

Format d'une tâche :

```text
### O03 · Agent de traitement des factures · à faire
Bloquée par : O01 · Critère de la grille : démo 35 · Infos manquantes : seuil d'approbation ?
- [ ] Lecture du dataset
- [ ] Appel du modèle, sortie validée par schéma
- [ ] Journal relié aux sources
```

## Jalons

- 09h30 · squelette en ligne sur Vercel (sinon 10h05)
- 10h10 · Amdy prêt
- 10h50 · idée choisie
- 11h15 · fichiers du projet prêts, DESIGN.md validé
- 12h30 · premier run réel sur le dataset, en ligne
- 14h00 · parcours principal complet, en ligne
- 15h00 · wow en ligne, écran « Impact » avec les chiffres mesurés
- 15h30 · gel des fonctions, passe sécurité
- 16h20 · vidéo en ligne, README complet
- 16h30 · revue de code à deux (fiche 07)
- 16h45 · soumission BuilderBase
- 17h10 · tour 1 : à la table, app ouverte
- 18h45 · pitch répété deux fois
- 19h00 · finale

## Rôles (09h00)

- Zone Moteur : <Oscar>. Zone Interface : <Amdy>. Zone Récit : <Amdy>. Variante B : <oui ou non>.
- Parle pendant la démo : <qui>. Clique : <qui>.
- Va voir le jury à 10h00 : <qui>.

## Reprise

Si l'un de nous ne livre plus : l'autre reprend sa zone, et on coupe ses tâches les moins rentables.

## Oscar · moteur

### O00 · Squelette, dépôt, Vercel · à faire
Bloquée par : - · Critère : démo 35 (en ligne) · Infos manquantes : -
- [ ] Étape 1 de kaoly-lancement

### O01 · Lecture du dataset et client de l'API · à faire
Bloquée par : docs/API.md v1 · Critère : démo 35 · Infos manquantes : -
- [ ] Chargement typé des fichiers de `data/`
- [ ] Une fonction par route de docs/API.md
- [ ] `NEXT_PUBLIC_USE_MOCKS=1` renvoie les fausses données

## Amdy · interface et récit

### A01 · Page de référence /design · à faire
Bloquée par : DESIGN.md validé · Critère : démo 35 · Infos manquantes : -
- [ ] Couleurs, polices, espacements de DESIGN.md
- [ ] Composants shadcn de base, états vide, chargement, erreur

### A02 · Fausses données au format de docs/API.md · à faire
Bloquée par : docs/API.md v1 · Critère : démo 35 · Infos manquantes : -
- [ ] Une fausse donnée par route, tirée du vrai dataset

### X01 · Message et script du pitch · à faire
Bloquée par : idée choisie · Critère : démo 35 · Infos manquantes : langue du pitch
- [ ] Phrase à retenir (fiche 06)
- [ ] Script minuté

## À répartir (hors code)

README complet, vidéo, carte du code, soumission BuilderBase (X03, 16h45) : répartis à 14h00. Celui qui en prend une la déplace dans sa partie.
