"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { callApi } from "@/lib/api-client";
import type { ProfileInput } from "@/lib/founder-schema";

/** Only the browser knows where the founder is. Saved once, so that dates, reminders and the greeting are right from the start. */
export function SaveTimeZone({ profile }: { profile: ProfileInput }) {
  const router = useRouter();
  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    callApi("PUT", "/api/v1/account/profile", { ...profile, timeZone }).then((saved) => saved.ok && router.refresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);
  return null;
}
