// The page a visitor wanted to open before they had to log in. It travels in the address
// (/login?next=...), so anyone can change it. Only pages of this website are accepted:
// otherwise a link to our login page could lead on to a dangerous website.

const HERE = "http://this-website";

/** The path when it is a page of this website, otherwise null. */
export function safePath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.length > 1000) return null;
  try {
    const url = new URL(value, HERE);
    const path = url.pathname + url.search;
    // "//name" would mean another website. The API and the login pages are not places to return to.
    if (url.origin !== HERE || path.startsWith("//") || /^\/(api|login|register)(\/|\?|$)/.test(path)) return null;
    return path;
  } catch {
    return null;
  }
}

/** The address of the login page that leads back to a path. */
export const loginPath = (next?: string | null, ended = false) => {
  const query = new URLSearchParams({ ...(next && { next }), ...(ended && { ended: "1" }) }).toString();
  return query ? `/login?${query}` : "/login";
};
