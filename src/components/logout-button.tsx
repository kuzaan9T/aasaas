"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  async function logOut() {
    const { error } = await authClient.signOut();
    if (error) return setFailed(true);
    router.replace("/login");
    router.refresh(); // also clears private pages kept in the browser's memory
  }

  return (
    <button type="button" onClick={logOut} className="cursor-pointer">
      {failed ? "Log out failed. Try again" : "Log out"}
    </button>
  );
}
