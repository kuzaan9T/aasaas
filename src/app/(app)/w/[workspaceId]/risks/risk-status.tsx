"use client";

import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { useAction } from "@/components/use-action";

const STATUSES = { open: "Open", mitigated: "Dealt with", accepted: "Accepted" };

export function RiskStatus({ url, title, status }: { url: string; title: string; status: string }) {
  const { busy, error, run } = useAction();
  return (
    <div className="space-y-2">
      <Select className="w-36" aria-label={`Status of ${title}`} value={status} disabled={busy} onChange={(e) => run("PUT", url, { status: e.target.value })}>
        {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Select>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}
