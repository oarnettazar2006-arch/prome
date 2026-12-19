// What a server computes once. In production, Next.js loads a module twice: for the startup hook
// (instrumentation.ts) and for the routes. A value kept in the module would be computed twice too,
// so it is kept on the process. In development it stays in the module: an edit then resets it.
const onProcess = globalThis as { __prome?: Map<string, unknown> };
const store: Map<string, unknown> =
  process.env.NODE_ENV === "production" ? (onProcess.__prome ??= new Map()) : new Map();

/** The same container for every copy of the module. `make` runs once. */
export function shared<T>(name: string, make: () => T): T {
  if (!store.has(name)) store.set(name, make());
  return store.get(name) as T;
}
