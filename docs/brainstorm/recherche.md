# Ce qui existe dans le monde, et la place de Prome

> Recherche du matin, certains chiffres ont été corrigés depuis : voir `PROJET.md`.

Écrit par la session d'Amdy le 19.12 à 12h00.

Recherche rapide, faite en vingt minutes. La plupart des sources sont des pages de vendeurs : leurs chiffres ne sont pas vérifiés. Reddit et X n'ont pas pu être lus directement : les avis de techniciens cités ici sont rapportés par d'autres sites.

## 1. Brique par brique : qui le fait déjà

| Brique de Prome | Qui le fait déjà | Ce qu'ils ne font pas |
|---|---|---|
| **L'appel écouté en direct** | Aircall AI Assist Pro : transcription en direct, conseils pendant l'appel, scripts. Environ 49 $ par poste et par mois. **Brévane a déjà Aircall.** | Aircall suit un script. Il ne connaît ni la machine, ni ses pannes, ni les pièces, ni les techniciens |
| **Le technicien : voix, caméra, rapport** | États-Unis : ServiceTitan Field Pro (enregistre la visite, écrit le résumé, répond sur les notices), Zuper Glass (lunettes IA pour le chauffage et le froid), Meta avec Onsite (lunettes Ray-Ban pour artisans, annoncé en juillet 2026). Europe : VoiceLine (Munich, 10 M€ levés), AskWhiz (Roumanie), Workvoice (Pologne), Acturo (Allemagne) | Ils écrivent le rapport d'une visite. Ils ne relient pas ce rapport au reste de l'entreprise |
| **Deviner la panne et la pièce** | Aquant (États-Unis, Israël) : lit les comptes rendus libres, garde le savoir des anciens, propose la pièce. Vise les grands fabricants | Rien pour une PME de 150 personnes avec Sellsy, Sage et EBP |
| **Prévoir les pannes** | Avec capteurs : Carrier, Trane. Sans capteur : Vixxo (États-Unis) surveille les réparations répétées. Sa règle : 3 réparations en 90 jours, on inspecte | Les capteurs coûtent cher. Brévane n'a pas le droit d'investir |
| **Les pièces dans le camion** | Pratique connue : une liste par technicien, calculée sur 12 mois, en commençant par 30 à 80 pièces. BCG (2026) cite 40 % de reprises en moins chez un client | Personne ne montre l'effet testé sur le passé du client |
| **La boucle qui s'améliore** | Anthropic « dreaming » (mai 2026) : un agent relit ses sessions la nuit, repère ce qui se répète, range sa mémoire. Y Combinator demande des « company brain » (été 2026). Foundation Capital parle de « context graph » : garder la raison de chaque décision | Le risque connu : une conclusion fausse d'un agent devient une vérité de l'entreprise |
| **Chercher la cause** | En informatique : l'agent d'AWS teste plusieurs causes en parallèle, avec preuves pour et contre | Je n'ai rien trouvé de pareil pour le dépannage, ni de test sur le passé |

## 2. La Chine

- **Haier** : un assistant de service entraîné sur 760 000 cas réels, 293 situations couvertes.
- **Wanshifu** : un agent pour l'installation et la réparation, nourri par 200 millions de dossiers. Il donne un prix et propose un technicien.
- **Rokid** : des lunettes IA qui guident une réparation (projet de développeur, chiffres non vérifiés).
- Tout cela vise le particulier, pas une entreprise de dépannage.
- **Une leçon utile** : dans une étude chinoise de mars 2026, 52 % des gens abandonnent un appareil IA trop compliqué, et 70 % après 55 ans. Les techniciens de Brévane ont 45 ans de moyenne : un seul gros bouton.

## 3. Ce que disent les techniciens

Sur r/HVAC, d'après un comparateur : les plaintes les plus fortes contre ServiceTitan portent sur l'enregistrement obligatoire des appels et sur les fonctions vécues comme de la surveillance. Notre choix tient donc : le technicien allume la caméra lui-même, elle vise la machine, on garde le rapport et pas la vidéo.

BCG écrit aussi que 70 % de la valeur vient de l'adoption par les équipes, pas du code.

## 4. Notre place

Chaque brique existe quelque part. Trois choses n'apparaissent nulle part dans ce que j'ai trouvé :

1. **Une règle n'entre dans la mémoire que si elle passe l'examen** sur les deux ans de l'entreprise. C'est la réponse au risque connu des « company brain ».
2. **Prome demande au terrain la preuve qui lui manque** : une photo, une mesure.
3. **Le problème monte jusqu'à la bonne personne**, avec un montant.

Et aucun de ces produits ne vise une PME française en sauvegarde, sans budget et sans changer ses outils.

## 5. Comment Prome améliore l'entreprise, en cinq étapes

| Étape | Ce qui se passe | Technologie |
|---|---|---|
| 1. Capter | Appel, photo, mail, message, bon d'intervention : tout devient un événement daté | Transcription en direct, lecture d'image, lecture de texte par un modèle |
| 2. Ranger | Chaque événement est rattaché à une machine, un client, un technicien. La raison de chaque décision est gardée | Une base d'événements (le « context graph ») |
| 3. Repérer | Compter ce qui se répète. Donner un risque à chaque machine. Comparer à une période témoin pour écarter les fausses corrélations | Statistiques simples, puis un modèle qui formule l'hypothèse |
| 4. Tester | Rejouer l'hypothèse sur l'année 1, la vérifier sur l'année 2, avec un mur de date. S'il manque une donnée, la demander au technicien | Backtest, boucle de nuit |
| 5. Agir et mesurer | La décision part chez la bonne personne. Après son accord, on mesure l'effet. Sans effet, la règle est retirée | Journal des décisions |

**Ce que Prome sait déjà prévoir avec leurs données :**
- La machine fragile : 58 % de pannes dans l'année après trois pannes, contre 37 % sans panne.
- La pièce probable : dans les 3 premiers choix 59 % du temps.
- Le pic d'été : environ 1 600 pannes en juillet contre 750 à 950 l'hiver.
- Le client qui rappellera : 60 % des clients en panne un été le sont l'été suivant, contre 42 % des autres.

**Ce qu'il ne sait pas prévoir :** l'effet domino entre machines d'un même client. Testé, absent.

## 6. Trois choses à retenir

1. **La question du jury sur Aircall.** Réponse : « Aircall entend l'appel. Prome sait quoi en faire : la machine, la pièce, le technicien. On peut se brancher dessus. »
2. **Le mot du moment.** « Company brain » est demandé par Y Combinator et utilisé par Kaoly. Notre version : un cerveau d'entreprise qui vérifie ce qu'il apprend.
3. **Pour le moteur.** Le « dreaming » d'Anthropic est en accès limité : ne pas en dépendre aujourd'hui. Une boucle simple suffit : relire, proposer une règle, la tester, la garder ou la rejeter.

## Sources

- Aircall AI Assist Pro : https://aircall.io/products/ai/ai-assist-pro/ et https://justcall.io/blog/?p=40816
- Assistance en direct, délais de transcription : https://www.assemblyai.com/blog/what-is-real-time-agent-assist
- ServiceTitan Field Pro et Atlas : https://www.servicetitan.com/blog/field-pro-ai-voice-agent-product-update et https://www.servicetitan.com/blog/field-pro-tech-productivity
- Avis de techniciens rapportés : https://fieldservicecompare.com/articles/servicetitan-review-2026/
- Zuper Glass : https://www.zuper.co/zuper-glass
- Meta et Onsite : https://about.fb.com/news/2026/07/ai-glasses-are-helping-people-work-learn-and-live-more-independently/
- Lunettes au travail, limites : https://itwire.com/guest-articles/guest-opinion/smart-glasses-at-work-how-wearable-ai-is-changing-the-way-tech-teams-get-things-done
- VoiceLine : https://thenextweb.com/news/voiceline-raises-e10m-to-scale-its-voice-ai-platform-for-frontline-enterprise-teams
- AskWhiz : https://dealroom.co/news/180251-askwhiz-raises-600-000-to-put-an-ai-assistant-in-technicians-hands/
- Workvoice : https://dealroom.co/news/181141-poland-s-workvoice-lands-pre-seed-to-cut-technicians-paperwork/
- Acturo : https://dealroom.co/news/180446-jungheinrich-spins-out-acturo-with-1-8m-for-an-ai-service-engineer/
- Reonic : https://thenextweb.com/news/reonic-40m-series-b-ai-installers
- Aquant : https://www.aquant.ai et https://www.globenewswire.com/news-release/2026/02/19/3241231/0/en/Aquant-s-2026-Field-Service-Benchmark-Companies-Can-Unlock-up-to-26-in-Service-Cost-Savings-by-Scaling-Knowledge-Across-the-Workforce.html
- Vixxo, prévoir sans capteur : https://www.vixxo.com/facilities-management-news/how-cstores-use-ai-to-prevent-equipment-failures
- Froid et IA : https://www.achrnews.com/articles/165353-how-artificial-intelligence-is-changing-the-refrigeration-industry
- Pièces dans les camions : https://www.simprogroup.com/blog/hvac-inventory-management-best-practices et https://enterprisedna.co/resources/guides/trades-parts-inventory-management
- BCG 2026 : https://www.bcg.com/publications/2026/reinventing-service-operations-with-ai
- Anthropic « dreaming » : https://claude.com/changelog/managed-agents-dreaming-preview et https://claude.com/resources/articles/new-in-claude-managed-agents
- Y Combinator, « Company Brain » : https://ycombinator.com/rfs et https://www.cognitute.org/insights/y-combinator-rfs-ai-services-company-brain
- « Context graph » et ses risques : https://superkind.ai/blog/context-graph et https://www.maximem.ai/blog/what-is-a-company-brain
- Agents qui cherchent la cause : https://aws.amazon.com/jp/blogs/devops/how-aws-devops-agent-uses-multi-agent-reasoning-to-find-root-causes/ et https://arxiv.org/pdf/2601.22208
- Chine, Wanshifu : https://36kr.jp/488191/
- Chine, Haier : https://news.mydrivers.com/1/1094/1094732.htm
- Chine, Rokid : https://developer.cloud.tencent.com/article/2596080
- Chine, étude sur l'abandon : https://www.zhihu.com/tardis/jm/ans/2036215607616599995
