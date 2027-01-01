"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Dialog, DropdownMenu } from "radix-ui";
import { useEffect, useState } from "react";
import type { Theme } from "@/lib/founder-schema";
import { remember } from "@/lib/remember";
import { SkipLink } from "./skip-link";
import { Icon, type IconName } from "./icon";
import { Logo } from "./logo";
import { UserMenu } from "./user-menu";

type Business = { id: string; name: string };
type Props = {
  businesses: Business[];
  /** The open business. Without one, the sidebar shows only what belongs to the account. */
  current: Business | null;
  user: { name: string; email: string; photoUrl: string | null };
  unread: number;
  theme: Theme;
  startClosed: boolean;
  children: React.ReactNode;
};
/** `also` are pages that are opened from this one, as a tab or a link. */
type Item = { href: string; label: string; icon: IconName; also?: string[] };

const mainItems = (base: string): Item[] => [
  { href: base, label: "Overview", icon: "overview" },
  { href: `${base}/conversations`, label: "AI Assistant", icon: "chat", also: ["/account/team"] },
  { href: `${base}/plan`, label: "Business Plan", icon: "plan" },
  { href: `${base}/boardroom`, label: "Boardroom", icon: "boardroom" },
  { href: `${base}/finances`, label: "Finances", icon: "usage", also: [`${base}/simulator`] },
  { href: `${base}/tasks`, label: "Tasks", icon: "tasks", also: [`${base}/risks`] },
];
const MEMORY: Item = { href: "/account/memory", label: "AI Memory", icon: "memory" };
const LIBRARY: Item = { href: "/account/library", label: "Library", icon: "library" };
const HELP: Item = { href: "/account/help", label: "Help", icon: "help" };
const moreItems = (base: string): Item[] => [
  MEMORY,
  LIBRARY,
  { href: `${base}/profile`, label: "Business Profile", icon: "business" },
  { href: `${base}/updates`, label: "Updates and documents", icon: "upload" },
  { href: `${base}/history`, label: "History", icon: "history" },
  HELP,
];
const ACCOUNT: Item[] = [{ href: "/workspaces", label: "Your businesses", icon: "business" }, MEMORY, LIBRARY, HELP];
const SETTINGS: Item = { href: "/account", label: "Settings", icon: "settings", also: ["preferences", "notifications", "appearance", "security", "usage"].map((page) => `/account/${page}`) };

/** Pages that are not in the sidebar themselves, for the name in the header. */
const OTHER: [end: string, name: string][] = [
  ["/simulator", "Simulator"], ["/risks", "Risks"], ["/account/team", "AI team"], ["/workspaces/new", "Add a business"], ["/welcome", "About you"],
];

const isOn = ({ href, also = [] }: Item, pathname: string) =>
  pathname === href || also.some((page) => pathname.startsWith(page)) || (href !== "/account" && !/^\/w\/[^/]+$/.test(href) && pathname.startsWith(`${href}/`));

/** The frame of every page after login. On a phone the sidebar is a drawer behind one button. */
export function Sidebar(props: Props) {
  const { current, unread, theme, startClosed, children } = props;
  const pathname = usePathname();
  const [closed, setClosed] = useState(startClosed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [page, setPage] = useState(pathname);
  if (page !== pathname) {
    // Another page has opened, so the drawer closes. Going back must not open it again.
    setPage(pathname);
    setDrawerOpen(false);
  }
  const base = current && `/w/${current.id}`;
  const items = [...(base ? [...mainItems(base), ...moreItems(base)] : ACCOUNT), SETTINGS];
  const name = OTHER.find(([end]) => pathname.endsWith(end))?.[1] ?? items.find((item) => isOn(item, pathname))?.label ?? "Aasaas";

  useEffect(() => {
    remember("theme", theme); // the public pages and the login page use the same colours
    if (current) remember("business", current.id);
  }, [theme, current]);

  function toggle() {
    remember("sidebar", closed ? "open" : "closed");
    setClosed(!closed);
  }

  return (
    <div className="min-h-dvh lg:flex">
      <SkipLink />
      <aside className={`sticky top-0 hidden h-dvh shrink-0 bg-frame text-white transition-[width] duration-200 motion-reduce:transition-none lg:block ${closed ? "w-17" : "w-60"}`}>
        <Menu {...props} closed={closed} />
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-15 items-center gap-3 border-b bg-background px-4 sm:px-8 lg:static lg:mx-11 lg:px-0">
          <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
            <Dialog.Trigger aria-label="Open menu" className="-ml-2.5 grid size-11 cursor-pointer place-items-center rounded-md hover:bg-accent lg:hidden"><Icon name="menu" /></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 lg:hidden" />
              <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-73 max-w-[85vw] bg-frame text-white lg:hidden">
                <Dialog.Title className="sr-only">Menu</Dialog.Title>
                <Menu {...props} onSamePage={() => setDrawerOpen(false)} />
                <Dialog.Close aria-label="Close menu" className="absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-md hover:bg-white/10"><Icon name="close" /></Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <button type="button" onClick={toggle} aria-expanded={!closed} aria-label={closed ? "Show the sidebar" : "Make the sidebar small"} className="-ml-2.5 hidden size-10 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-accent lg:grid">
            <Icon name="collapse" className={`size-5 ${closed ? "rotate-180" : ""}`} />
          </button>
          <p className="truncate text-muted-foreground lg:border-l lg:pl-4">{name}</p>
          <Link href="/account/notifications" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} className="relative -mr-2.5 ml-auto grid size-11 place-items-center rounded-md hover:bg-accent">
            <Icon name="bell" />
            {unread > 0 && <span aria-hidden="true" className="absolute top-2 right-2 size-2.5 rounded-full border-2 border-background bg-brand" />}
          </Link>
        </header>
        <main id="content" tabIndex={-1} className="px-4 pt-6 pb-16 outline-none sm:px-8 lg:px-11 lg:pt-10">
          <div className="mx-auto max-w-[68rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}

const row = "flex min-h-11 w-full cursor-pointer items-center gap-3.5 rounded-md px-3 text-left text-[0.9375rem] text-white/85 outline-offset-0 hover:bg-white/10 focus-visible:outline-white lg:min-h-10.5";

function Menu({ businesses, current, user, closed = false, onSamePage }: Props & { closed?: boolean; onSamePage?: () => void }) {
  const pathname = usePathname();
  const base = current && `/w/${current.id}`;
  const more = base ? moreItems(base) : [];
  const [open, setOpen] = useState(more.some((item) => isOn(item, pathname)));
  const text = closed ? "sr-only" : "min-w-0 leading-snug";

  const link = (item: Item, inner = "") => (
    <li key={item.href}>
      <Link
        href={item.href}
        title={closed ? item.label : undefined}
        aria-current={isOn(item, pathname) ? "page" : undefined}
        onClick={() => pathname === item.href && onSamePage?.()}
        className={`group ${row} aria-[current=page]:bg-white/12 aria-[current=page]:text-white ${inner}`}
      >
        <Icon name={item.icon} className="size-5 group-aria-[current=page]:text-brand" />
        <span className={text}>{item.label}</span>
        <Waiting />
      </Link>
    </li>
  );

  return (
    <div className="flex h-full flex-col overflow-y-auto px-3 pt-4 pb-3">
      <div className="mb-4 flex h-9 items-center px-2.5"><Logo href={base ?? "/workspaces"} small={closed} /></div>
      {current && base && <Switcher businesses={businesses} current={current} closed={closed} />}
      <nav aria-label={base ? "Business pages" : "Account pages"} className="flex flex-1 flex-col">
        <ul className="space-y-0.5">{(base ? mainItems(base) : ACCOUNT).map((item) => link(item))}</ul>
        <ul className="mt-auto space-y-0.5 pt-6">
          {base && (
            <li>
              <button type="button" aria-expanded={open} title={closed ? "More" : undefined} onClick={() => setOpen(!open)} className={row}>
                <Icon name="dots" />
                <span className={text}>More</span>
                {!closed && <Icon name="chevron" className={`ml-auto size-4 ${open ? "rotate-180" : ""}`} />}
              </button>
              {open && <ul className="space-y-0.5">{more.map((item) => link(item, closed ? "" : "pl-4"))}</ul>}
            </li>
          )}
          {link(SETTINGS)}
        </ul>
      </nav>
      <UserMenu {...user} closed={closed} />
    </div>
  );
}

/** Shows at once that a page is on its way, also on a slow connection. */
function Waiting() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="ml-auto size-2 shrink-0 animate-pulse rounded-full bg-brand motion-reduce:animate-none"><span className="sr-only">Loading…</span></span> : null;
}

const choice = "flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-[0.9375rem] outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground";

/** Opens another business on the same page, for example Finances. */
function Switcher({ businesses, current, closed }: { businesses: Business[]; current: Business; closed: boolean }) {
  // Only the section is kept. One conversation or debate belongs to one business.
  const section = /^\/w\/[^/]+\/([a-z]+)/.exec(usePathname())?.[1];
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label={`Business: ${current.name}. Switch business`} title={closed ? current.name : undefined} className={`${row} mb-3 shrink-0 border border-white/15`}>
        <Icon name="business" />
        <span className={closed ? "sr-only" : "min-w-0 flex-1 truncate"}>{current.name}</span>
        {!closed && <Icon name="chevron" className="size-4" />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} collisionPadding={12} className="z-60 max-h-(--radix-dropdown-menu-content-available-height) w-64 overflow-y-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
          <DropdownMenu.Group aria-label="Your businesses">
            {businesses.map(({ id, name }) => (
              <DropdownMenu.Item key={id} asChild>
                <Link href={`/w/${id}${section ? `/${section}` : ""}`} aria-current={id === current.id || undefined} className={choice}>
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  {id === current.id && <Icon name="check" className="size-4 text-primary" />}
                </Link>
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Group>
          <div className="mt-1.5 border-t pt-1.5">
            <DropdownMenu.Item asChild><Link href="/workspaces" className={choice}>All businesses</Link></DropdownMenu.Item>
            <DropdownMenu.Item asChild><Link href="/workspaces/new" className={choice}><Icon name="add" className="size-4" />Add a business</Link></DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
