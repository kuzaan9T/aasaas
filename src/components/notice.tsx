/** A message about the whole form or page. Errors are announced immediately. */
export function Notice({ tone = "error", children }: { tone?: "error" | "success"; children: React.ReactNode }) {
  const color = tone === "error" ? "border-destructive bg-card text-destructive" : "border-brand bg-accent";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-md border px-3 py-2 text-sm ${color}`}>
      {children}
    </p>
  );
}
