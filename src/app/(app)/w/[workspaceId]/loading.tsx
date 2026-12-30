/** Shown at once after a click, while the next page of the business is prepared. */
export default function Loading() {
  return (
    <div role="status" className="animate-pulse space-y-6 motion-reduce:animate-none">
      <span className="sr-only">Loading</span>
      <div className="h-40 rounded-lg bg-accent" />
      <div className="h-24 rounded-lg bg-accent" />
    </div>
  );
}
