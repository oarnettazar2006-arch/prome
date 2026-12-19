const buildTime = new Date(
  process.env.NEXT_PUBLIC_BUILD_TIME ?? 0,
).toLocaleString("fr-FR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        Kaoly Hackathon · Oscar et Amdy
      </h1>
      <p className="text-muted-foreground">Version du {buildTime}</p>
    </main>
  );
}
