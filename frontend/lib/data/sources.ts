// Where the rows of a tool come from. Today: the files of the event, read once. Tomorrow: a live tool, which keeps
// its own copy fresh and hands over the latest one. The engine asks lib/data/index.ts and never knows the difference.
// Two sources go through this door so far: the planning and the stock of the vans. The others are still read directly.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { shared } from "../shared.ts";
import type { PlannedVisit, VanStockLine } from "./types.ts";

/** The whole contract of a tool. Read only: there is no way to write through it. */
export interface Source<T> {
  /** The rows as they are now: the same array as last time when nothing changed, a new one otherwise. */
  read(): T[];
}

export interface Sources {
  planning: Source<PlannedVisit>;
  vanStock: Source<VanStockLine>;
}

const DIR = join(process.cwd(), "lib", "data", "generated");

export function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(DIR, name), "utf8")) as T;
}

/** A file of the event, read at the first question and kept in memory. */
function fromFile<T>(name: string): Source<T> {
  let rows: T[] | null = null;
  return { read: () => (rows ??= readJson<T[]>(name)) };
}

const plugged = shared(
  "sources",
  (): Sources => ({ planning: fromFile("planning.json"), vanStock: fromFile("stock-camions.json") }),
);

export const rowsOf = <K extends keyof Sources>(name: K): ReturnType<Sources[K]["read"]> =>
  plugged[name].read() as ReturnType<Sources[K]["read"]>;

/** Connects another tool in place of a source. Returns how to put the previous one back. */
export function plug<K extends keyof Sources>(name: K, source: Sources[K]): () => void {
  const before = plugged[name];
  plugged[name] = source;
  return () => {
    plugged[name] = before;
  };
}
