import { cloneElement, type ReactElement } from "react";
import { Label } from "@/components/ui/label";

type ControlProps = { id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string };
type Props = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactElement<ControlProps>;
};

/** A labelled form control. Its hint and error are also announced by screen readers. */
export function Field({ id, label, hint, error, children }: Props) {
  const message = error ?? hint;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {cloneElement(children, {
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": message ? `${id}-message` : undefined,
      })}
      {message && (
        <p id={`${id}-message`} className={`text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
