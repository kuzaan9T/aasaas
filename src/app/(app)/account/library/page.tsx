import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format-date";
import { LIBRARY_KINDS, SORTS, listLibrary } from "@/lib/library";
import { requireUserPage } from "@/lib/session";
import { listWorkspaces } from "@/lib/workspaces";

export const metadata: Metadata = { title: "My library" };

const PAGE = 50;
type Search = { q?: string; kind?: string; business?: string; sort?: string; page?: string };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUserPage();
  const search = await searchParams;
  const workspaces = await listWorkspaces(user.id);
  const chosen = workspaces.filter((w) => !search.business || w.id === search.business);
  const items = await listLibrary(chosen, { query: search.q, kind: search.kind, sort: search.sort });
  const pages = Math.max(1, Math.ceil(items.length / PAGE));
  const page = Math.min(pages, Math.max(1, Number(search.page) || 1));
  const isFiltered = Boolean(search.q || search.kind || search.business);
  const to = (n: number) => `?${new URLSearchParams({ ...search, page: String(n) })}`;
  return (
    <div className="max-w-4xl">
      <PageTitle title="My library">Your plans, reports, decisions, documents and conversations from every business, in one place.</PageTitle>
      {/* A normal form, so that a search has an address and the browser's back button works. */}
      <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]" role="search">
        <Input type="search" name="q" aria-label="Search the library" placeholder="Search by name" defaultValue={search.q} />
        <Button type="submit" className="order-last sm:order-none">Search</Button>
        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
          <Select name="kind" aria-label="Type" defaultValue={search.kind ?? ""}><option value="">All types</option>{Object.entries(LIBRARY_KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
          <Select name="business" aria-label="Business" defaultValue={search.business ?? ""}><option value="">All businesses</option>{workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</Select>
          <Select name="sort" aria-label="Order" defaultValue={search.sort ?? "newest"}>{Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
        </div>
      </form>
      <p className="mt-6 text-sm text-muted-foreground" role="status">{items.length} {items.length === 1 ? "item" : "items"}</p>
      {items.length === 0 ? (
        <p className="mt-3">{isFiltered ? "Nothing matches your search." : "Your library is empty. Plans, decisions and conversations appear here when you create them."}</p>
      ) : (
        <ul className="mt-2 divide-y border-y">
          {items.slice((page - 1) * PAGE, page * PAGE).map((item) => (
            <li key={item.kind + item.id}>
              <Link href={`/account/library/${item.workspaceId}/${item.kind}/${item.id}`} className="block py-4 hover:bg-accent sm:px-3">
                <span className="block font-medium break-words">{item.title}</span>
                <span className="block text-sm break-words text-muted-foreground">{[LIBRARY_KINDS[item.kind], item.business, item.note, formatDate(item.date)].join(" · ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-4">
          {page > 1 ? <Link href={to(page - 1)} className="text-primary underline">Previous</Link> : <span />}
          <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
          {page < pages ? <Link href={to(page + 1)} className="text-primary underline">Next</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
