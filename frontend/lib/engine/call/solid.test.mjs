// What a stranger may say on the phone. One rule above all: a question is better than a wrong client.
// Run from frontend/: node --test lib/engine/call/solid.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { getClients, norm } from "../../data/index.ts";
import { buildAnswer } from "./index.ts";
import { checkForm } from "./mac.ts";
import { readByRules } from "./rules.ts";

const online = (text) => buildAnswer({ moteur: "cloud", text, heard: readByRules(text) });
/** The same call, read with an answer of the local model. */
const withModel = (text, form) =>
  buildAnswer({ moteur: "mac", text, heard: checkForm(text, { client: null, type: null, marque: null, symptome: null, ...form }) });

// [call, client or null for a question, machine type or null, severities accepted]. Written before the code.
const CALLS = [
  ["Bonjour, c'est Tacos City à Versailles, le lave-vaisselle ne vidange plus.", "CLI-18556", "Lave-vaisselle à capot", "P2"],
  ["Allô, ici Tacos City à Bobigny, la vitrine ne s'allume plus.", null, null, "P2"],
  ["Bonjour, le Pizza Nino de Cergy à l'appareil, notre machine à glaçons fuit.", "CLI-13146", "Machine à glaçons", "P2"],
  ["Bonjour, c'est Pizza Nino à Grenoble, le four est en panne.", null, null, "P2"],
  ["Oui bonjour, c'est Mehdi du Kebab Istanbul à Versailles, la hotte fait un bruit d'enfer.", "CLI-14491", "Hotte d'extraction", "P3 P2"],
  ["Bonjour, je travaille chez Bagel Corner à Massy, le four ne chauffe plus.", "CLI-21973", "Four mixte", "P2 P1"],
  ["Bonjour, le lave-vaisselle du Bagel Corner de Nanterre est en rade.", "CLI-19850", "Lave-vaisselle à capot", "P2 P1"],
  ["Bonjour, c'est la Boulangerie Fabre à Nanterre, la vitrine ne démarre plus.", "CLI-12061", "Vitrine réfrigérée", "P2 P1"],
  ["Bonjour, c'est la Boulangerie Fabre à Melun, la vitrine ne démarre plus.", null, null, "P2"],
  ["Bonjour, c'est la Brasserie Le Celtic à Strasbourg, la machine à glaçons est en panne.", null, null, "P2"],
  ["Bonjour, c'est la Belle Époque à Nanterre, le frigo est à 14 degrés et j'ai tous mes desserts dedans.", "CLI-11641", "Armoire réfrigérée", "P1"],
  ["Bonjour, c'est Chez Mamma à Bobigny, la hotte ne démarre plus.", "CLI-12594", "Hotte d'extraction", "P2 P1"],
  ["Bonjour, ici l'Auberge Mamma, on est à Asnières, la machine à glaçons ne produit plus rien.", "CLI-12094", "Machine à glaçons", "P2 P1"],
  ["Bonjour, c'est le Café du Marché à Nantes, le frigo ne refroidit plus.", null, null, "P2"],
  ["Bonjour, c'est la crêperie Bretonne à Nanterre, le frigo ne marche plus.", null, null, "P2"],
  ["Bonjour, c'est l'hôtel Mercure à Nanterre, la chambre froide est en panne.", null, null, "P2 P1"],
  ["Bonjour, ici KFC à Créteil, la friteuse ne chauffe plus.", null, null, "P2"],
  ["Bonjour, c'est le Bistrot Sauvage à Gennevilliers, le percolateur est en panne.", "CLI-11113", null, "P2"],
  ["Bonjour, c'est la Pâtisserie Leroux à Pantin, l'ascenseur est bloqué.", "CLI-11398", null, "P3 P2"],
  ["Bonjour, c'est Burger Station, enfin non pardon, Tacos City à Massy, le frigo est mort.", "CLI-20455", "Armoire réfrigérée", "P2 P1"],
  ["Bonjour, Supérette Express à Cergy, ma chambre froide monte en température.", "CLI-18541", undefined, "P1 P2"],
  ["Bonjour, c'est le Laboratoire Fine Bouche à Versailles, le four est tombé en panne et on a un banquet demain.", "CLI-11106", "Four mixte", "P1"],
  ["Bonjour, c'est la Pâtisserie Saint-Honoré à Paris, la vitrine est en panne.", null, null, "P2"],
  // Two La Basilic in that town: our file says so.
  ["Bonjour, c'est Basilic à Issy, la hotte ne marche plus.", null, null, "P2"],
  ["La chambre froide affiche neuf degrés, j'ai des yaourts et du fromage dedans.", null, null, "P1"],
  ["Mon congélateur est à moins huit, ça commence à ramollir.", null, null, "P1"],
  ["Il fait quinze degrés dans la vitrine, les gâteaux sont fichus.", null, null, "P1"],
  ["Le frigo est à quatre degrés comme d'habitude, mais la porte grince.", null, null, "P3"],
  ["On ne sent pas de gaz, mais le piano ne s'allume plus.", null, null, "P2"],
  ["Aucune fuite, aucune fumée, juste la hotte qui vibre.", null, null, "P3"],
  ["La vitrine n'est pas en panne, je veux savoir quand vous passez pour l'entretien.", null, null, "P3"],
  ["J'ai perdu le numéro de votre technicien, pouvez-vous me le redonner ?", null, null, "P3"],
  ["Je vais tourner la clé et jeter les cartons, le four fonctionne très bien.", null, null, "P3"],
  ["C'est pour connaître vos tarifs si jamais le frigo tombe en panne.", null, null, "P3"],
  ["Mon cuisinier s'est brûlé, il y a eu une explosion près du four.", null, null, "P1"],
  ["Un serveur a pris du courant en touchant la machine à glaçons.", null, null, "P1"],
  ["Le four remarche depuis ce matin, vous pouvez annuler.", null, null, "P3"],
  ["La cellule de refroidissement ne descend pas en dessous de dix degrés, j'ai trois cents repas à refroidir.", null, null, "P1"],
  ["Il n'y a plus de froid dans l'armoire, on a déjà tout déplacé dans l'autre frigo.", null, null, "P2"],
  ["Le lave-vaisselle n'est pas réparé, il ne démarre toujours pas.", null, null, "P2"],
]; // prettier-ignore

for (const [call, client, machine, severities] of CALLS)
  test(call, () => {
    const r = online(call);
    assert.equal(r.fiche.client?.id ?? null, client, JSON.stringify(r.questionsAPoser));
    if (machine !== undefined) assert.equal(r.fiche.machine?.type ?? null, machine);
    assert.ok(severities.includes(r.gravite.niveau), JSON.stringify(r.gravite));
    // An empty cell always comes with a question.
    if (!client || machine === null) assert.ok(r.questionsAPoser.length > 0);
  });

// ---------- the whole client file ----------

const core = (c) => norm(c.nom).replace(/ (sarl|ancien compte)$/, "").replace(/( (sud|nord|gare|centre|bis|ii))?( \d+)?$/, "");

test("every shop name, with a town where we have no client: never a client, with or without the model", () => {
  const towns = ["Marseille", "Bordeaux", "Villejuif", "Le Havre", "Saint-Étienne", "Nice"];
  const names = new Map(getClients().map((c) => [core(c), c.nom.replace(/( (sud|nord|gare|centre|bis|ii))? \d+$/i, "")]));
  let n = 0;
  for (const name of names.values()) {
    const place = `${name} à ${towns[n++ % towns.length]}`;
    const call = `Bonjour, c'est ${place}, la machine à glaçons est en panne.`;
    assert.equal(online(call).fiche.client, null, call);
    assert.equal(withModel(call, { client: place }).fiche.client, null, call);
  }
  assert.ok(n > 400);
});

test("every shop alone with its name in its town: found, even when the model adds the town to the name", () => {
  const groups = Map.groupBy(getClients().filter((c) => c.ville && !/paris|lyon/i.test(c.ville)), (c) => `${core(c)} ${c.ville}`);
  let found = 0;
  let asked = 0;
  for (const group of groups.values()) {
    if (group.length > 1) continue;
    const [c] = group;
    const place = `${c.nom.replace(/( (sud|nord|gare|centre|bis|ii))? \d+$/i, "")} à ${c.ville}`;
    const call = `Bonjour, c'est ${place}, la machine est en panne.`;
    for (const r of [online(call), withModel(call, { client: place })]) {
      if (!r.fiche.client) asked++;
      else {
        assert.equal(norm(r.fiche.client.ville), norm(c.ville), call);
        assert.equal(core(r.fiche.client).split(" ").pop(), core(c).split(" ").pop(), call);
        found++;
      }
    }
  }
  assert.ok(found > 8 * asked, `${found} found, ${asked} asked`);
});

// ---------- what the model may and may not do ----------

test("the model gives the name with its town: the town still counts", () => {
  const call = "Bonjour, c'est la Maison Garnier à Nanterre. La hotte ne s'allume plus.";
  for (const client of ["Maison Garnier", "Maison Garnier à Nanterre", "la maison Garnier à Nanterre"])
    assert.equal(withModel(call, { client }).fiche.client?.id, "CLI-12729", client);
  const lyon = "Bonjour, c'est la Boulangerie du Quartier à Lyon. Ma machine à glaçons ne marche plus.";
  assert.equal(withModel(lyon, { client: "Boulangerie du Quartier à Lyon" }).fiche.client, null);
});

test("the model invents a machine: no word of a machine, no machine", () => {
  for (const [thing, type] of [["la caisse enregistreuse", "Armoire réfrigérée"], ["la friteuse", "Fourneau / plaque"]]) {
    const r = withModel(`Bonjour, c'est Crêpes et Co à Nanterre, ${thing} ne marche plus.`, { client: "Crêpes et Co", type });
    assert.equal(r.fiche.client?.id, "CLI-21741");
    assert.equal(r.fiche.machine, null);
    assert.deepEqual(r.questionsAPoser, ["Quelle machine est en panne ?"]);
  }
});

// ---------- questions that mislead nobody ----------

test("an unknown shop is never answered with the name of another one", () => {
  for (const name of ["l'hôtel Ibis à Lyon", "Chez Paul à Paris", "le Café Express à Nanterre", "Burger King à Paris", "Pizza Pino à Puteaux", "Kaoly"]) {
    const r = online(`Bonjour, c'est ${name}, le four est en panne.`);
    assert.equal(r.fiche.client, null, name);
    assert.match(r.questionsAPoser[0], /^Je ne trouve pas « .* » dans nos clients\. Quel est le nom exact/, name);
  }
});

test("a first name, a job or a workplace before the shop", () => {
  for (const before of ["c'est Julie de chez", "je travaille chez", "je suis la gérante de", "la machine à glaçons de", "je vous appelle depuis", "Amdy à l'appareil, du"])
    assert.equal(online(`Bonjour, ${before} Crêpes et Co à Nanterre, ma machine est en panne.`).fiche.client?.id, "CLI-21741", before);
  for (const other of [
    "ce n'est pas le Wok Express ici",
    "on est à côté du Wok Express de Nanterre",
    "je suis le voisin du Wok Express à Nanterre",
    "j'ai travaillé chez Wok Express à Nanterre",
    "la table du coin est cassée",
  ])
    assert.equal(online(`Bonjour, ${other}, mon four est en panne.`).fiche.client, null, other);
});

test("a town that only starts like one of ours", () => {
  const at = (place) => online(`Bonjour, c'est la Boulangerie Saint-Martin ${place}, le four est en panne.`).fiche.client?.id ?? null;
  assert.equal(at("à Clichy"), "CLI-11428");
  for (const place of ["à Clichy-sous-Bois", "à clichy sous bois", "à Saint-Cloud", "à Clichy et à Puteaux"]) assert.equal(at(place), null, place);
  assert.equal(online("C'est Crêpes et Co à Nanterre-Ville, le frigo est en panne.").fiche.client?.id, "CLI-21741");
});

test("the call of the stage, however it goes on after the town", () => {
  const ends = [
    ", ma machine à glaçons ne fait plus de glace.",
    ", et on a du monde ce soir, la machine à glaçons est en panne.",
    " et j'ai une machine à glaçons en panne depuis ce matin.",
    ". On a la machine à glaçons en panne, venez vite s'il vous plaît.",
    " à l'appareil, la machine à glaçons ne marche plus.",
    ", je suis la gérante, la machine à glaçons fuit.",
    " on a un groupe de vingt personnes à midi et plus de glaçons",
    ", c'est à propos de la machine à glaçons, elle ne fait plus de glace.",
    " de nouveau, la machine à glaçons est en panne.",
    ", la machine à glaçons de la cuisine est à l'arrêt, elle est en panne.",
  ];
  for (const end of ends) {
    const r = online(`Bonjour, c'est Crêpes et Co à Nanterre${end}`);
    assert.equal(r.fiche.client?.id, "CLI-21741", end);
    assert.equal(r.fiche.machine?.id, "EQ-242112", end);
  }
});

// ---------- a text made to hurt ----------

/** 21 ms on a Mac. The bug took 6 s. The machines of GitHub are slow and shared: the best of three runs is the code. */
const MOST_MS = 250;

test("no text of 2 000 characters holds the app", () => {
  const word = (n, seed) => Array.from({ length: n }, (_, i) => "abcdefghijklmnopqrstuvwxyz"[(i * 7 + seed * 13 + ((i * seed) % 11)) % 26]).join("");
  const fill = (make) => Array.from({ length: 400 }, (_, i) => make(i)).join(" ").slice(0, 2000);
  const texts = [
    `ici le restaurant ${fill((i) => word(385, i))}`,
    `ici le restaurant ${fill((i) => word(24, i))}`,
    fill((i) => `ici le restaurant ${word(8, i)} ${word(9, i)}.`),
    fill((i) => `chez le bistrot ${["quartier", "saint martin", "garnier", "lili"][i % 4]} express corner`),
    fill(() => "maison saint martin"),
    fill(() => "ne"),
    fill(() => "pas de la"),
    fill(() => "joint porte"),
    fill(() => "perdre le four"),
    fill(() => "est a moins"),
    fill(() => "si le four"),
    "a".repeat(2000),
  ];
  online("Bonjour, c'est Crêpes et Co à Nanterre, mon four est en panne.");
  for (const text of texts) {
    const runs = [1, 2, 3].map(() => {
      const start = performance.now();
      online(text.slice(0, 2000));
      return performance.now() - start;
    });
    const ms = Math.min(...runs);
    assert.ok(ms < MOST_MS, `${ms.toFixed(0)} ms: ${text.slice(0, 40)}`);
  }
});
