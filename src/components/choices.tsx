import { Field } from "@/components/field";
import { Input } from "@/components/ui/input";

const pill = "flex cursor-pointer items-center rounded-full border border-input bg-card px-4 py-2 text-sm has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring";

/** One answer, or none. */
export function Choice({ name, label, options, value, hint }: { name: string; label: string; options: Record<string, string>; value: string; hint?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {[["", "Not specified"], ...Object.entries(options)].map(([key, text]) => (
          <label key={key} className={pill}><input type="radio" name={name} value={key} defaultChecked={value === key} className="sr-only" />{text}</label>
        ))}
      </div>
    </fieldset>
  );
}

/** Any number of answers, with room for the user's own. */
export function Several({ name, label, options, values }: { name: string; label: string; options: string[]; values: string[] }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((text) => (
          <label key={text} className={pill}><input type="checkbox" name={name} value={text} defaultChecked={values.includes(text)} className="sr-only" />{text}</label>
        ))}
      </div>
      <div className="mt-3">
        <Field id={`${name}Other`} label={`Other ${label.toLowerCase().replace("what you want to achieve", "goals")}, separated by commas`}>
          <Input name={`${name}Other`} defaultValue={values.filter((v) => !options.includes(v)).join(", ")} maxLength={300} />
        </Field>
      </div>
    </fieldset>
  );
}

/** The chosen answers of a "Several" together with the user's own words. */
export const chosen = (form: FormData, name: string) => [...form.getAll(name), ...String(form.get(`${name}Other`) ?? "").split(",")].map((s) => String(s).trim()).filter(Boolean);
