/* Deck Prome, finale du 19.12.2026. Moteur repris du skill deck-oscar : une timeline GSAP par slide, un clic par étape.
   Touches : voir LISEZMOI.md. ?shot=1 : chaque slide à son état final. ?lang=fr : français. */

/* ===== PRIX, le même que docs/CONTRAT.md et le devis. Vide = rien ne s'affiche. ===== */
const A_REMPLIR = {
  prixEssai: { fr: '1\u00a0000\u00a0€', en: '€1,000' },   // 4 semaines, 10 camions, installation comprise, pièces en plus
  prixMois:  { fr: '20 €', en: '€20' },     // ensuite, par camion et par mois. 44 camions de Paris : 880 € par mois, 10 560 € par an
  raison:    { fr: '62 visites de plus par an suffisent à le payer, sur environ 300 créneaux libérés. Estimé, pour 44 camions.',
               en: '62 extra visits a year pay for it, out of about 300 freed slots. Estimated, for 44 vans.' },
};
/* Les quatre fuites, du 01.12.2025 au 30.11.2026, aux tarifs de Brévane. LE SEUL ENDROIT où changer ces montants : le total se calcule. */
const FUITES = [
  { m: 425650 },                    // 5 560 déplacements de retour, jamais facturés : portés par les points
  { m: 165778 },                    // main-d'œuvre offerte sur 1 448 retours sous contrat : portée par les points
  { m: 118858, en: 'lapsed service contracts', fr: 'de contrats d\u2019entretien échus' },      // 223 contrats, net des dépannages dus depuis
  { m: 96310, en: 'work done, never invoiced', fr: 'de travail fait, jamais facturé' },     // 472 visites
];   // total 806 596. Les deux premières : 591 428, soit 73 %. Une seule cause : revenir
/* Dernière slide : le QR code du site est toujours là. Celui de l'app iPhone (TestFlight) attend que le lien accepte les testeurs : passe à true, ou appuie sur Q. */
const IPHONE_OUVERT = false;
const HEURES = 520;                 // 300 retours x 104,4 min / 60 = 522 h, estimé (calculs/calcul_retours.py)
const JOURS = Math.round(HEURES / 7); // 74 jours de 7 h, soit 15 semaines de 35 h
/* Ce que Prome coûte, ce qui revient. Source : docs/CHIFFRES.md, parties 1, 2 et 4. Un billet = 100 €. LE SEUL ENDROIT où changer ces montants. */
const CAISSE = [
  { m: 10560, pal: 'acier', x: 120 },   // 44 camions x 20 € x 12 mois
  { m: 9931, pal: 'acier', x: 385 },    // 484 pièces pour 44 camions
  { m: 51300, pal: 'vert', x: 720 },    // 300 créneaux x 171 €, si tous sont remplis. Estimé
  { m: 61211, pal: 'vert', x: 985 },    // 293 visites encore facturables au 01.12.2026 : GET /api/pertes, aFaireLundi
];
const APP = 'https://prome-plum.vercel.app/appel';

/* ===== TOUS LES TEXTES ===== */
const TEXTES = {
fr: {
  nav1: 'Le problème', nav2: 'Prome', nav3: 'La démo', navB: 'La boucle', nav4: 'Ce qui vous revient', nav5: 'Le contrat', nav6: 'Vos questions', 's6.kaoly': 'Conçu pour Kaoly',
  's6.siteT': 'Essayez Prome', 's6.siteD': 'L\u2019écran du technicien, rien à installer', 's6.iosT': 'Sur iPhone', 's6.iosD': 'Avec TestFlight, puis Prome',
  's1.b1': 'Il vous faut 1 million', 's1.b2': 'd\u2019euros de plus par an.',
  's1.srcB': 'Comité de direction de Brévane, 19 novembre 2026 : environ 1 M€ de résultat par an de mieux.',
  's1.legA': 'Chaque billet est un camion qui revient : environ 106 €.', 's1.legB': 'par an s\u2019échappent, à vos propres prix',
  's1.c1': 'Les trois quarts ont une seule cause :', 's1.c2': 'revenir.',
  's1.srcA': 'Un billet : un retour, son déplacement et sa main-d\u2019œuvre offerte sous contrat. Fichiers et tarifs de Brévane, 01.12.2025 au 30.11.2026. Ce qui s\u2019échappe, pas ce que Prome promet.',
  's1.cite': '« Je n\u2019ai pas de chiffre pour chacune. »', 's1.qui': 'Le directeur financier de Brévane, sur les causes',
  's1.voici': 'Maintenant, vous en avez un.',
  's1.titre': 'Tout commence par une machine à glaçons',
  's1.dep': 'déplacements', 's1.tech': 'techniciens différents', 's1.pompe': 'fois, la pompe de vidange a été changée',
  's1.neuf': 'découvre la machine',
  's1.src': 'Fichiers de Brévane. Crêpes & Co, machine EQ-242112.',
  's2.slogan': 'On n\u2019y revient pas.', 's2.lu': 'Ce qu\u2019un technicien apprend, le suivant le sait.',
  's3.bandeau': 'Service client et planning', 's3.titre': 'Un client appelle.', 's3.bouton': 'Ouvrir Prome',
  's3.secours': 'Capture réelle de l\u2019application, 19.12.2026 à 14h45. Données d\u2019exemple. Portrait et photo générés par IA.',
  'sb.titre': 'Un cerveau nourri par chaque réparation',
  'sb.e1': 'Prome propose trois pièces', 'sb.e2': 'Une personne décide', 'sb.e3': 'Le technicien raconte', 'sb.e4': 'Prome teste la leçon',
  'sb.idees': '14 idées testées sur votre passé. Une gardée.',
  'sb.mesure': 'Sur 100 pannes, la pièce posée était dans ses trois propositions',
  'sb.n1': 'fois, son premier mois', 'sb.n2': 'fois, après un an de réparations', 'sb.n3': 'fois, avec une leçon trouvée seul',
  'sb.src': 'Rejoué sur l\u2019historique de Brévane. 22 : décembre 2024, 252 pannes. 57 et 71 : 3 865 pannes de l\u2019année suivante, jamais vues pendant l\u2019apprentissage.',
  's4.titre': 'Ce qui vous revient',
  's4.env': 'Environ', 's4.heures': 'heures',
  's4.quoi': 'de route et de travail rendues chaque année',
  's4.effetN': '300', 's4.effet': 'retours évités par an, environ', 's4.dureeN': '104', 's4.duree': 'minutes par retour, trajet compris',
  's4.lecture': '15 semaines de travail d\u2019un technicien. Un carré : un jour.',
  's4.srcT': 'Estimé : simulation sur les visites de Paris, du 01.12.2025 au 30.11.2026. 520 heures, en journées de 7 heures.',
  's4.paye': 'Vous payez', 's4.recoit': 'Cela peut rapporter',
  's4.P': [['', 'Prome pour 44 camions, chaque année'], ['', 'de pièces pour les camions, la première année'], ['jusqu\u2019à', 'par an, si chaque créneau libéré est rempli. Estimé'], ['', '293 visites finies, encore à facturer. Une partie partirait de toute façon']],
  's4.rappel': '+ 520 heures', 's4.rappelD': '15 semaines de technicien par an',
  's4.srcA': 'Un billet : 100 €, hors taxes. L\u2019essai à 1 000 € s\u2019ajoute. Créneaux : 300 x 171 €, la visite la moins chère à Paris. Visites à facturer : liste de Prome au 01.12.2026.',
  's4.essai': 'Essayez 4 semaines, sur 10 camions',
  's5.titre': 'L\u2019essai : 4 semaines, 10 camions', 's5.parties': 'Entre Brévane Froid & Cuisine et Prome',
  's5.recoit': 'Ce que Brévane reçoit', 's5.regles': 'Nos règles',
  's5.L1': ['La fiche et la gravité, proposées à chaque appel', 'Trois pièces probables, et où elles sont', 'Le brief du technicien, avant sa visite', 'Le compte rendu, à partir d\u2019une phrase dictée'],
  's5.L2': ['Prome lit vos fichiers, il n\u2019y écrit rien', 'Prome propose, une personne valide', 'Aucune note sur un technicien', 'À la fin, on compte les pièces qui étaient à bord'],
  's5.prixEssai': 'L\u2019essai : installation comprise, pièces en plus', 's5.prixMois': 'Ensuite, par camion et par mois',
  's5.pourB': 'Pour Brévane', 's5.pourP': 'Pour Prome, Oscar Arnett-Azar et Amdy Bouviala',
},
en: {
  nav1: 'The problem', nav2: 'Prome', nav3: 'The demo', navB: 'The loop', nav4: 'What you get back', nav5: 'The contract', nav6: 'Your questions', 's6.kaoly': 'Built for Kaoly',
  's6.siteT': 'Scan to try it', 's6.siteD': 'The technician\u2019s screen, nothing to install', 's6.iosT': 'On iPhone', 's6.iosD': 'With TestFlight, then Prome',
  's1.b1': 'Your board needs', 's1.b2': '€1 million more a year.',
  's1.srcB': 'Brévane management committee, 19 November 2026: about €1 million a year of better results.',
  's1.legA': 'Every note is a van going back: about €106.', 's1.legB': 'a year is leaking, at your own prices',
  's1.c1': 'Three quarters of it has one cause:', 's1.c2': 'going back.',
  's1.srcA': 'One note: one return visit, its travel and the labour given free under contract. Brévane\u2019s own files and rates, 1 Dec 2025 to 30 Nov 2026. What leaks, not what Prome promises.',
  's1.cite': '\u201cI don\u2019t have a figure for each.\u201d', 's1.qui': 'Brévane\u2019s CFO, on the causes',
  's1.voici': 'Now you have one.',
  's1.titre': 'It starts with one ice machine',
  's1.dep': 'visits', 's1.tech': 'different technicians', 's1.pompe': 'times, the drain pump was replaced',
  's1.neuf': 'first time here',
  's1.src': 'Brévane\u2019s own files. Crêpes & Co, machine EQ-242112.',
  's2.slogan': 'No going back.', 's2.lu': 'What one technician learns, the next one knows.',
  's3.bandeau': 'Customer service and planning', 's3.titre': 'A customer calls.', 's3.bouton': 'Open Prome',
  's3.secours': 'Real screenshot of the app, 19 December 2026, 2:45 pm. Example data. Portrait and photo are AI-generated.',
  'sb.titre': 'A brain fed by every repair',
  'sb.e1': 'Prome suggests three parts', 'sb.e2': 'A person decides', 'sb.e3': 'The technician reports', 'sb.e4': 'Prome tests the lesson',
  'sb.idees': '14 ideas tested on your past. One kept.',
  'sb.mesure': 'Out of 100 failures, the part fitted was one of its three suggestions',
  'sb.n1': 'times, in its first month', 'sb.n2': 'times, after one year of repairs', 'sb.n3': 'times, with a lesson it found by itself',
  'sb.src': 'Replayed on Brévane\u2019s own history. 22: December 2024, 252 failures. 57 and 71: 3,865 failures from the following year, never seen while learning.',
  's4.titre': 'What you get back',
  's4.env': 'About', 's4.heures': 'hours',
  's4.quoi': 'of driving and work, given back every year',
  's4.effetN': '300', 's4.effet': 'return visits avoided a year, roughly', 's4.dureeN': '104', 's4.duree': 'minutes for each one, travel included',
  's4.lecture': '15 weeks of a technician\u2019s work. One square: one day.',
  's4.srcT': 'Estimated: simulated on the Paris visits, 1 Dec 2025 to 30 Nov 2026. 520 hours, in 7-hour days.',
  's4.paye': 'You pay', 's4.recoit': 'It can bring back',
  's4.P': [['', 'Prome for 44 vans, every year'], ['', 'of parts for the vans, the first year'], ['up to', 'a year, if every freed slot is filled. Estimated'], ['', '293 finished visits, still to invoice. Some would go out anyway']],
  's4.rappel': '+ 520 hours', 's4.rappelD': '15 technician weeks, every year',
  's4.srcA': 'One note: €100, before tax. The €1,000 trial comes on top. Slots: 300 x €171, the lowest price of a visit in Paris. Visits to invoice: listed by Prome on 1 Dec 2026.',
  's4.essai': 'Try it for 4 weeks, on 10 vans',
  's5.titre': 'The trial: 4 weeks, 10 vans', 's5.parties': 'Between Brévane Froid & Cuisine and Prome',
  's5.recoit': 'What Brévane gets', 's5.regles': 'Our rules',
  's5.L1': ['Job sheet and urgency, suggested on every call', 'Three likely parts, and where they are', 'The technician\u2019s brief, before the visit', 'The report, from one dictated sentence'],
  's5.L2': ['Prome reads your files and writes nothing in them', 'Prome suggests, a person approves', 'No technician is ever scored', 'At the end, we count the parts that were on board'],
  's5.prixEssai': 'The trial: set-up included, parts not included', 's5.prixMois': 'Then, per van and per month',
  's5.pourB': 'For Brévane', 's5.pourP': 'For Prome, Oscar Arnett-Azar and Amdy Bouviala',
}};

/* Les 13 visites de EQ-242112, dans l'ordre. n = le technicien n'était jamais venu sur cette machine. p = pompe changée. */
const VISITES = [
  ['17.03.2025', 'Plus de glaçons, porte mal fermée', 'No ice, door left ajar', 1],
  ['18.06.2025', 'Condenseur encrassé, nettoyé', 'Clogged condenser, cleaned', 1],
  ['17.07.2025', 'Électrovanne à commander', 'Solenoid valve to order', 1],
  ['23.07.2025', 'Électrovanne remplacée', 'Solenoid valve replaced', 1],
  ['23.10.2025', 'Condenseur encrassé, nettoyé', 'Clogged condenser, cleaned', 0],
  ['07.11.2025', 'Pompe de vidange à commander', 'Drain pump to order', 1],
  ['10.11.2025', 'Pompe de vidange changée', 'Drain pump replaced', 1, 'p'],
  ['12.02.2026', 'Pompe de vidange à commander', 'Drain pump to order', 1],
  ['16.02.2026', 'Pompe de vidange changée', 'Drain pump replaced', 1, 'p'],
  ['24.04.2026', 'Pompe de vidange à commander', 'Drain pump to order', 1],
  ['27.04.2026', 'Pompe de vidange changée', 'Drain pump replaced', 0, 'p'],
  ['27.04.2026', 'Glaçons mal formés, raccords resserrés', 'Misshapen ice, fittings tightened', 1],
  ['19.08.2026', 'Client absent, rien de fait', 'Customer away, nothing done', 1],
];

const NOTES = {
en: {
  's-oubli': 'Your board needs one million euros more a year. [CLICK] Brévane\u2019s CFO lists the causes, and writes: I don\u2019t have a figure for each. [CLICK] Every note is a van going back to a customer. Five thousand five hundred and sixty times in one year. [CLICK] Now you have one. More than eight hundred thousand euros a year is leaking, at your own prices. Three quarters of it has one cause: going back. [CLICK] It starts with one ice machine. Thirteen visits, eleven technicians, and the drain pump replaced three times.',
  's-prome': 'Every repair teaches something. Then the company forgets it. So we built Prome. No going back. What one technician learns, the next one knows.',
  's-app': 'Let\u2019s call. I will call in French, because Brévane\u2019s customers do. [ENTER opens the app. No network: S shows the screenshot, and we say so.]',
  's-boucle': 'That call feeds the next one. Its first month, the part fitted was in its three suggestions twenty-two times out of a hundred. After one year, fifty-seven. [CLICK] Then it tested fourteen ideas by itself, on your past. It kept one. Seventy-one.',
  's-acheter': 'What do you get back? About five hundred and twenty hours a year: fifteen weeks of a technician. [CLICK] Fill those slots, and it is up to fifty-one thousand euros a year, for ten thousand. And sixty-one thousand euros of finished visits still have no invoice. Prome lists them today.',
  's-contrat': 'So here is the contract. Four weeks, ten vans. Prome suggests, your people decide. One thousand euros for the trial, set-up included, then twenty euros per van and per month. Sixty-two extra visits a year pay for it.',
  's-fin': 'Thank you. [Questions. This slide stays on.]',
},
fr: {
  's-oubli': 'Il vous faut un million d\u2019euros de plus par an. [CLIC] Le directeur financier de Brévane cite les causes, et écrit : je n\u2019ai pas de chiffre pour chacune. [CLIC] Chaque billet est un camion qui revient chez un client. Cinq mille cinq cent soixante fois en un an. [CLIC] Maintenant, vous en avez un. Plus de huit cent mille euros par an s\u2019échappent, à vos propres prix. Les trois quarts ont une seule cause : revenir. [CLIC] Tout commence par une machine à glaçons. Treize visites, onze techniciens, et la pompe de vidange changée trois fois.',
  's-prome': 'Chaque réparation apprend quelque chose. Puis l\u2019entreprise l\u2019oublie. On a créé Prome pour ça. On n\u2019y revient pas. Ce qu\u2019un technicien apprend, le suivant le sait.',
  's-app': 'Le plus simple, c\u2019est d\u2019appeler. [ENTRÉE ouvre l\u2019app. Pas de réseau : S montre la capture, et on le dit.]',
  's-boucle': 'Cet appel nourrit le suivant. Le premier mois, la pièce posée était dans ses trois propositions vingt-deux fois sur cent. Après un an, cinquante-sept. [CLIC] Puis il a testé quatorze idées tout seul, sur votre passé. Il en a gardé une. Soixante et onze.',
  's-acheter': 'Qu\u2019est-ce qui vous revient ? Environ cinq cent vingt heures par an : quinze semaines de technicien. [CLIC] Remplissez ces créneaux, et c\u2019est jusqu\u2019à cinquante et un mille euros par an, pour dix mille. Et soixante et un mille euros de visites finies n\u2019ont pas encore de facture. Prome en donne la liste aujourd\u2019hui.',
  's-contrat': 'Voici donc le contrat. Quatre semaines, dix camions. Prome propose, vos équipes décident. Mille euros pour l\u2019essai, installation comprise, puis vingt euros par camion et par mois. Soixante-deux visites de plus par an suffisent à le payer.',
  's-fin': 'Merci. [Questions. Cette slide reste à l\u2019écran.]',
}};

(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const STAGE = $('#stage'), FX = $('#fx');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches, SHOT = /[?&]shot=1/.test(location.search);
gsap.registerPlugin(CustomEase);
CustomEase.create('out', '0.23,1,0.32,1'); CustomEase.create('io', '0.77,0,0.175,1'); CustomEase.create('expo', '0.16,1,0.3,1');
gsap.defaults({ ease: 'out' });

let SC = 1, MX = 0, MY = 0, W = 1920, H = 1080;     // W x H : toute la fenêtre, à l'échelle de la scène. MX, MY : ce qui dépasse de chaque côté
function fit() {
  SC = Math.min(innerWidth / 1920, innerHeight / 1080); W = innerWidth / SC; H = innerHeight / SC; MX = (W - 1920) / 2; MY = (H - 1080) / 2;
  const ph = Math.max(W / 1920, H / 1080), v = { pas: 480 / ((devicePixelRatio || 1) * SC), mx: MX, my: MY, w: W, h: H, pw: 1920 * ph, ph: 1080 * ph };
  for (const k in v) STAGE.style.setProperty('--' + k, v[k] + 'px');
  STAGE.style.transform = `translate(${MX * SC}px,${MY * SC}px) scale(${SC})`;
}
const bords = (d = -MX) => `inset(${-MY}px ${d}px ${-MY}px ${-MX}px)`;                       // toute la hauteur, depuis le bord gauche, jusqu'à d du bord droit de la scène
const loin = (x, y) => 40 + Math.hypot(Math.max(x + MX, 1920 + MX - x), Math.max(y + MY, 1080 + MY - y));   // le rayon qui atteint le coin le plus éloigné
addEventListener('resize', fit); fit();
function R(el) { const r = el.getBoundingClientRect(), s = STAGE.getBoundingClientRect(); return { x: (r.left - s.left) / SC, y: (r.top - s.top) / SC, w: r.width / SC, h: r.height / SC }; }
function stop(tl) { tl._stops.push(tl.duration()); tl.addPause(); }

/* ---------- langue ---------- */
let LANG = /[?&]lang=fr/.test(location.search) ? 'fr' : 'en';   // anglais par défaut (décision d'Oscar)
const T = k => TEXTES[LANG][k];
const euros = v => (LANG === 'fr' ? Math.round(v).toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0€' : '€' + Math.round(v).toLocaleString('en-US'));

/* ---------- l'argent qui tombe : 5 560 retours réels, un billet chacun (points.js, billets.js) ----------
   L'état S est animé par GSAP ; l'image et le compteur sont redessinés depuis S à chaque tic. Donc toujours justes,
   même quand un clic saute l'animation ou qu'on revient en arrière.
   ville : quelques billets flottent dans le noir. annee : chacun tombe à sa date, sur la pile de son mois. eteint : tout s'éteint sauf un. */
const S = { ville: 0, annee: 0, f3: 0, f4: 0, eteint: 0, grossit: 0, voile: 1 };
const BAS = 966, VOL = .13, LP = 124, BARRE_Y = 402, EN_L_AIR = 11;     // EN_L_AIR : un billet sur 11 est dessiné en vol, tous sont comptés et posés
const MOIS = Array.from({ length: 12 }, (_, k) => ({ x: 120 + k * (1680 - LP) / 11, n: 0 }));
const PTS = (() => {
  const al = BILLETS.hasard(20261219), out = []; let i = 0, somme = 0;
  POINTS.n.forEach((n, j) => { const dt = new Date(Date.UTC(2025, 11, 1 + j)), mo = (dt.getUTCFullYear() - 2025) * 12 + dt.getUTCMonth() - 11;
    for (let k = 0; k < n; k++, i++) { somme += POINTS.v[i]; out.push({ j, mo, r: MOIS[mo].n++, t0: (j + k / n) / 365 * (1 - VOL), cumul: somme, q: [al(), al(), al(), al()] }); } });
  return out; })();
const DY = 424 / Math.max(...MOIS.map(m => m.n));                       // la plus haute pile s'arrête sous la phrase « going back »
const LC = 190, BASC = 846, DYC = 396 / 612;                             // les piles de la slide des gains
const DOTS_TOTAL = FUITES[0].m + FUITES[1].m, TOTAL = FUITES.reduce((s, f) => s + f.m, 0), ELU = PTS[POINTS.elu];
ELU.x = MOIS[ELU.mo].x; ELU.y = BAS - (ELU.r + 1) * DY;
const ELU_W = 300, ELU_X = ELU.x + LP / 2 - ELU_W / 2, ELU_Y = 560;     // où le billet élu se tourne vers la salle
const AMBIANCE = (() => { const al = BILLETS.hasard(77); return Array.from({ length: 30 }, (_, i) => { const d = i < 5 ? .8 + al() * .2 : al() * .55;   // d : 0 loin, 1 tout près
  return { d, w: 70 + d * d * 420, x: (i % 10 + al()) * 192, s: al() * 1700, v: 26 + d * 74, a: al() * 6.28, b: al() * 6.28 }; }).sort((a, b) => a.d - b.d); })();
const nuit = { cv: $('#nuit'), sale: true, sig: '', pret: false };
function tailleNuit() {
  const k = SC * Math.min(2, devicePixelRatio || 1); nuit.k = k; nuit.sale = true;
  [nuit.cv, $('#caisse'), $('#flux')].forEach(c => { c.width = Math.round(W * k); c.height = Math.round(H * k); });
  nuit.F = BILLETS.face('braise', 200, k); nuit.G = BILLETS.face('braise', ELU_W, k); nuit.loin = BILLETS.face('braise', 160, k, 1); nuit.pres = BILLETS.face('braise', 490, k / 2, 9);
  MOIS.forEach((m, i) => { m.P = BILLETS.pile('braise', LP, m.n, DY, k, 500 + i); });
  CAISSE.forEach((c, i) => { c.n = Math.round(c.m / 100); c.F = BILLETS.face(c.pal, 260, k); c.P = BILLETS.pile(c.pal, LC, c.n, DYC, k, 900 + i);
    const al = BILLETS.hasard(60 + i); c.q = c.q || Array.from({ length: c.n }, () => [al(), al(), al(), al()]); });
}
function vider(c) { c.setTransform(nuit.k, 0, 0, nuit.k, MX * nuit.k, MY * nuit.k); c.globalAlpha = 1; c.clearRect(-MX, -MY, W, H); }   // la toile couvre la fenêtre, l'origine reste celle de la scène
let relance; addEventListener('resize', () => { clearTimeout(relance); relance = setTimeout(tailleNuit, 120); });
function dessinerNuit() {
  if (!nuit.k || !$('#s-oubli').classList.contains('on')) return;
  const fige = REDUCED || SHOT, bouge = S.ville > 0 && S.annee < 1 && !fige, sig = [S.ville, S.annee, S.f3, S.f4, S.eteint, S.grossit, S.voile, LANG].join();
  if (!bouge && !nuit.sale && sig === nuit.sig) return;
  nuit.sig = sig; nuit.sale = false;
  const c = nuit.cv.getContext('2d'), T = fige ? 9 : performance.now() / 1000;
  vider(c);
  const reste = 1 - S.eteint;
  if (S.ville > 0 && S.annee < .12) for (const b of AMBIANCE) {            // l'ouverture : des billets tombent lentement, loin et tout près
    const F = b.d > .7 ? nuit.pres : nuit.loin, haut = H + b.w * 1.4, y = (b.s + b.v * T) % haut - b.w * .7 - MY, e = b.w / F.l;
    c.save(); c.globalAlpha = S.ville * (1 - S.annee / .12) * (b.d > .7 ? .34 : .3 + b.d * .5) * (y > 960 ? .4 : 1);
    c.translate(b.x * W / 1920 - MX + Math.sin(T * .45 + b.a) * 46, y); c.rotate(b.b + Math.sin(T * .38 + b.a) * .55); c.scale(e, e * (.22 + .78 * Math.abs(Math.cos(T * .62 + b.b))));
    c.drawImage(F, -F.l / 2 - F.marge, -F.l / 4 - F.marge, F.l + 2 * F.marge, F.l / 2 + 2 * F.marge); c.restore();
  }
  let poses = 0, jour = 0;
  if (S.annee > 0) {
    const h = new Array(12).fill(0), vol = [];
    PTS.forEach((p, i) => { const u = (S.annee - p.t0) / VOL; if (u >= 1) { poses++; jour = p.j; h[p.mo]++; } else if (u > 0 && i % EN_L_AIR === 0) vol.push(p, u); });
    if (reste > 0) {
      c.globalAlpha = reste; MOIS.forEach((m, k) => BILLETS.poser(c, m.P, nuit.F, m.x, BAS, h[k]));
      for (let i = vol.length - 2; i >= 0; i -= 2) { const p = vol[i], u = vol[i + 1]; BILLETS.tomber(c, nuit.F, LP, MOIS[p.mo].x, BAS - (p.r + 1) * DY, u, p.q, 1500, -120 - MY, true); }
    }
  }
  if (S.eteint > 0 && S.voile > 0) {                // un seul billet reste : il sort de sa pile et se tourne vers la salle
    const g = S.grossit, w = LP + (ELU_W - LP) * g, hh = LP * BILLETS.APLAT + (ELU_W / 2 - LP * BILLETS.APLAT) * g;
    c.globalAlpha = S.voile; c.drawImage(nuit.G, ELU.x + (ELU_X - ELU.x) * g, ELU.y + (ELU_Y - ELU.y) * g, w, hh);
  }
  const v = S.annee >= 1 ? DOTS_TOTAL : poses ? PTS[poses - 1].cumul : 0;
  if (S.annee > 0 && reste > 0) {                // la barre : les retours en braise, les deux autres fuites ensuite
    c.globalAlpha = reste * S.voile; let x = 120; const w = m => 1680 * m / TOTAL;
    c.fillStyle = '#e84524'; c.fillRect(x, BARRE_Y, w(v), 12); x += w(DOTS_TOTAL);
    c.fillStyle = '#9ba3aa'; c.fillRect(x + 4, BARRE_Y, Math.max(0, w(FUITES[2].m) * S.f3 - 4), 12); x += w(FUITES[2].m);
    c.fillStyle = '#5d646b'; c.fillRect(x + 4, BARRE_Y, Math.max(0, w(FUITES[3].m) * S.f4 - 4), 12);
  }
  $('#montant').textContent = euros(v + FUITES[2].m * S.f3 + FUITES[3].m * S.f4);
  $('#date').textContent = new Date(Date.UTC(2025, 11, 1 + (S.annee >= 1 ? 364 : jour))).toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
gsap.ticker.add(dessinerNuit);

/* ---------- ce qui revient : les heures, puis les piles (état G) ---------- */
const G = { h: 0, p: [0, 0, 0, 0], p0: 0, p1: 0, p2: 0, p3: 0 };
const gains = { sig: '' };
function dessinerGains() {
  if (!nuit.k || !$('#s-acheter').classList.contains('on')) return;
  const sig = [G.h, G.p0, G.p1, G.p2, G.p3, nuit.k, LANG].join(); if (sig === gains.sig) return; gains.sig = sig;
  $('#hN').textContent = String(Math.round(G.h));
  const jours = Math.round(G.h / HEURES * JOURS); $$('#semaines i').forEach((e, i) => e.classList.toggle('plein', i < jours));
  const c = $('#caisse').getContext('2d'); vider(c);
  const vol = .42;
  CAISSE.forEach((o, i) => { const a = G['p' + i]; let pose = 0; const air = [];
    for (let r = 0; r < o.n; r++) { const u = (a - r / o.n * (1 - vol)) / vol; if (u >= 1) pose++; else if (u > 0 && r % 16 === 0) air.push(r, u); }
    BILLETS.poser(c, o.P, o.F, o.x, BASC, pose);
    for (let k = air.length - 2; k >= 0; k -= 2) BILLETS.tomber(c, o.F, LC, o.x, BASC - (air[k] + 1) * DYC, air[k + 1], o.q[air[k]], 520, -160 - MY, true);
    $('#pile' + i + ' b').textContent = euros(a >= 1 ? o.m : Math.min(o.m, pose * 100)); });
}
gsap.ticker.add(dessinerGains);

/* ---------- la boucle : les réparations sortent du cerveau, font le tour, y reviennent (état B) ---------- */
const B = { piste: 0, flux: 0, idees: 0, garde: 0 };
const CB = { x: 640, y: 628, R: 268, r: 118 };       // centre du cerveau, rayon du tour, rayon du cerveau
const CHEMIN = (() => { const { x, y, R, r } = CB, p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), a = -62 * Math.PI / 180;
  p.setAttribute('d', `M${x} ${y - r * .6} C${x} ${y - R * .86} ${x + R * .12} ${y - R} ${x + R * Math.cos(a)} ${y + R * Math.sin(a)} A${R} ${R} 0 1 1 ${x - R} ${y} C${x - R} ${y - R * .62} ${x - R * .62} ${y - R * .52} ${x - r * .62} ${y - r * .3}`);
  const L = p.getTotalLength(), N = 600; return { d: p.getAttribute('d'), L, t: Array.from({ length: N + 1 }, (_, i) => { const q = p.getPointAtLength(L * i / N); return [q.x, q.y]; }) }; })();
const surPiste = u => { const t = CHEMIN.t, i = Math.min(t.length - 2, Math.max(0, Math.floor(u * (t.length - 1)))), a = t[i], b = t[i + 1]; return [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])]; };
const ENTREE = (() => { const t = CHEMIN.t; let i = t.length - 1; while (i && Math.hypot(t[i][0] - CB.x, t[i][1] - CB.y) < CB.r * 1.08 + 16) i--; return i / (t.length - 1); })();
const boucle = { sig: '', idees: (() => { const al = BILLETS.hasard(14); return Array.from({ length: 14 }, (_, i) => ({ x: CB.x - CB.R - 78 + (i % 7) * 26 - 78, y: 0, q: [al(), al(), al()] })); })() };
function dessinerBoucle() {
  if (!nuit.k || !$('#s-boucle').classList.contains('on')) return;
  const fige = REDUCED || SHOT, sig = [B.piste, B.flux, B.idees, B.garde, nuit.k].join(); if (fige && sig === boucle.sig) return; boucle.sig = sig;
  const c = $('#flux').getContext('2d'), T = fige ? 3.2 : performance.now() / 1000;
  vider(c);
  c.lineCap = 'round'; c.strokeStyle = 'rgba(155,163,170,.5)'; c.lineWidth = 3; c.beginPath();
  const fin = Math.floor(B.piste * (CHEMIN.t.length - 1)); for (let i = 0; i <= fin; i++) c[i ? 'lineTo' : 'moveTo'](CHEMIN.t[i][0], CHEMIN.t[i][1]); if (fin > 0) c.stroke();
  if (B.piste > .9) { const [x, y, a] = surPiste(ENTREE); c.save(); c.globalAlpha = (B.piste - .9) * 10; c.translate(x, y); c.rotate(a); c.strokeStyle = '#f5f2eb'; c.lineWidth = 5; c.lineJoin = 'round';   // le sens : tout revient au cerveau
    c.beginPath(); c.moveTo(-13, -13); c.lineTo(2, 0); c.lineTo(-13, 13); c.stroke(); c.restore(); }
  const fiche = (x, y, a, w, coul, al) => { c.save(); c.globalAlpha = al; c.translate(x, y); c.rotate(a); c.fillStyle = coul; c.beginPath(); c.roundRect(-w / 2, -w * .31, w, w * .62, 3); c.fill();
    c.fillStyle = 'rgba(11,11,12,.5)'; c.fillRect(-w * .32, -w * .14, w * .64, w * .08); c.fillRect(-w * .32, w * .05, w * .4, w * .08); c.restore(); };
  const N = 22;                                     // des fiches de réparation, pas des points : elles entrent dans le cerveau et il grossit
  if (B.flux > 0) for (let i = 0; i < N; i++) { const u = (i / N + T * .055) % 1, [x, y, a] = surPiste(u), bord = Math.max(0, Math.min(1, u / .05, (ENTREE - .012 - u) / .04));
    if (u < B.piste) fiche(x, y, a, 30 * (.5 + .5 * bord), B.garde > 0 && i % 2 ? '#5fd39b' : '#f5f2eb', B.flux * bord); }
  if (B.idees > 0 && B.garde < 1) boucle.idees.forEach((o, i) => {          // 14 idées : 13 tombent, une entre
    const ap = BILLETS.doux(B.idees * 2.2 - i * .06), ch = Math.max(0, B.idees * 2.2 - 1.15 - i * .035), x0 = 138 + (i % 7) * 35, y0 = CB.y + 96 + Math.floor(i / 7) * 36;
    if (i === 9) { const g = BILLETS.doux(B.garde), [px, py] = surPiste(.8 + .2 * g), m = Math.min(1, g * 3); fiche(x0 + (px - x0) * m, y0 + (py - y0) * m, 0, 28 + 14 * Math.sin(Math.min(1, g * 1.4) * 3.14), '#5fd39b', ap); }
    else fiche(x0 + (o.q[0] - .5) * 60 * ch, y0 + 900 * ch * ch, (o.q[1] - .5) * 5 * ch, 30, '#c3c9ce', ap * Math.max(0, 1 - ch * 1.3)); });
}
gsap.ticker.add(dessinerBoucle);

function poserTextes() {
  document.documentElement.lang = LANG;
  $$('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); });
  [1, 2].forEach(k => { const f = FUITES[k + 1]; $('#plus' + k).innerHTML = `<b class="num">+ ${euros(f.m)}</b><span>${f[LANG]}</span>`; });
  $('#mois').innerHTML = MOIS.map((m, k) => `<li style="left:${m.x}px">${new Date(Date.UTC(2025, 11 + k, 1)).toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short', timeZone: 'UTC' })}</li>`).join('');
  nuit.sale = true; gains.sig = boucle.sig = '';
  $('#semaines').innerHTML = '<i></i>'.repeat(260);
  $('#piles').innerHTML = T('s4.P').map(([av, ap], i) => `<li id="pile${i}" style="left:${CAISSE[i].x}px;width:${i === 3 ? 235 : 240}px"><p class="haut" style="bottom:${1080 - BASC + Math.round(CAISSE[i].m / 100) * DYC + 44}px"><small>${av}</small><b class="num">${euros(CAISSE[i].m)}</b></p><span>${ap}</span></li>`).join('');
  $('#visites').innerHTML = VISITES.map(([d, fr, en, n, p]) => `<li class="${p ? 'pompe' : ''}">${p ? '<i class="trait"></i>' : ''}<time>${d}</time><span class="quoi">${LANG === 'fr' ? fr : en}</span><span class="neuf">${n ? T('s1.neuf') : ''}</span></li>`).join('');
  [['#recoit', 's5.L1'], ['#regles', 's5.L2']].forEach(([q, k]) => { $(q).innerHTML = T(k).map(x => `<li>${x}</li>`).join(''); });
  const val = k => (/[?&]prix=test/.test(location.search) ? (k === 'raison' ? 'Essai d\u2019affichage, aucun prix décidé.' : '000 €') : A_REMPLIR[k][LANG] || A_REMPLIR[k].fr);
  const pe = val('prixEssai'), pm = val('prixMois');
  $('#prix').hidden = !(pe || pm); $('#contrat').classList.toggle('avecprix', !!(pe || pm));
  $('#pEssai').hidden = !pe; $('#pEssai b').textContent = pe; $('#pMois').hidden = !pm; $('#pMois b').textContent = pm;
  $('#pRaison').textContent = val('raison');
}

/* ---------- slides ---------- */
const D = {}; function def(id, o) { D[id] = o; }
const monte = (tl, q, at, o = {}) => tl.fromTo(q, { opacity: 0, y: o.y || 14 }, { opacity: 1, y: 0, duration: o.d || .6, stagger: o.s || 0 }, at);

def('s-oubli', { build(tl, el) {
  const li = $$('#visites li'), n13 = $('#n13'), n11 = $('#n11'), RG = 10, LG = R(li[RG]);   // RG : la visite du 27.04.2026, celle du billet élu
  tl.set(['#daf', '#choc', '#machine', '#graine'], { opacity: 0 }, 0);
  // 1. Le besoin. Derrière, des camions circulent dans le noir
  tl.set(S, { ville: 0, annee: 0, f3: 0, f4: 0, eteint: 0, grossit: 0, voile: 1 }, 0);
  tl.fromTo(S, { ville: 0 }, { ville: 1, duration: 1.6, ease: 'none' }, .1);
  tl.fromTo($$('#besoin .phrase1 .mask > span'), { yPercent: 112 }, { yPercent: 0, duration: .9, stagger: .13, ease: 'expo' }, .15);
  tl.fromTo([$('.coin', el), '#besoin .source'], { opacity: 0 }, { opacity: 1, duration: .5 }, .9);
  stop(tl);
  // 2. La phrase du directeur financier pose la question
  let t = tl.duration();
  tl.to('#besoin', { opacity: 0, y: -24, duration: .3, ease: 'power2.in' }, t);
  tl.set('#daf', { opacity: 1 }, t + .3);
  monte(tl, ['#daf .cite', '#daf .qui'], t + .3, { s: .15 });
  stop(tl);
  // 3. Les retours réels tombent sur l'année, jour après jour. Le compteur monte avec eux
  t = tl.duration();
  tl.to('#daf', { opacity: 0, y: -24, duration: .3, ease: 'power2.in' }, t);
  tl.set('#choc', { opacity: 1 }, t + .3); tl.set(['#legB', '#reponse', '#cause'], { opacity: 0 }, 0);
  monte(tl, ['#montant', '#date'], t + .3); monte(tl, '#legA', t + .6);
  tl.fromTo($$('#mois li'), { opacity: 0 }, { opacity: 1, duration: .4, stagger: .04 }, t + .5);
  tl.fromTo($('#choc .source'), { opacity: 0 }, { opacity: 1, duration: .5 }, t + 1);
  tl.to(S, { annee: 1, duration: 8, ease: 'none' }, t + .3);
  stop(tl);
  // 4. « Maintenant, vous en avez un. » Les deux autres fuites s'ajoutent, puis la cause
  t = tl.duration();
  tl.to(['#date', '#legA'], { opacity: 0, duration: .25 }, t);
  tl.set('#reponse', { opacity: 1 }, t + .25);
  monte(tl, '#voici', t + .25, { y: 20 }); monte(tl, '#legB', t + .35);
  monte(tl, '#plus1', t + .9); tl.to(S, { f3: 1, duration: .6, ease: 'io' }, t + .9);
  monte(tl, '#plus2', t + 1.6); tl.to(S, { f4: 1, duration: .6, ease: 'io' }, t + 1.6);
  monte(tl, '#cause', t + 3, { y: 20, d: .7 });
  stop(tl);
  // 5. Tous les billets s'éteignent sauf un : le retour du 27.04.2026. Il devient sa ligne dans l'historique de la machine.
  //    Puis les lignes, les deux comptes, puis la pompe changée trois fois (deux références : jamais « la même pompe »)
  t = tl.duration();
  const PAS = .1, T0 = t + 1.75, GR = '#graine';
  n13.textContent = n11.textContent = '0';
  tl.to('#choc', { opacity: 0, duration: .35, ease: 'power2.in' }, t);
  tl.to(S, { eteint: 1, duration: .5, ease: 'none' }, t); tl.to(S, { grossit: 1, duration: .7, ease: 'io' }, t + .2);
  tl.set(GR, { x: ELU_X, y: ELU_Y, width: ELU_W, height: ELU_W / 2, borderRadius: 6, opacity: 1 }, t + .95); tl.fromTo('#graine img', { opacity: 1 }, { opacity: 0, duration: .3, ease: 'none' }, t + 1.05); tl.set(S, { voile: 0 }, t + .95);
  tl.to(GR, { x: LG.x, y: LG.y, width: LG.w, height: LG.h, borderRadius: 4, duration: .7, ease: 'io' }, t + .95);
  tl.set(li[RG], { opacity: 1 }, t + 1.66);
  tl.to(GR, { x: LG.x - 24, y: LG.y + 12, width: 5, height: 34, borderRadius: 0, duration: .5, ease: 'expo' }, t + 1.7);
  tl.set($('.trait', li[RG]), { scaleY: 1 }, t + 2.2); tl.set(GR, { opacity: 0 }, t + 2.2);
  tl.set('#machine', { opacity: 1 }, t + .95); tl.set(li, { opacity: 0 }, 0);
  monte(tl, $('.title', el), t + 1.45); monte(tl, $$('#cas .gros:not(.alerte)'), t + 1.55, { s: .1 });
  tl.fromTo($('#machine .source'), { opacity: 0 }, { opacity: 1, duration: .5 }, t + 1.8);
  li.forEach((l, i) => { if (i !== RG) tl.fromTo(l, { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: .35 }, T0 + i * PAS); });
  VISITES.forEach((v, i) => { const at = T0 + i * PAS + .1;
    tl.set(n13, { textContent: String(i + 1) }, at);
    if (v[3]) tl.set(n11, { textContent: String(VISITES.slice(0, i + 1).filter(x => x[3]).length) }, at); });
  tl.set('#bloc3', { opacity: 0 }, 0); tl.set($$('.trait', el), { scaleY: 0 }, 0);
  const P = T0 + 13 * PAS + .9;
  tl.to(li.filter(l => !l.classList.contains('pompe')), { opacity: .26, duration: .4 }, P);
  tl.to($$('.trait', el), { scaleY: 1, duration: .35, stagger: .16 }, P + .1);
  monte(tl, '#bloc3', P + .3, { y: 20 });
} });

def('s-prome', { build(tl, el) {                     // l'emblème s'enroule, comme à l'accueil de l'application
  tl.fromTo('#arcA', { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.1, ease: 'io' }, 0);
  tl.fromTo('#arcB', { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.1, ease: 'io' }, .18);
  tl.fromTo('#vrille', { rotation: -216, scale: .84, svgOrigin: '50 50' }, { rotation: 0, scale: 1, duration: 1.5, ease: 'out' }, 0);
  tl.fromTo('#mot', { clipPath: 'inset(0 100% 0 0)', x: -90 }, { clipPath: 'inset(0 -6% 0 0)', x: 0, duration: .9, ease: 'expo' }, .85);
  tl.fromTo('#voile', { opacity: 0 }, { opacity: 1, duration: .8 }, .9);
  tl.fromTo($$('#slogan .mask > span'), { yPercent: 110 }, { yPercent: 0, duration: .9, stagger: .14, ease: 'expo' }, 1.35);
  monte(tl, '#lu', 1.95);
} });

def('s-app', { build(tl, el) {                       // le disque s'ouvre et devient le bouton
  const bt = $('#ouvrir'), orb = $('#orbe'), lib = $('.libelle', bt);
  tl.set(bt, { width: 240, marginLeft: -120 }, 0); tl.set(lib, { opacity: 0 }, 0);
  tl.fromTo(orb, { opacity: 0, scale: .55 }, { opacity: 1, scale: 1, duration: .5, ease: 'expo' }, .05);
  tl.to(bt, { width: 980, marginLeft: -490, duration: .65, ease: 'io' }, .4);
  tl.to(lib, { opacity: 1, duration: .35 }, .8);
  tl.fromTo($$('.rail .emb, .barre .titre', el), { opacity: 0 }, { opacity: 1, duration: .5 }, .2);
  monte(tl, $('.appel', el), .35, { y: 24 });
  tl.fromTo($('.adresse', el), { opacity: 0 }, { opacity: 1, duration: .5 }, 1.05);
}, enter() { sonder(); }, leave() { $('#secours').classList.remove('on'); } });

def('s-boucle', { build(tl, el) {                    // le tour se trace, les fiches circulent, le cerveau grossit avec ce qu'il apprend
  const li = $$('#etapesB li'), n = $$('#scores .gros');
  tl.set(B, { piste: 0, flux: 0, idees: 0, garde: 0 }, 0); tl.set(['#idees', n[2]], { opacity: 0 }, 0);
  monte(tl, $('.title', el), .1); tl.fromTo($('.coin', el), { opacity: 0 }, { opacity: 1, duration: .5 }, .4);
  tl.fromTo('#coeurO', { scale: .62 }, { scale: .74, duration: .6, ease: 'out' }, 0);
  tl.to(B, { piste: 1, duration: 2.4, ease: 'sine.inOut' }, .3); tl.to(B, { flux: 1, duration: .6, ease: 'none' }, .5);
  li.forEach((l, i) => monte(tl, l, .55 + i * .5, { d: .5 }));
  monte(tl, '#mesure', .9); monte(tl, n[0], 1.2);
  tl.to('#coeurO', { scale: .9, duration: 1.5, ease: 'io' }, 2.5); monte(tl, n[1], 2.9);
  tl.fromTo($('.source', el), { opacity: 0 }, { opacity: 1, duration: .5 }, 1.2);
  stop(tl);
  const t = tl.duration();
  tl.to(B, { idees: 1, duration: 3, ease: 'none' }, t); monte(tl, '#idees', t + .1);
  tl.to(B, { garde: 1, duration: 1.2, ease: 'none' }, t + 1.9);
  tl.fromTo('#halo', { scale: .9, opacity: 0 }, { scale: 1.5, opacity: 0, duration: .9, keyframes: { opacity: [0, .9, 0] } }, t + 2.95);
  tl.to('#coeurO', { scale: 1.08, duration: .7, ease: 'expo' }, t + 3);
  monte(tl, n[2], t + 3.1, { y: 24 });
} });

def('s-acheter', { build(tl, el) {                   // le temps d'abord, puis l'argent
  tl.set(['#argent', '#essai'], { opacity: 0 }, 0); tl.set(G, { h: 0, p0: 0, p1: 0, p2: 0, p3: 0 }, 0);
  monte(tl, $('.title', el), 0);
  monte(tl, $$('#temps > .vague'), .15, { s: .1 });
  tl.to(G, { h: HEURES, duration: 2.2, ease: 'sine.inOut' }, .5);
  monte(tl, $$('#temps .ligne'), 1.2, { s: .2 });
  stop(tl);
  const t = tl.duration(), piles = $$('#piles li');
  tl.to('#temps', { opacity: 0, y: -24, duration: .3, ease: 'power2.in' }, t);
  tl.set('#argent', { opacity: 1 }, t + .3); tl.set($$('#argent .chapo, #argent .rappel, #argent .source'), { opacity: 0 }, 0); tl.set(piles, { opacity: 0 }, 0);
  monte(tl, '#chapoP', t + .3); monte(tl, piles.slice(0, 2), t + .4, { s: .15 });
  tl.to(G, { p0: 1, duration: .8, ease: 'none' }, t + .3); tl.to(G, { p1: 1, duration: .8, ease: 'none' }, t + .5);
  monte(tl, '#chapoR', t + 1.3); monte(tl, piles.slice(2), t + 1.4, { s: .5 });
  tl.to(G, { p2: 1, duration: 2, ease: 'none' }, t + 1.3); tl.to(G, { p3: 1, duration: 2, ease: 'none' }, t + 1.9);
  tl.fromTo($('#argent .source'), { opacity: 0 }, { opacity: 1, duration: .5 }, t + 1.2);
  monte(tl, '#argent .rappel', t + 3.3);
  tl.fromTo('#essai', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6, ease: 'expo' }, t + 3.8);
} });

def('s-contrat', { build(tl, el) {
  tl.fromTo($$('.pan > *', el), { opacity: 0 }, { opacity: i => (i ? .5 : 1), duration: .7 }, 0);
  monte(tl, $$('.contrat > h2, .contrat > .parties', el), .05, { s: .08 });
  monte(tl, $$('.colonnes h3', el), .3);
  monte(tl, $$('.colonnes li', el), .4, { s: .05, d: .45 });
  monte(tl, $$('.prix > p', el), .95, { s: .1 });
  monte(tl, $('.signatures', el), 1.1);
  tl.fromTo($$('.signatures i', el), { scaleX: 0 }, { scaleX: 1, duration: .7, stagger: .15, ease: 'io' }, 1.2);
} });

let tour = null;                                    // la dernière slide vit pendant les questions : l'emblème fait un tour en 80 s
def('s-fin', { build(tl, el) {
  tl.fromTo('#finMot .mask > span', { yPercent: 112 }, { yPercent: 0, duration: .9, ease: 'expo' }, 0);
  tl.fromTo('#finSlogan .mask > span', { yPercent: 112 }, { yPercent: 0, duration: .9, ease: 'expo' }, .3);
  monte(tl, '#finKaoly', .9); monte(tl, '.qr', 1.2);
}, enter() { if (!REDUCED && !SHOT) tour = gsap.fromTo('#finTour', { rotation: 0 }, { rotation: 360, duration: 80, ease: 'none', repeat: -1 }); },
  leave() { if (tour) { tour.kill(); tour = null; } } });

/* ---------- transitions : b arrive à opacity 0, la transition la révèle et porte le label « in » ---------- */
const TR = {};
function trFade(a, b) { const tl = gsap.timeline(); tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: REDUCED ? .2 : .3, ease: 'none' }, 0); tl.addLabel('in', 0); return tl; }
function trDefault(a, b) { return trFade(a, b); }

/* 1 vers 2 : les treize visites oubliées se rallument, se condensent en traits et se rassemblent là où naît le logo. */
TR['s-oubli>s-prome'] = (a, b) => {
  const tl = gsap.timeline(), E = R($('#embleme')), C = { x: E.x + E.w / 2, y: E.y + E.h / 2 }, RAYON = 100, li = $$('#visites li');
  const g = document.createElement('div'); g.className = 'anneau'; FX.appendChild(g);
  Object.assign(g.style, { left: C.x + 'px', top: C.y + 'px' });
  const traits = li.map(l => { const q = R($('.quoi', l)), t = document.createElement('i'); g.appendChild(t);
    const r = document.createRange(); r.selectNodeContents($('.quoi', l)); const w = r.getBoundingClientRect().width / SC;
    gsap.set(t, { x: q.x - C.x, y: q.y + q.h / 2 - 2 - C.y, width: w, height: 4, opacity: 0 }); return t; });
  tl.to([$('.title', a), '#cas', $('#machine .source')], { opacity: 0, duration: .3 }, 0);
  tl.to(li, { opacity: 1, duration: .3, stagger: .03 }, 0);
  tl.to(li, { opacity: 0, duration: .3, stagger: .02 }, .6);
  tl.to(traits, { opacity: 1, duration: .2, stagger: .02 }, .6);
  const TOUR = 70 * Math.PI / 180;
  traits.forEach((t, i) => { const an = i / 13 * Math.PI * 2 - Math.PI / 2 - TOUR;
    tl.to(t, { x: Math.cos(an) * RAYON - 46, y: Math.sin(an) * RAYON - 17, width: 92, height: 34, rotation: an * 180 / Math.PI + 58, duration: .85, ease: 'io' }, .75 + i * .028); });
  tl.fromTo(g, { rotation: 0 }, { rotation: 70, duration: 1.25, ease: 'io' }, .75);
  tl.set(b, { opacity: 1, clipPath: `circle(0px at ${C.x}px ${C.y}px)` }, 1.75);
  tl.to(b, { clipPath: `circle(190px at ${C.x}px ${C.y}px)`, duration: .45, ease: 'out' }, 1.75);
  tl.to(traits, { opacity: 0, duration: .35, stagger: .03, ease: 'none' }, 1.85);
  tl.to(g, { rotation: 170, duration: .8, ease: 'out' }, 2);
  tl.to(b, { clipPath: `circle(${loin(C.x, C.y)}px at ${C.x}px ${C.y}px)`, duration: 1.1, ease: 'io' }, 2.35);
  tl.addLabel('in', 1.8);
  tl.call(() => g.remove(), null, 3);
  return tl;
};
/* 2 vers 3 : le verre se replie et devient le rail de l'application. L'emblème part dans un disque, qui devient le bouton. */
TR['s-prome>s-app'] = (a, b) => {
  const tl = gsap.timeline(), E = R($('#embleme')), o = document.createElement('div'); o.className = 'disque';
  const cx = 1014, cy = 640, D0 = E.w + 24; o.innerHTML = '<svg class="emb" viewBox="0 0 100 100"><use href="#emb"/></svg>'; FX.appendChild(o);
  const em = $('.emb', o);
  gsap.set(o, { left: 0, top: 0, width: D0, height: D0, x: E.x + E.w / 2 - D0 / 2, y: E.y + E.h / 2 - D0 / 2, backgroundColor: 'rgba(17,18,20,0)' }); gsap.set(em, { fontSize: E.w });
  gsap.set(a, { zIndex: 3 }); gsap.set(b, { opacity: 1 }); gsap.set(['#ouvrir', $('.rail .emb', b)], { opacity: 0 });
  tl.set('#embleme', { opacity: 0 }, 0);
  tl.to(['#slogan', '#lu', '#mot', '#voile'], { opacity: 0, duration: .3, ease: 'power2.in' }, 0);
  tl.to(o, { backgroundColor: 'rgba(17,18,20,1)', duration: .3, ease: 'none' }, .05);
  tl.fromTo(a, { clipPath: bords() }, { clipPath: bords(1812 + MX), duration: 1, ease: 'io' }, .2);
  tl.to(o, { x: cx - 120, y: cy - 120, width: 240, height: 240, duration: 1, ease: 'io' }, .25);
  tl.to(em, { fontSize: 100, rotation: 360, duration: 1, ease: 'io' }, .25);
  tl.set('#ouvrir', { opacity: 1 }, 1.25);
  tl.to(em, { opacity: 0, duration: .25, ease: 'none' }, 1.3);
  tl.to(o, { opacity: 0, duration: .2, ease: 'none' }, 1.3);
  tl.addLabel('in', 1.25);
  tl.call(() => { o.remove(); gsap.set(['#embleme', '#mot', '#slogan', '#lu', '#voile'], { opacity: 1 }); }, null, 1.6);
  return tl;
};
/* 3 vers 4 : l'orbe du bouton devient le cerveau. La nuit s'ouvre depuis lui. */
TR['s-app>s-boucle'] = (a, b) => {
  const tl = gsap.timeline(), E = R($('#orbe')), X = E.x + E.w / 2, Y = E.y + E.h / 2, taille = CB.r * 2;
  gsap.set(b, { opacity: 1, clipPath: `circle(${E.w / 2}px at ${X}px ${Y}px)` });
  tl.fromTo('#coeur', { x: X - CB.x, y: Y - CB.y, scale: E.w / (taille * .62) }, { x: 0, y: 0, scale: 1, duration: 1, ease: 'io' }, .1);
  tl.to(b, { clipPath: `circle(${loin(X, Y)}px at ${X}px ${Y}px)`, duration: 1, ease: 'io' }, .1);
  tl.addLabel('in', .5);
  tl.call(() => gsap.set('#coeur', { clearProps: 'transform' }), null, 1.15);
  return tl;
};
/* 4 vers 5 : ce que le cerveau a appris s'ouvre sur ce qui vous revient. */
TR['s-boucle>s-acheter'] = (a, b) => {
  const tl = gsap.timeline();
  gsap.set(b, { opacity: 1, clipPath: `circle(0px at ${CB.x}px ${CB.y}px)` });
  tl.to(b, { clipPath: `circle(${loin(CB.x, CB.y)}px at ${CB.x}px ${CB.y}px)`, duration: .95, ease: 'io' }, 0);
  tl.addLabel('in', .45); return tl;
};
/* 5 vers 6 : la proposition d'essai s'ouvre et devient le contrat. */
TR['s-acheter>s-contrat'] = (a, b) => {
  const tl = gsap.timeline(), E = R($('#essai')), f = document.createElement('div'); f.className = 'feuille'; FX.appendChild(f);
  gsap.set(f, { left: E.x, top: E.y, width: E.w, height: E.h, borderRadius: 12 }); gsap.set('#essai', { opacity: 0 });
  tl.to([$('.title', a), $('.coin', a), '#argent'], { opacity: 0, duration: .35 }, 0);
  tl.to(f, { left: -MX, top: -MY, width: 440 + MX, height: H, borderRadius: 0, duration: .85, ease: 'io' }, .05);
  tl.set(b, { opacity: 1 }, .9); tl.addLabel('in', .75);
  tl.to(f, { opacity: 0, duration: .45, ease: 'none' }, .92);
  tl.call(() => { f.remove(); gsap.set([$('.title', a), $('.coin', a), '#argent', '#essai'], { opacity: 1 }); }, null, 1.4);
  return tl;
};

/* 6 vers 7 : la matière du contrat s'ouvre sur tout l'écran, et son petit logo devient le grand. */
TR['s-contrat>s-fin'] = (a, b) => {
  const tl = gsap.timeline(), E = R($('.pan .marque .emb', a)), F = R($('#finEmb')), reste = [$('.contrat', a), $('.filigrane', a), $('.pan .mot', a)];
  gsap.set('#voileFin', { opacity: 0 });
  tl.to($('.contrat', a), { opacity: 0, duration: .35, ease: 'power2.in' }, 0);
  tl.to([$('.filigrane', a), $('.pan .mot', a)], { opacity: 0, duration: .3, ease: 'none' }, 0);
  tl.fromTo('#finEmb', { x: E.x + E.w / 2 - F.x - F.w / 2, y: E.y + E.h / 2 - F.y - F.h / 2, scale: E.w / F.w }, { x: 0, y: 0, scale: 1, duration: 1.25, ease: 'io' }, .32);
  tl.fromTo(b, { clipPath: bords(1480) }, { clipPath: bords(), duration: 1.15, ease: 'io' }, .32);
  tl.set(b, { opacity: 1 }, .32);
  tl.to('#voileFin', { opacity: 1, duration: .8, ease: 'none' }, .6);
  tl.addLabel('in', 1.05);
  tl.call(() => { gsap.set(['#finEmb', '#voileFin'], { clearProps: 'transform,opacity' }); gsap.set(reste, { clearProps: 'opacity' }); gsap.set($('.filigrane', a), { opacity: .5 }); }, null, 1.62);
  return tl;
};

/* ---------- la démo ---------- */
let reseau = null;                                  // dernière réponse du site : true, false ou inconnue
function sonder() {
  const c = new AbortController(), m = setTimeout(() => c.abort(), 4000);
  return fetch(new URL('/api/health', APP), { mode: 'no-cors', cache: 'no-store', signal: c.signal }).then(() => { reseau = true; }, () => { reseau = false; }).finally(() => clearTimeout(m));
}
function secours(v) { $('#secours').classList.toggle('on', v); }
function ouvrir() {
  if (navigator.onLine === false || reseau === false) { secours(true); sonder(); return; }
  try { history.replaceState(null, '', '#4-suite'); } catch (e) { location.hash = '#4-suite'; }
  setTimeout(() => { location.href = APP; }, 0);
}
$('#ouvrir').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); ouvrir(); });
addEventListener('pageshow', e => { if (e.persisted && /^#4/.test(location.hash)) { go(ids.indexOf('s-boucle'), 1, true); } });

/* ---------- contrôleur ---------- */
$('#s-fin').classList.toggle('iphone', IPHONE_OUVERT);
const slides = $$('section.s'), ids = slides.map(s => s.id);
let cur = -1, busy = null;
function master(id) {
  const d = D[id] || (D[id] = {});
  if (!d._tl) { const tl = gsap.timeline({ paused: true }); tl._stops = []; d.build && d.build(tl, $('#' + id)); d._tl = tl; }
  return d._tl;
}
function afterSettled() { document.body.style.backgroundColor = slides[cur].classList.contains('blanc') ? '#fff' : ''; broadcast(); }   // écrans 16:10 : pas de bandes noires autour du blanc
const clear = els => gsap.set(els, { clearProps: 'transform,opacity,filter,clipPath,visibility,zIndex' });
function jumpToStop(tl) { const s = tl._stops.find(s => s > tl.time() + 1e-3); tl.pause(s != null ? s : tl.duration()); }
function go(i, dir, instant = false) {
  if (i < 0 || i >= ids.length || i === cur) return;
  if (busy) busy.progress(1);
  const a = cur >= 0 ? slides[cur] : null, b = slides[i];
  if (a && D[a.id].leave) D[a.id].leave(a);
  if (a) master(a.id).pause();
  b.classList.add('on');
  const tlB = master(b.id);
  cur = i;
  if (D[b.id].enter) D[b.id].enter(b);
  const settle = () => { if (a && a !== b) { a.classList.remove('on'); clear(a); } clear(b); busy = null; afterSettled(); };
  if (instant || SHOT || !a) {
    if (dir < 0 || SHOT) tlB.progress(1).pause(); else tlB.play(0);
    if (REDUCED && dir > 0) { tlB.pause(0); jumpToStop(tlB); }
    settle(); return;
  }
  if (dir < 0 || REDUCED) {
    tlB.progress(1).pause();
    if (REDUCED && dir > 0) { tlB.pause(0); jumpToStop(tlB); }
    busy = trFade(a, b).eventCallback('onComplete', settle); gsap.set(b, { zIndex: 2 }); return;
  }
  tlB.pause(0).time(1e-4);                         // rend aussi les « set » posés à 0 : rien ne clignote pendant la transition
  gsap.set(b, { opacity: 0, zIndex: 2 });
  const tr = (TR[a.id + '>' + b.id] || trDefault)(a, b);
  tr.add(() => tlB.play(0), 'in');
  tr.eventCallback('onComplete', settle);
  busy = tr;
}
function next() {
  if (busy) { busy.progress(1); return; }
  const tl = master(ids[cur]);
  if (tl.isActive()) { jumpToStop(tl); broadcast(); return; }
  if (tl.time() < tl.duration() - 1e-3) { if (REDUCED) jumpToStop(tl); else tl.play(); broadcast(); return; }
  go(cur + 1, 1);
}
function prev() {
  if (busy) busy.progress(1);
  const tl = master(ids[cur]), earlier = tl._stops.filter(s => s < tl.time() - 1e-3);
  if (earlier.length) { tl.pause(earlier[earlier.length - 1]); broadcast(); return; }
  go(cur - 1, -1);
}
function changerLangue() {                          // on défait les timelines, on change les textes, on remet au même instant
  if (busy) busy.progress(1);
  const t = master(ids[cur]).time();
  ids.forEach(id => { if (D[id]._tl) { D[id]._tl.revert(); D[id]._tl = null; } });
  LANG = LANG === 'fr' ? 'en' : 'fr'; poserTextes();
  master(ids[cur]).pause(t); broadcast();
}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const k = e.key, l = k.toLowerCase(), demo = ids[cur] === 's-app';
  if (k === 'Enter' && demo) { e.preventDefault(); ouvrir(); }
  else if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'Home') go(0, -1);
  else if (k === 'End') go(ids.length - 1, -1);
  else if (l === 's' && demo) secours(!$('#secours').classList.contains('on'));
  else if (l === 'q') $('#s-fin').classList.toggle('iphone');
  else if (l === 'l') changerLangue();
  else if (l === 'f') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
  else if (l === 'p') openPresenter();
});
STAGE.addEventListener('click', e => { if (e.button === 0) next(); });

/* ---------- vue présentateur (P) ---------- */
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('deck-prome') : null;
function broadcast() {
  if (!bc || cur < 0) return;
  const tl = master(ids[cur]), nom = i => (slides[i] ? T(slides[i].dataset.tTitle) : 'Fin');
  bc.postMessage({ cur, n: ids.length, title: nom(cur), notes: NOTES[LANG][ids[cur]] || '', next: nom(cur + 1), steps: tl._stops.length, done: tl._stops.filter(s => s <= tl.time() + 1e-3).length });
}
if (bc) bc.onmessage = e => { if (e.data === 'next') next(); else if (e.data === 'prev') prev(); else if (e.data === 'hello') broadcast(); };
function openPresenter() {
  const w = open('', 'deck-prome', 'width=980,height=640'); if (!w) return;
  w.document.open();
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Notes Prome</title><style>
  body{margin:0;font:18px/1.5 -apple-system,system-ui,sans-serif;background:#0b0b0c;color:#f5f2eb;padding:28px 34px}
  .top{display:flex;justify-content:space-between;align-items:baseline;color:#9ba3aa;font-weight:600}
  #clock{font:600 44px/1 ui-monospace,Menlo,monospace;color:#fff} h1{font-size:30px;margin:14px 0 4px} .step{color:#e84524;font-size:16px}
  #notes{font-size:27px;line-height:1.5;margin:22px 0;max-width:900px} .next{color:#9ba3aa;border-top:1px solid #333;padding-top:14px}
  button{font:600 16px system-ui;padding:10px 18px;border-radius:9px;border:1px solid #555;background:#16171a;color:#fff;margin-right:8px;cursor:pointer}
  </style></head><body><div class="top"><span id="pos"></span><span id="clock">0:00</span></div><h1 id="t"></h1><div class="step" id="st"></div><div id="notes"></div><div class="next">Ensuite : <b id="nx"></b></div><p><button id="b1">Précédent</button><button id="b2">Suivant</button><button id="b3">Chrono à zéro</button></p>
  <script>
  const bc=new BroadcastChannel('deck-prome');let t0=Date.now();
  bc.onmessage=e=>{const d=e.data;if(typeof d!=='object')return;pos.textContent=(d.cur+1)+' / '+d.n;t.textContent=d.title;notes.textContent=d.notes;nx.textContent=d.next;st.textContent=d.steps?('Clics : '+d.done+' / '+d.steps):''};
  setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);clock.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');clock.style.color=s>180?'#e84524':'#fff'},500);
  b1.onclick=()=>bc.postMessage('prev');b2.onclick=()=>bc.postMessage('next');b3.onclick=()=>{t0=Date.now()};
  addEventListener('keydown',e=>{if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();bc.postMessage('next')}if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();bc.postMessage('prev')}});
  bc.postMessage('hello');
  <\/script></body></html>`);
  w.document.close(); setTimeout(broadcast, 300);
}

poserTextes();
document.fonts.ready.then(() => document.fonts.load("600 92px 'Barlow Condensed'", '€')).then(() => {
  tailleNuit(); $('#graine').innerHTML = `<img alt="" src="${BILLETS.face('braise', ELU_W, 2).toDataURL()}">`;
  const num = () => parseInt((location.hash.match(/\d+/) || [])[0], 10), h = num(), suite = /suite/.test(location.hash);
  const start = h >= 1 && h <= ids.length ? h - 1 : 0;
  go(start, start && !suite ? -1 : 1, true);
  addEventListener('hashchange', () => { const n = num(); if (n >= 1 && n <= ids.length) go(n - 1, -1, true); });
  window.__deck = { go, next, prev, ids, get cur() { return cur; }, master, notes: NOTES };
});
})();
