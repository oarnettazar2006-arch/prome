/**
 * Tab titles, in both languages. The server writes the French one (tab, link previews);
 * `Langue.tsx` shows the English one when the reader picks EN.
 */
export const TITRES = {
  appel: { fr: "PROME · Service client et planning", en: "PROME · Customer service and scheduling" },
  equipe: { fr: "PROME · Équipe", en: "PROME · Team" },
  technicien: { fr: "PROME · Technicien", en: "PROME · Technician" },
  tournee: { fr: "PROME · Ma journée", en: "PROME · My day" },
  direction: { fr: "PROME · Logistique et direction", en: "PROME · Logistics and management" },
  journal: { fr: "PROME · Journal de nuit", en: "PROME · Night log" },
  capot: { fr: "PROME · Sous le capot", en: "PROME · Under the hood" },
  design: { fr: "PROME · Référence de design", en: "PROME · Design reference" },
} as const;
