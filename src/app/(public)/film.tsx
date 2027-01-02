"use client";

import { useEffect, useRef, useState } from "react";
import cover from "@/images/film/cover.webp";
import coverSmall from "@/images/film/cover-small.webp";

// The films are not in the repository or the app image: see "The film" in docs/deployment.md.
const FILM = "/media/aasaas-film-1080.mp4";
const FILM_SMALL = "/media/aasaas-film-720.mp4";

/** The film about Aasaas. Only the cover loads with the page; the film itself waits for a click. */
export function Film() {
  const [state, setState] = useState<"cover" | "playing" | "failed">("cover");
  const [source, setSource] = useState(FILM);
  const video = useRef<HTMLVideoElement>(null);

  // The button disappears after the click, so the keyboard continues on the film.
  useEffect(() => {
    if (state === "playing") video.current?.focus();
  }, [state]);

  function play() {
    setSource(window.matchMedia("(max-width: 767px)").matches ? FILM_SMALL : FILM);
    setState("playing");
  }

  return (
    <div className="rounded-[1.125rem] border border-brand/65 bg-panel p-[5px] shadow-[0_0_50px] shadow-brand/40 sm:rounded-[1.875rem] sm:p-2.5 sm:shadow-[0_0_130px]">
      <div className="relative aspect-video overflow-hidden rounded-[0.8125rem] bg-black sm:rounded-[1.3125rem]">
        {state === "playing" ? (
          <video ref={video} src={source} poster={cover.src} controls autoPlay playsInline aria-label="Film about Aasaas" onError={() => setState("failed")} className="size-full" />
        ) : (
          <button type="button" onClick={play} className="group absolute inset-0 size-full cursor-pointer -outline-offset-4 focus-visible:outline-white">
            <span className="sr-only">Play the film, 2 minutes 30 seconds</span>
            <picture><img
              src={cover.src}
              srcSet={`${coverSmall.src} ${coverSmall.width}w, ${cover.src} ${cover.width}w`}
              sizes="(max-width: 1279px) 100vw, 1152px"
              width={cover.width}
              height={cover.height}
              loading="lazy"
              alt=""
              className="size-full object-cover"
            /></picture>
            <span aria-hidden className="absolute top-1/2 left-1/2 grid size-15 -translate-1/2 place-items-center rounded-full bg-white text-black shadow-xl transition-transform group-hover:scale-105 motion-reduce:transition-none sm:size-27">
              <svg viewBox="0 0 24 24" fill="currentColor" className="size-6.5 sm:size-11"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" /></svg>
            </span>
            <span aria-hidden className="absolute right-2.5 bottom-2.5 rounded-md bg-black/75 px-2 py-0.5 text-sm font-semibold text-white sm:right-5 sm:bottom-5 sm:px-3 sm:py-1 sm:text-base">2:30</span>
          </button>
        )}
        {state === "failed" && <p role="alert" className="absolute inset-x-0 bottom-0 bg-black/85 p-3 text-center text-sm text-white sm:text-base">The film could not be played. Check your connection and try again.</p>}
        <CopyLink />
      </div>
    </div>
  );
}

/** Lies on the film and copies the address of this section, so the person who receives it lands on the film inside the site. */
function CopyLink() {
  const [state, setState] = useState<"ready" | "copied" | "refused">("ready");

  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("ready"), 4000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/#film`);
      setState("copied");
    } catch {
      setState("refused"); // the browser does not allow copying, so the link is shown instead
    }
  }

  return (
    <div className="absolute top-2 right-2 flex max-w-[calc(100%-1rem)] items-center gap-2 text-sm font-medium text-white sm:top-4 sm:right-4">
      <p role="status" className={state === "ready" ? "sr-only" : "rounded-md bg-black/80 px-3 py-2 select-text"}>
        {state === "copied" && "Link copied"}
        {state === "refused" && `${window.location.origin}/#film`}
      </p>
      <button type="button" onClick={copy} title="Copy link to the film" className="flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-black/75 hover:bg-black focus-visible:outline-white sm:px-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4.5"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
        <span className="sr-only sm:not-sr-only">Copy link</span>
        <span className="sr-only"> to the film</span>
      </button>
    </div>
  );
}
