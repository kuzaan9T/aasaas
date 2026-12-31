"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";

/** A password field whose text can be shown, so a typing mistake is easy to find. */
export function PasswordInput(props: React.ComponentProps<"input">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} autoCapitalize="off" spellCheck={false} className="pr-18" />
      <button type="button" onClick={() => setShown(!shown)} className="absolute inset-y-0 right-0 cursor-pointer rounded-md px-4 text-sm font-medium text-primary">
        {shown ? "Hide" : "Show"}<span className="sr-only"> password</span>
      </button>
    </div>
  );
}
