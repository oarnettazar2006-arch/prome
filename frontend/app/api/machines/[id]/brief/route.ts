import { connection } from "next/server";
import { briefDeLaMachine, type BriefSource } from "@/lib/engine/brief";
import { getClient, getMachine, getMachinesOfClient, getTechnicians, getVisitsOfMachine } from "@/lib/data";
import { allow } from "@/lib/harness/policy";

let prenoms: Map<string, string> | null = null;

const source: BriefSource = {
  getMachine,
  getVisitsOfMachine,
  getMachinesOfClient,
  prenomTechnicien(matricule) {
    if (!prenoms) prenoms = new Map(getTechnicians().map((t) => [t.matricule, t.prenom]));
    return prenoms.get(matricule) ?? null;
  },
  clientSousContrat: (clientId) => getClient(clientId)?.sousContrat ?? false,
};

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  allow("preparer_brief");
  const { id } = await ctx.params;
  const date = new URL(request.url).searchParams.get("date");
  const { status, body } = briefDeLaMachine(source, id, date);
  return Response.json(body, { status });
}
