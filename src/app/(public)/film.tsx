"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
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
        {state === "failed" && <p role="alert" className="absolute inset-x-0 top-0 bg-black/85 p-3 text-center text-sm text-white sm:text-base">The film could not be played. Check your connection and try again.</p>}
      </div>
    </div>
  );
}

/** Copies the address of this section, so the person who receives it lands on the film inside the site. */
export function CopyFilmLink() {
  const [message, setMessage] = useState("");

  async function copy() {
    const link = `${window.location.origin}/#film`;
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Link copied. Paste it where you want to share it.");
    } catch {
      setMessage(`Copy this link: ${link}`); // the browser does not allow copying
    }
  }

  return (
    <div className="mt-8 flex flex-col items-center gap-3 sm:mt-12">
      <Button type="button" variant="ghost" size="lg" onClick={copy} className="border border-white/40 hover:bg-white/10 hover:text-white dark:hover:bg-white/10">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
        Copy link to the film
      </Button>
      <p role="status" className="min-h-6 text-white/80 select-text">{message}</p>
    </div>
  );
}
