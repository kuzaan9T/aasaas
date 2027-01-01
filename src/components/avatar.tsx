/** The user's photo, or the first letters of the name. */
export function Avatar({ name, photoUrl, large }: { name: string; photoUrl: string | null; large?: boolean }) {
  const size = large ? "size-20 text-2xl" : "size-8 text-xs";
  // eslint-disable-next-line @next/next/no-img-element -- a private 256 pixel picture needs no further processing
  if (photoUrl) return <img src={photoUrl} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""].map((word) => Array.from(word ?? "")[0] ?? "").join("").toUpperCase();
  return <span aria-hidden="true" className={`${size} grid shrink-0 place-items-center rounded-full bg-brand font-bold text-button-foreground`}>{initials}</span>;
}
