import type { Metadata } from "next";
import { Prose } from "@/components/prose";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <Prose
      title="Terms"
      updated="30 December 2026"
      sections={[
        [
          "What Aasaas is",
          [
            "Aasaas is a student project, made as a final project for the Dugsiiye Mentorship Program. It is provided free of charge and without a guarantee that it will always be available.",
          ],
        ],
        [
          "Not professional advice",
          [
            "Aasaas helps you think through a business. It does not replace a lawyer, an accountant or a licensed adviser. Estimates and projections are not promises. Check important facts yourself before spending money.",
            "The reports are written by AI. They can be wrong or incomplete, even when they show a source. Open the source and read it yourself.",
          ],
        ],
        [
          "Fair use",
          [
            "Enter only information you are allowed to share. Do not try to reach other people's data or to disrupt the service. Accounts that do so may be removed.",
          ],
        ],
      ]}
    />
  );
}
