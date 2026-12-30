"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { callApi } from "@/lib/api-client";
import { CURRENCIES, STAGES, type WorkspaceInput, workspaceSchema } from "@/lib/workspace-schema";
import { Field } from "./field";
import { Notice } from "./notice";

const EMPTY: WorkspaceInput = {
  name: "",
  idea: "",
  stage: "idea",
  industry: "",
  country: "",
  city: "",
  currency: "USD",
  budget: "",
  targetCustomers: "",
  goals: "",
  constraints: "",
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-card px-3 text-base aria-invalid:border-destructive md:text-sm";

/** Creates a business, or edits one when workspaceId is given. */
export function WorkspaceForm({ workspaceId, initial = EMPTY }: { workspaceId?: string; initial?: WorkspaceInput }) {
  const router = useRouter();
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string }>();
  const form = useForm<WorkspaceInput>({ resolver: zodResolver(workspaceSchema), defaultValues: initial });
  const { register, formState } = form;
  const error = (name: keyof WorkspaceInput) => formState.errors[name]?.message;

  async function save(values: WorkspaceInput) {
    setNotice(undefined);
    const result = workspaceId
      ? await callApi<{ id: string }>("PUT", `/api/v1/workspaces/${workspaceId}`, values)
      : await callApi<{ id: string }>("POST", "/api/v1/workspaces", values);
    if (!result.ok) {
      setNotice({ tone: "error", text: result.error });
      for (const [name, messages] of Object.entries(result.fields ?? {})) {
        form.setError(name as keyof WorkspaceInput, { message: messages[0] });
      }
      return;
    }
    if (workspaceId) {
      form.reset(values);
      setNotice({ tone: "success", text: "Your changes were saved." });
      router.refresh();
    } else {
      router.push(`/w/${result.data.id}`);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(save)} noValidate className="space-y-10">
      <fieldset className="space-y-5">
        <legend className="mb-4 text-lg font-semibold">The idea</legend>
        <Field id="name" label="Business name" error={error("name")}>
          <Input {...register("name")} />
        </Field>
        <Field
          id="idea"
          label="What do you want to do?"
          hint="For example: collect laundry from homes, have it washed and deliver it back the next day."
          error={error("idea")}
        >
          <Textarea rows={5} {...register("idea")} />
        </Field>
        <Field id="stage" label="Where are you now?" error={error("stage")}>
          <select className={selectClass} {...register("stage")}>
            {Object.entries(STAGES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 text-lg font-semibold">What you know so far</legend>
        <p className="text-sm text-muted-foreground">Leave anything empty if you are not sure yet.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="city" label="City" error={error("city")}>
            <Input {...register("city")} />
          </Field>
          <Field id="country" label="Country" error={error("country")}>
            <Input {...register("country")} />
          </Field>
          <Field id="budget" label="Money available to start" error={error("budget")}>
            <Input inputMode="decimal" {...register("budget")} />
          </Field>
          <Field id="currency" label="Currency" error={error("currency")}>
            <select className={selectClass} {...register("currency")}>
              {CURRENCIES.map((code) => (
                <option key={code}>{code}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field id="industry" label="Industry" error={error("industry")}>
          <Input {...register("industry")} />
        </Field>
        <Field id="targetCustomers" label="Who are the customers?" error={error("targetCustomers")}>
          <Textarea rows={3} {...register("targetCustomers")} />
        </Field>
        <Field id="goals" label="What do you want to achieve?" error={error("goals")}>
          <Textarea rows={3} {...register("goals")} />
        </Field>
        <Field
          id="constraints"
          label="What limits you?"
          hint="For example: no vehicle, or only free in the evenings."
          error={error("constraints")}
        >
          <Textarea rows={3} {...register("constraints")} />
        </Field>
      </fieldset>

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <Button type="submit" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? "Saving..." : workspaceId ? "Save changes" : "Create business"}
      </Button>
    </form>
  );
}
