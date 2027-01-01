/** The first stop of the Tab key, so nobody has to go through the whole menu. */
export function SkipLink() {
  return <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:font-medium focus:text-foreground">Skip to content</a>;
}
