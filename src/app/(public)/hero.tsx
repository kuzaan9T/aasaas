"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { readDraft, saveDraft } from "@/lib/draft";
import { SCENES, type Scene } from "./scenes";

const MIN = 20; // the same limits as the business form
const MAX = 3000;

/** The first screen: a photograph, one question and a place to answer it. */
export function Hero({ loggedIn }: { loggedIn: boolean }) {
  const [wanted, setWanted] = useState(0);
  const [visible, setVisible] = useState(0); // follows `wanted` when the photograph has arrived
  const [opened, setOpened] = useState([0]); // only these photographs are downloaded
  const scene = SCENES[visible] ?? SCENES[0];

  function show(index: number) {
    const next = (index + SCENES.length) % SCENES.length;
    setWanted(next);
    if (opened.includes(next)) setVisible(next);
    else setOpened([...opened, next]);
  }

  return (
    <section id="idea" className="relative isolate flex min-h-[calc(100svh-4rem)] lg:min-h-[calc(100svh-5.25rem)] flex-col overflow-hidden bg-frame text-white">
      <div className="absolute inset-0 -z-10">
        {opened.map((index) => (
          <Photograph
            key={index}
            scene={SCENES[index] ?? SCENES[0]}
            first={index === 0}
            shown={index === visible}
            onReady={() => index === wanted && setVisible(index)}
            onFail={() => {
              setOpened((all) => all.filter((i) => i !== index));
              setWanted(visible);
            }}
          />
        ))}
        {/* Darkens the photograph only where the text stands. */}
        <div className="absolute inset-0 bg-linear-to-t from-frame from-45% via-frame/70 via-60% to-transparent to-80% md:bg-linear-to-r md:from-frame/90 md:from-10% md:via-frame/60 md:via-45% md:to-75%" />
      </div>

      <div className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col px-4 pt-[34svh] pb-6 sm:px-6 lg:px-16 lg:pb-10 xl:px-20 md:pt-12">
        <div className="mt-auto max-w-xl md:my-auto xl:max-w-2xl">
          <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-7xl lg:leading-[1.04]">What business would you start?</h1>
          <p className="mt-3 text-lg text-white/90 lg:mt-5 lg:text-xl">Build a plan with seven AI specialists.</p>
          <Composer example={scene.idea} loggedIn={loggedIn} />
        </div>
        <div className="mt-6 flex items-center justify-between gap-4 md:justify-end">
          <p aria-live="polite" className="rounded-full bg-frame/80 py-1.5 text-sm font-medium md:px-4">
            <span className="sr-only">Photograph {visible + 1} of {SCENES.length}: </span>
            {scene.title}
          </p>
          <div className="flex gap-2">
            <Arrow label="Previous photograph" path="M10 3L5 8l5 5" onClick={() => show(wanted - 1)} />
            <Arrow label="Next photograph" path="M6 3l5 5-5 5" onClick={() => show(wanted + 1)} />
          </div>
        </div>
      </div>
    </section>
  );
}

type PhotographProps = { scene: Scene; first: boolean; shown: boolean; onReady: () => void; onFail: () => void };

function Photograph({ scene, first, shown, onReady, onFail }: PhotographProps) {
  return (
    <picture>
      <source media="(max-width: 767px)" type="image/avif" srcSet={scene.tall.src} />
      <source type="image/avif" srcSet={`${scene.medium.src} ${scene.medium.width}w, ${scene.wide.src} ${scene.wide.width}w`} sizes="100vw" />
      <img
        src={scene.fallback.src}
        width={scene.wide.width}
        height={scene.wide.height}
        alt={scene.alt}
        aria-hidden={!shown}
        fetchPriority={first ? "high" : "auto"}
        onLoad={onReady}
        onError={first ? undefined : onFail}
        className={`absolute inset-x-0 top-0 h-[62svh] w-full object-cover object-[50%_20%] transition-opacity duration-700 motion-reduce:transition-none md:h-full md:object-[85%_25%] lg:object-[70%_25%] ${shown ? "opacity-100" : "opacity-0"}`}
      />
    </picture>
  );
}

function Arrow({ label, path, onClick }: { label: string; path: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center rounded-full border border-white/70 bg-frame/50 hover:bg-white hover:text-primary focus-visible:outline-white"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </button>
  );
}

/** The visitor's idea. It is kept in the browser while they create an account. */
function Composer({ example, loggedIn }: { example: string; loggedIn: boolean }) {
  const router = useRouter();
  const field = useRef<HTMLTextAreaElement>(null);
  const [ready, setReady] = useState(false);
  const [own, setOwn] = useState(false); // the visitor wrote something: never replace it
  const [error, setError] = useState<string>();

  useEffect(() => {
    const input = field.current;
    if (!input) return;
    // Text typed before this script was ready wins over an idea from an earlier visit.
    input.value ||= readDraft() ?? "";
    setOwn(input.value !== "");
    setReady(true);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const idea = field.current?.value.trim() ?? "";
    if (idea.length < MIN) {
      setError(idea ? "Please describe your idea in at least 20 characters." : "Enter your business idea, or try an example.");
      field.current?.focus();
    } else if (saveDraft(idea)) {
      router.push(loggedIn ? "/workspaces/new" : "/register?idea=1");
    } else {
      setError("Your browser is blocking local storage, so your idea cannot be saved. Copy the text, then create an account.");
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 lg:mt-9">
      <div className="flex items-end gap-2 rounded-2xl bg-background p-2 pl-4 text-foreground focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-brand">
        <textarea
          ref={field}
          rows={3}
          maxLength={MAX}
          aria-label="Your business idea"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "idea-error" : undefined}
          placeholder="Describe your idea, city and budget…"
          enterKeyHint="go"
          onInput={(event) => {
            setOwn(event.currentTarget.value !== "");
            setError(undefined);
          }}
          onKeyDown={(event) => {
            // Enter sends, Shift and Enter starts a new line.
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (ready) event.currentTarget.form?.requestSubmit();
          }}
          className="max-h-48 min-h-20 w-full resize-none bg-transparent py-2 text-base leading-relaxed outline-none placeholder:text-muted-foreground lg:min-h-24 lg:text-lg"
        />
        <button
          type="submit"
          disabled={!ready}
          aria-label="Continue with this idea"
          className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl bg-button text-button-foreground hover:bg-button/90"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
          </svg>
        </button>
      </div>
      <div className="mt-2 flex min-h-11 items-center">
        {error ? (
          <p id="idea-error" role="alert" className="font-medium">{error}</p>
        ) : own ? (
          <p className="text-sm text-white/85">{loggedIn ? "Next, add the details of this business. Nothing starts without your click." : "Next, create an account. Your idea will be saved in this browser."}</p>
        ) : null}
        {!own && (
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              if (!field.current) return;
              field.current.value = example;
              setError(undefined);
              field.current.focus();
            }}
            className={`cursor-pointer py-2 font-medium whitespace-nowrap underline underline-offset-4 focus-visible:outline-white ${error ? "ml-4" : ""}`}
          >
            Try an example
          </button>
        )}
      </div>
    </form>
  );
}
