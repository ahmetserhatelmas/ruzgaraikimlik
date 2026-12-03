export function FormMessage({ state }: { state?: { error?: string; message?: string } }) {
  if (state?.error)
    return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>;
  if (state?.message)
    return (
      <p className="rounded-xl border border-neon/30 bg-neon-soft px-4 py-3 text-sm text-neon-deep">{state.message}</p>
    );
  return null;
}
