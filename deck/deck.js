/* Deck Prome, finale du 19.12.2026. Moteur repris du skill deck-oscar : une timeline GSAP par slide, un clic par étape.
   Touches : voir LISEZMOI.md. ?shot=1 : chaque slide à son état final. ?lang=fr : français. */

/* ===== PRIX, fixé par Oscar le 19.12. Vide = rien ne s'affiche. ===== */
const A_REMPLIR = {
  prixEssai: { fr: '200 €', en: '€200' },   // 4 semaines : 10 camions x 20 €, pièces en plus
  prixMois:  { fr: '20 €', en: '€20' },     // ensuite, par camion et par mois. 44 camions de Paris : 880 € par mois, 10 560 € par an
  raison:    { fr: '62 visites de plus par an suffisent à le payer, sur environ 300 créneaux libérés. Estimé, pour 44 camions.',
               en: '62 extra visits a year pay for it, out of about 300 freed slots. Estimated, for 44 vans.' },
  coutHoraire: null,                        // 26.5 ajoute « about €13,800 in wages » sous les 520 heures. Laissé dans les notes : un chiffre de moins à l'écran
};
/* Les quatre fuites, du 01.12.2025 au 30.11.2026, aux tarifs de Brévane. LE SEUL ENDROIT où changer ces montants : le total se calcule. */
const FUITES = [
  { m: 425650 },                    // 5 560 déplacements de retour, jamais facturés : portés par les points
  { m: 165778 },                    // main-d'œuvre offerte sur 1 448 retours sous contrat : portée par les points
  { m: 118858, en: 'lapsed service contracts', fr: 'de contrats d\u2019entretien échus' },      // 223 contrats, net des dépannages dus depuis
  { m: 96310, en: 'work done, never invoiced', fr: 'de travail fait, jamais facturé' },     // 472 visites
];   // total 806 596. Les deux premières : 591 428, soit 73 %. Une seule cause : revenir
const HEURES = 520;                 // 300 retours x 104,4 min / 60 = 522 h, estimé (calculs/calcul_retours.py)
const APP = 'https://prome-plum.vercel.app/appel';

/* ===== TOUS LES TEXTES ===== */
const TEXTES = {
fr: {
  nav1: 'Le problème', nav2: 'Prome', nav3: 'La démo', nav4: 'Pourquoi acheter', nav5: 'Le contrat',
  's1.b1': 'Il vous faut 1 million', 's1.b2': 'd\u2019euros de plus par an.',
  's1.srcB': 'Comité de direction de Brévane, 19 novembre 2026 : environ 1 M€ de résultat par an de mieux.',
  's1.legA': 'Chaque point est un camion qui revient chez un client.', 's1.legB': 'par an s\u2019échappent, à vos propres prix',
  's1.c1': 'Les trois quarts ont une seule cause :', 's1.c2': 'revenir.',
  's1.srcA': 'Un point : un retour, son déplacement et sa main-d\u2019œuvre offerte sous contrat. Fichiers et tarifs de Brévane, 01.12.2025 au 30.11.2026. Ce qui s\u2019échappe, pas ce que Prome promet.',
  's1.cite': '« Je n\u2019ai pas de chiffre pour chacune. »', 's1.qui': 'Le directeur financier de Brévane, sur les causes',
  's1.voici': 'Maintenant, vous en avez un.',
  's1.titre': 'Tout commence par une machine à glaçons',
  's1.dep': 'déplacements', 's1.tech': 'techniciens différents', 's1.pompe': 'fois, la pompe de vidange a été changée',
  's1.neuf': 'découvre la machine',
  's1.src': 'Fichiers de Brévane. Crêpes & Co, machine EQ-242112.',
  's2.slogan': 'On n\u2019y revient pas.', 's2.lu': 'Ce qu\u2019un technicien apprend, le suivant le sait.',
  's3.bandeau': 'Service client et planning', 's3.titre': 'Un client appelle.', 's3.bouton': 'Ouvrir Prome',
  's3.secours': 'Capture réelle de l\u2019application, 19.12.2026 à 14h45. Données d\u2019exemple. Portrait et photo générés par IA.',
  's4.titre': 'Ce que Prome y change',
  's4.auj': 'Aujourd\u2019hui. Estimé, simulation sur l\u2019année passée', 's4.env': 'Environ', 's4.heuresN': '520', 's4.heures': 'heures',
  's4.quoi': 'de route et de travail en moins, par an',
  's4.effetN': '300', 's4.effet': 'retours évités par an, environ. Un retour prend 104 minutes, trajet compris.',
  's4.achatN': '9 931 €', 's4.achat': 'de pièces, pour 44 camions.',
  's4.euros': v => `, soit environ ${v} de salaires`,
  's4.ensuite': 'Ensuite. Prévu, pas encore en service',
  's4.n1': 'Reproposer les contrats échus', 's4.n1d': 'Prome signale les clients qui appellent encore sans contrat.',
  's4.n2': 'Facturer le travail déjà fait', 's4.n2d': 'Prome signale les visites terminées sans facture.',
  's4.essai': 'Essayez 4 semaines, sur 10 camions',
  's5.titre': 'L\u2019essai : 4 semaines, 10 camions', 's5.parties': 'Entre Brévane Froid & Cuisine et Prome',
  's5.recoit': 'Ce que Brévane reçoit', 's5.regles': 'Nos règles',
  's5.L1': ['La fiche et la gravité, proposées à chaque appel', 'Trois pièces probables, et où elles sont', 'Le brief du technicien, avant sa visite', 'Le compte rendu, à partir d\u2019une phrase dictée'],
  's5.L2': ['Prome lit vos fichiers, il n\u2019y écrit rien', 'Prome propose, une personne valide', 'Aucune note sur un technicien', 'À la fin, on compte les retours ensemble'],
  's5.prixEssai': 'L\u2019essai de 4 semaines, pièces en plus', 's5.prixMois': 'Ensuite, par camion et par mois',
  's5.pourB': 'Pour Brévane', 's5.pourP': 'Pour Prome, Oscar Arnett-Azar et Amdy Bouviala',
},
en: {
  nav1: 'The problem', nav2: 'Prome', nav3: 'The demo', nav4: 'Why buy', nav5: 'The contract',
  's1.b1': 'Your board needs', 's1.b2': '€1 million more a year.',
  's1.srcB': 'Brévane management committee, 19 November 2026: about €1 million a year of better results.',
  's1.legA': 'Every dot is a van going back to a customer.', 's1.legB': 'a year is leaking, at your own prices',
  's1.c1': 'Three quarters of it has one cause:', 's1.c2': 'going back.',
  's1.srcA': 'One dot: one return visit, its travel and the labour given free under contract. Brévane\u2019s own files and rates, 1 Dec 2025 to 30 Nov 2026. What leaks, not what Prome promises.',
  's1.cite': '\u201cI don\u2019t have a figure for each.\u201d', 's1.qui': 'Brévane\u2019s CFO, on the causes',
  's1.voici': 'Now you have one.',
  's1.titre': 'It starts with one ice machine',
  's1.dep': 'visits', 's1.tech': 'different technicians', 's1.pompe': 'times, the drain pump was replaced',
  's1.neuf': 'first time here',
  's1.src': 'Brévane\u2019s own files. Crêpes & Co, machine EQ-242112.',
  's2.slogan': 'No going back.', 's2.lu': 'What one technician learns, the next one knows.',
  's3.bandeau': 'Customer service and planning', 's3.titre': 'A customer calls.', 's3.bouton': 'Open Prome',
  's3.secours': 'Real screenshot of the app, 19 December 2026, 2:45 pm. Example data. Portrait and photo are AI-generated.',
  's4.titre': 'What Prome does about it',
  's4.auj': 'Today. Estimated, simulated on last year', 's4.env': 'About', 's4.heuresN': '520', 's4.heures': 'hours',
  's4.quoi': 'of driving and work saved a year',
  's4.effetN': '300', 's4.effet': 'return visits avoided a year, roughly. Each one takes 104 minutes, travel included.',
  's4.achatN': '€9,931', 's4.achat': 'of parts, for 44 vans.',
  's4.euros': v => `, or about ${v} in wages`,
  's4.ensuite': 'Next. Planned, not live yet',
  's4.n1': 'Offer the lapsed contracts again', 's4.n1d': 'Prome flags the customers who still call without one.',
  's4.n2': 'Invoice the work already done', 's4.n2d': 'Prome flags the completed visits with no invoice.',
  's4.essai': 'Try it for 4 weeks, on 10 vans',
  's5.titre': 'The trial: 4 weeks, 10 vans', 's5.parties': 'Between Brévane Froid & Cuisine and Prome',
  's5.recoit': 'What Brévane gets', 's5.regles': 'Our rules',
  's5.L1': ['Job sheet and urgency, suggested on every call', 'Three likely parts, and where they are', 'The technician\u2019s brief, before the visit', 'The report, from one dictated sentence'],
  's5.L2': ['Prome reads your files and writes nothing in them', 'Prome suggests, a person approves', 'No technician is ever scored', 'At the end, we count return visits together'],
  's5.prixEssai': 'The 4-week trial, parts not included', 's5.prixMois': 'Then, per van and per month',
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
  's-oubli': 'Your board needs one million euros more a year. [CLICK] Brévane\u2019s CFO lists the causes, and writes: I don\u2019t have a figure for each. [CLICK] Every dot is a van going back to a customer. Five thousand five hundred and sixty times in one year. [CLICK] Now you have one. More than eight hundred thousand euros a year is leaking, at your own prices. Three quarters of it has one cause: going back. [CLICK] It starts with one ice machine. Thirteen visits, eleven technicians, and the drain pump replaced three times.',
  's-prome': 'Every repair teaches something. Then the company forgets it. So we built Prome. No going back. What one technician learns, the next one knows.',
  's-app': 'Let\u2019s call. I will call in French, because Brévane\u2019s customers do. [ENTER opens the app. No network: S shows the screenshot, and we say so.]',
  's-acheter': 'Prome will not win all of that back. Today, it takes the first step: about three hundred return visits avoided a year, or five hundred and twenty hours, for nine thousand nine hundred and thirty-one euros of parts. That is an estimate. [CLICK] Next, it flags the contracts to offer again, and the work not yet invoiced.',
  's-contrat': 'So here is the contract. Four weeks, ten vans. Prome suggests, your people decide. Two hundred euros for the trial, then twenty euros per van and per month. Sixty-two extra visits a year pay for it.',
},
fr: {
  's-oubli': 'Il vous faut un million d\u2019euros de plus par an. [CLIC] Le directeur financier de Brévane cite les causes, et écrit : je n\u2019ai pas de chiffre pour chacune. [CLIC] Chaque point est un camion qui revient chez un client. Cinq mille cinq cent soixante fois en un an. [CLIC] Maintenant, vous en avez un. Plus de huit cent mille euros par an s\u2019échappent, à vos propres prix. Les trois quarts ont une seule cause : revenir. [CLIC] Tout commence par une machine à glaçons. Treize visites, onze techniciens, et la pompe de vidange changée trois fois.',
  's-prome': 'Chaque réparation apprend quelque chose. Puis l\u2019entreprise l\u2019oublie. On a créé Prome pour ça. On n\u2019y revient pas. Ce qu\u2019un technicien apprend, le suivant le sait.',
  's-app': 'Le plus simple, c\u2019est d\u2019appeler. [ENTRÉE ouvre l\u2019app. Pas de réseau : S montre la capture, et on le dit.]',
  's-acheter': 'Prome ne récupère pas tout ça. Aujourd\u2019hui, il fait le premier pas : environ trois cents retours évités par an, soit cinq cent vingt heures, pour neuf mille neuf cent trente et un euros de pièces. C\u2019est une estimation. [CLIC] Ensuite, il signale les contrats à reproposer et le travail pas encore facturé.',
  's-contrat': 'Voici donc le contrat. Quatre semaines, dix camions. Prome propose, vos équipes décident. Deux cents euros pour l\u2019essai, puis vingt euros par camion et par mois. Soixante-deux visites de plus par an suffisent à le payer.',
}};

(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const STAGE = $('#stage'), FX = $('#fx');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches, SHOT = /[?&]shot=1/.test(location.search);
gsap.registerPlugin(CustomEase);
CustomEase.create('out', '0.23,1,0.32,1'); CustomEase.create('io', '0.77,0,0.175,1'); CustomEase.create('expo', '0.16,1,0.3,1');
gsap.defaults({ ease: 'out' });

let SC = 1;
function fit() { SC = Math.min(innerWidth / 1920, innerHeight / 1080); STAGE.style.transform = `translate(${(innerWidth - 1920 * SC) / 2}px,${(innerHeight - 1080 * SC) / 2}px) scale(${SC})`; }
addEventListener('resize', fit); fit();
function R(el) { const r = el.getBoundingClientRect(), s = STAGE.getBoundingClientRect(); return { x: (r.left - s.left) / SC, y: (r.top - s.top) / SC, w: r.width / SC, h: r.height / SC }; }
function stop(tl) { tl._stops.push(tl.duration()); tl.addPause(); }

/* ---------- langue ---------- */
let LANG = /[?&]lang=fr/.test(location.search) ? 'fr' : 'en';   // anglais par défaut (décision d'Oscar)
const T = k => TEXTES[LANG][k];
const euros = v => (LANG === 'fr' ? Math.round(v).toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0€' : '€' + Math.round(v).toLocaleString('en-US'));

/* ---------- la nuit des camions : 5 560 retours réels, un point chacun (points.js) ----------
   L'état S est animé par GSAP ; l'image et le compteur sont redessinés depuis S à chaque tic. Donc toujours justes,
   même quand un clic saute l'animation ou qu'on revient en arrière.
   ville : les points circulent dans le noir. annee : chacun tombe à sa date, dans son mois. eteint : tous s'éteignent sauf un. */
const S = { ville: 0, annee: 0, f3: 0, f4: 0, eteint: 0, grossit: 0, voile: 1 };
const PAS_P = 9.5, COLS = 13, BAS = 966, VOL = .11, R_P = 3.65, BARRE_Y = 402;
const MOIS = Array.from({ length: 12 }, (_, k) => ({ x: 120 + k * (1680 - COLS * PAS_P + 2) / 11, n: 0 }));
const PTS = (() => {
  let g = 20261219; const al = () => ((g = (g * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = []; let i = 0, somme = 0;
  POINTS.n.forEach((n, j) => { const dt = new Date(Date.UTC(2025, 11, 1 + j)), mo = (dt.getUTCFullYear() - 2025) * 12 + dt.getUTCMonth() - 11;
    for (let k = 0; k < n; k++, i++) { const M = MOIS[mo], r = M.n++, h = al() < .55;
      somme += POINTS.v[i];
      out.push({ j, t0: (j + k / n) / 365 * (1 - VOL), cumul: somme, x: M.x + (r % COLS) * PAS_P + PAS_P / 2, y: BAS - Math.floor(r / COLS) * PAS_P - PAS_P / 2,
        h, rue: h ? (Math.floor(al() * 24) + .5) * 45 : (Math.floor(al() * 20) + .5) * 96, s: al() * (h ? 1960 : 1120), v: (al() < .5 ? -1 : 1) * (22 + al() * 52), vu: al() < .2 }); } });
  return out; })();
const DOTS_TOTAL = FUITES[0].m + FUITES[1].m, TOTAL = FUITES.reduce((s, f) => s + f.m, 0), ELU = PTS[POINTS.elu];
const nuit = { cv: $('#nuit'), sale: true, sig: '' };
function tailleNuit() { const k = SC * Math.min(2, devicePixelRatio || 1); nuit.k = k; nuit.cv.width = Math.round(1920 * k); nuit.cv.height = Math.round(1080 * k); nuit.sale = true; }
addEventListener('resize', tailleNuit); tailleNuit();
function dessinerNuit() {
  if (!$('#s-oubli').classList.contains('on')) return;
  const bouge = S.ville > 0 && S.annee < 1 && !REDUCED && !SHOT, sig = [S.ville, S.annee, S.f3, S.f4, S.eteint, S.grossit, S.voile, LANG].join();
  if (!bouge && !nuit.sale && sig === nuit.sig) return;
  nuit.sig = sig; nuit.sale = false;
  const c = nuit.cv.getContext('2d'), T = REDUCED || SHOT ? 0 : performance.now() / 1000;
  c.setTransform(nuit.k, 0, 0, nuit.k, 0, 0); c.clearRect(0, 0, 1920, 1080);
  if (S.voile <= 0) return;
  const lots = { rue: [], loin: [], vol: [], neuf: [], pose: [] };
  let poses = 0, jour = 0;
  for (const p of PTS) {
    const u = S.annee <= 0 ? 0 : Math.min(1, Math.max(0, (S.annee - p.t0) / VOL));
    if (u >= 1) { poses++; jour = p.j; if (S.eteint < 1 || p === ELU) (S.annee < 1 && S.annee - p.t0 < VOL + .018 ? lots.neuf : lots.pose).push(p.x, p.y, p === ELU ? 1 : 0); continue; }
    if (u <= 0 && !p.vu) continue;
    const L = p.h ? 1960 : 1120; let a = (p.s + p.v * T) % L; if (a < 0) a += L; a -= 20;
    const X = p.h ? a : p.rue, Y = p.h ? p.rue : a;
    if (u <= 0) { ((Y > 330 && Y < 720 && X < 1760) || Y > 985 || (S.annee > 0 && Y < 400) ? lots.loin : lots.rue).push(X, Y, 0); continue; }
    const e = 1 - (1 - u) * (1 - u) * (1 - u * .2), q = 1 - e, cy = Math.min(Y, p.y) - 90;      // il remonte un peu, puis tombe dans son mois
    lots.vol.push(q * q * X + 2 * q * e * p.x + e * e * p.x, q * q * Y + 2 * q * e * cy + e * e * p.y, 0);
  }
  const trace = (l, coul, al, r) => { if (!l.length || al <= 0) return; c.globalAlpha = al * S.voile; c.fillStyle = coul; c.beginPath();
    for (let i = 0; i < l.length; i += 3) { if (l[i + 2] && S.eteint > 0) continue; c.moveTo(l[i] + r, l[i + 1]); c.arc(l[i], l[i + 1], r, 0, 6.2832); } c.fill(); };
  trace(lots.rue, '#9ba3aa', .62 * S.ville, 3); trace(lots.loin, '#9ba3aa', .2 * S.ville, 3);
  const reste = 1 - S.eteint;
  trace(lots.vol, '#f5f2eb', .95, 3.2); trace(lots.neuf, '#ffb9a3', reste, R_P); trace(lots.pose, '#e84524', reste, R_P);
  if (S.eteint > 0 && S.annee >= 1) { c.globalAlpha = S.voile; c.fillStyle = '#e84524'; c.beginPath(); c.arc(ELU.x, ELU.y, R_P + S.grossit * 14.3, 0, 6.2832); c.fill(); }
  const v = S.annee >= 1 ? DOTS_TOTAL : poses ? PTS[poses - 1].cumul : 0;
  if (S.annee > 0 && reste > 0) {                // la barre : les points en braise, les deux autres fuites ensuite
    c.globalAlpha = reste * S.voile; let x = 120; const w = m => 1680 * m / TOTAL;
    c.fillStyle = '#e84524'; c.fillRect(x, BARRE_Y, w(v), 12); x += w(DOTS_TOTAL);
    c.fillStyle = '#9ba3aa'; c.fillRect(x + 4, BARRE_Y, Math.max(0, w(FUITES[2].m) * S.f3 - 4), 12); x += w(FUITES[2].m);
    c.fillStyle = '#5d646b'; c.fillRect(x + 4, BARRE_Y, Math.max(0, w(FUITES[3].m) * S.f4 - 4), 12);
  }
  $('#montant').textContent = euros(v + FUITES[2].m * S.f3 + FUITES[3].m * S.f4);
  $('#date').textContent = new Date(Date.UTC(2025, 11, 1 + (S.annee >= 1 ? 364 : jour))).toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
gsap.ticker.add(dessinerNuit);

function poserTextes() {
  document.documentElement.lang = LANG;
  $$('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); });
  [1, 2].forEach(k => { const f = FUITES[k + 1]; $('#plus' + k).innerHTML = `<b class="num">+ ${euros(f.m)}</b><span>${f[LANG]}</span>`; });
  $('#mois').innerHTML = MOIS.map((m, k) => `<li style="left:${m.x}px">${new Date(Date.UTC(2025, 11 + k, 1)).toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short', timeZone: 'UTC' })}</li>`).join('');
  nuit.sale = true;
  $('#visites').innerHTML = VISITES.map(([d, fr, en, n, p]) => `<li class="${p ? 'pompe' : ''}">${p ? '<i class="trait"></i>' : ''}<time>${d}</time><span class="quoi">${LANG === 'fr' ? fr : en}</span><span class="neuf">${n ? T('s1.neuf') : ''}</span></li>`).join('');
  [['#recoit', 's5.L1'], ['#regles', 's5.L2']].forEach(([q, k]) => { $(q).innerHTML = T(k).map(x => `<li>${x}</li>`).join(''); });
  const val = k => (/[?&]prix=test/.test(location.search) ? (k === 'raison' ? 'Essai d\u2019affichage, aucun prix décidé.' : '000 €') : A_REMPLIR[k][LANG] || A_REMPLIR[k].fr);
  const pe = val('prixEssai'), pm = val('prixMois');
  $('#prix').hidden = !(pe || pm); $('#contrat').classList.toggle('avecprix', !!(pe || pm));
  $('#pEssai').hidden = !pe; $('#pEssai b').textContent = pe; $('#pMois').hidden = !pm; $('#pMois b').textContent = pm;
  $('#pRaison').textContent = val('raison');
  const eur = A_REMPLIR.coutHoraire && (Math.round(HEURES * A_REMPLIR.coutHoraire / 100) * 100).toLocaleString(LANG === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  $('#euros').hidden = !eur; $('#euros').textContent = eur ? T('s4.euros')(eur) : '';
}

/* ---------- slides ---------- */
const D = {}; function def(id, o) { D[id] = o; }
const monte = (tl, q, at, o = {}) => tl.fromTo(q, { opacity: 0, y: o.y || 14 }, { opacity: 1, y: 0, duration: o.d || .6, stagger: o.s || 0 }, at);

def('s-oubli', { build(tl, el) {
  const li = $$('#visites li'), n13 = $('#n13'), n11 = $('#n11'), RG = 10, LG = R(li[RG]);   // RG : la visite du 27.04.2026, celle du point élu
  tl.set(['#daf', '#choc', '#machine', '#graine'], { opacity: 0 }, 0);
  // 1. Le besoin. Derrière, des camions circulent dans le noir
  tl.set(S, { ville: 0, annee: 0, f3: 0, f4: 0, eteint: 0, grossit: 0, voile: 1 }, 0);
  tl.fromTo(S, { ville: 0 }, { ville: 1, duration: 1.6, ease: 'none' }, .1);
  tl.fromTo($$('#besoin .phrase1 .mask > span'), { yPercent: 112 }, { yPercent: 0, duration: .9, stagger: .13, ease: 'expo' }, .15);
  tl.fromTo('#besoin .source', { opacity: 0 }, { opacity: 1, duration: .5 }, .9);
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
  tl.to(S, { annee: 1, duration: 7.5, ease: 'sine.inOut' }, t + .5);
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
  // 5. Tous les points s'éteignent sauf un : le retour du 27.04.2026. Il devient sa ligne dans l'historique de la machine.
  //    Puis les lignes, les deux comptes, puis la pompe changée trois fois (deux références : jamais « la même pompe »)
  t = tl.duration();
  const PAS = .1, T0 = t + 1.75, G = '#graine';
  n13.textContent = n11.textContent = '0';
  tl.to('#choc', { opacity: 0, duration: .35, ease: 'power2.in' }, t);
  tl.to(S, { eteint: 1, duration: .5, ease: 'none' }, t); tl.to(S, { grossit: 1, duration: .6, ease: 'out' }, t + .25);
  tl.set(G, { x: ELU.x - 18, y: ELU.y - 18, width: 36, height: 36, borderRadius: 18, opacity: 1 }, t + .95); tl.set(S, { voile: 0 }, t + .95);
  tl.to(G, { x: LG.x, y: LG.y, width: LG.w, height: LG.h, borderRadius: 4, duration: .7, ease: 'io' }, t + .95);
  tl.set(li[RG], { opacity: 1 }, t + 1.66);
  tl.to(G, { x: LG.x - 24, y: LG.y + 12, width: 5, height: 34, borderRadius: 0, duration: .5, ease: 'expo' }, t + 1.7);
  tl.set($('.trait', li[RG]), { scaleY: 1 }, t + 2.2); tl.set(G, { opacity: 0 }, t + 2.2);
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

def('s-acheter', { build(tl, el) {
  monte(tl, $('.title', el), 0);
  monte(tl, $$('#decision > *:not(.ligne)'), .2, { s: .1 });
  monte(tl, $$('#decision > .ligne'), .75, { s: .13 });
  tl.set('#suite', { opacity: 0 }, 0); tl.set('#essai', { opacity: 0 }, 0);
  stop(tl);
  const t = tl.duration();
  tl.set('#suite', { opacity: 1 }, t);
  monte(tl, $$('#suite > *'), t, { s: .16 });
  tl.fromTo('#essai', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6, ease: 'expo' }, t + .9);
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
  tl.to(b, { clipPath: `circle(1950px at ${C.x}px ${C.y}px)`, duration: 1.1, ease: 'io' }, 2.35);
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
  tl.fromTo(a, { clipPath: 'inset(0px 0px 0px 0px)' }, { clipPath: 'inset(0px 1812px 0px 0px)', duration: 1, ease: 'io' }, .2);
  tl.to(o, { x: cx - 120, y: cy - 120, width: 240, height: 240, duration: 1, ease: 'io' }, .25);
  tl.to(em, { fontSize: 100, rotation: 360, duration: 1, ease: 'io' }, .25);
  tl.set('#ouvrir', { opacity: 1 }, 1.25);
  tl.to(em, { opacity: 0, duration: .25, ease: 'none' }, 1.3);
  tl.to(o, { opacity: 0, duration: .2, ease: 'none' }, 1.3);
  tl.addLabel('in', 1.25);
  tl.call(() => { o.remove(); gsap.set(['#embleme', '#mot', '#slogan', '#lu', '#voile'], { opacity: 1 }); }, null, 1.6);
  return tl;
};
/* 4 vers 5 : la proposition d'essai s'ouvre et devient le contrat. */
TR['s-acheter>s-contrat'] = (a, b) => {
  const tl = gsap.timeline(), E = R($('#essai')), f = document.createElement('div'); f.className = 'feuille'; FX.appendChild(f);
  gsap.set(f, { left: E.x, top: E.y, width: E.w, height: E.h, borderRadius: 12 }); gsap.set('#essai', { opacity: 0 });
  tl.to([$('.title', a), '#decision', '#suite'], { opacity: 0, duration: .35 }, 0);
  tl.to(f, { left: 0, top: 0, width: 440, height: 1080, borderRadius: 0, duration: .85, ease: 'io' }, .05);
  tl.set(b, { opacity: 1 }, .9); tl.addLabel('in', .75);
  tl.to(f, { opacity: 0, duration: .45, ease: 'none' }, .92);
  tl.call(() => { f.remove(); gsap.set([$('.title', a), '#decision', '#suite', '#essai'], { opacity: 1 }); }, null, 1.4);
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
addEventListener('pageshow', e => { if (e.persisted && /^#4/.test(location.hash)) { go(ids.indexOf('s-acheter'), 1, true); } });

/* ---------- contrôleur ---------- */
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
document.fonts.ready.then(() => {
  const num = () => parseInt((location.hash.match(/\d+/) || [])[0], 10), h = num(), suite = /suite/.test(location.hash);
  const start = h >= 1 && h <= ids.length ? h - 1 : 0;
  go(start, start && !suite ? -1 : 1, true);
  addEventListener('hashchange', () => { const n = num(); if (n >= 1 && n <= ids.length) go(n - 1, -1, true); });
  window.__deck = { go, next, prev, ids, get cur() { return cur; }, master, notes: NOTES };
});
})();
