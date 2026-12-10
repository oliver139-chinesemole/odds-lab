/** Temporary page for sections still being built. */
export default function Placeholder({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="mt-3 text-muted">{note ?? 'This section is under construction.'}</p>
    </div>
  );
}
