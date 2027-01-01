"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { callApi } from "@/lib/api-client";
import { CURRENCIES, STAGES, type WorkspaceInput, workspaceSchema } from "@/lib/workspace-schema";
import { Field } from "./field";
import { Notice } from "./notice";
import { Select } from "./select";
import { useUnsaved } from "./use-unsaved";

export type BusinessForm = UseFormReturn<WorkspaceInput>;

const errorOf = (form: BusinessForm, name: keyof WorkspaceInput) => form.formState.errors[name]?.message;

/** What the business is. Only these fields are required. */
export function IdeaFields({ form }: { form: BusinessForm }) {
  return (
    <>
      <Field
        id="idea"
        label="Describe your business idea"
        hint="For example: collect laundry from homes and return it clean the next day."
        error={errorOf(form, "idea")}
      >
        <Textarea rows={4} {...form.register("idea")} />
      </Field>
      <Field id="name" label="Business name" hint="You can change it later." error={errorOf(form, "name")}>
        <Input {...form.register("name")} />
      </Field>
    </>
  );
}

/** Where it is and what money there is. */
export function MoneyFields({ form }: { form: BusinessForm }) {
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="city" label="City" error={errorOf(form, "city")}>
          <Input {...form.register("city")} />
        </Field>
        <Field id="country" label="Country" error={errorOf(form, "country")}>
          <Input {...form.register("country")} />
        </Field>
        <Field id="budget" label="Startup budget" error={errorOf(form, "budget")}>
          <Input inputMode="decimal" {...form.register("budget")} />
        </Field>
        <Field id="currency" label="Currency" error={errorOf(form, "currency")}>
          <Select {...form.register("currency")}>
            {CURRENCIES.map((code) => (
              <option key={code}>{code}</option>
            ))}
          </Select>
        </Field>
      </div>
    </>
  );
}

/** What else the team can use. */
export function DetailFields({ form }: { form: BusinessForm }) {
  return (
    <>
      <Field id="stage" label="Current stage" error={errorOf(form, "stage")}>
        <Select {...form.register("stage")}>
          {Object.entries(STAGES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="industry" label="Industry" error={errorOf(form, "industry")}>
        <Input {...form.register("industry")} />
      </Field>
      <Field id="targetCustomers" label="Target customers" error={errorOf(form, "targetCustomers")}>
        <Textarea rows={3} {...form.register("targetCustomers")} />
      </Field>
      <Field id="goals" label="Goals" error={errorOf(form, "goals")}>
        <Textarea rows={3} {...form.register("goals")} />
      </Field>
      <Field
        id="constraints"
        label="Constraints"
        hint="For example: no vehicle, or available only in the evenings."
        error={errorOf(form, "constraints")}
      >
        <Textarea rows={3} {...form.register("constraints")} />
      </Field>
    </>
  );
}

/** Edits a business. New businesses use the guided form in new-business.tsx. */
export function WorkspaceForm({ workspaceId, initial }: { workspaceId: string; initial: WorkspaceInput }) {
  const router = useRouter();
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string }>();
  const form = useForm<WorkspaceInput>({ resolver: zodResolver(workspaceSchema), defaultValues: initial });
  const { isSubmitting, isDirty } = form.formState;
  useUnsaved(isDirty && !isSubmitting);

  async function save(values: WorkspaceInput) {
    setNotice(undefined);
    const result = await callApi<{ id: string }>("PUT", `/api/v1/workspaces/${workspaceId}`, values);
    if (!result.ok) {
      setNotice({ tone: "error", text: result.error });
      for (const [name, messages] of Object.entries(result.fields ?? {})) {
        form.setError(name as keyof WorkspaceInput, { message: messages[0] });
      }
      return;
    }
    form.reset(values);
    setNotice({ tone: "success", text: "Your changes have been saved." });
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(save)} noValidate className="space-y-10">
      <fieldset className="space-y-5">
        <legend className="mb-4 text-lg font-semibold">Business idea</legend>
        <IdeaFields form={form} />
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="mb-1 text-lg font-semibold">Business details</legend>
        <p className="text-sm text-muted-foreground">All fields are optional. You can add details at any time.</p>
        <MoneyFields form={form} />
        <DetailFields form={form} />
      </fieldset>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save changes"}</Button>
    </form>
  );
}
