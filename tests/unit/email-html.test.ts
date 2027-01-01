import { describe, expect, it } from "vitest";
import { emailHtml } from "@/lib/email-html";

const site = "https://aasaas.org";

describe("emailHtml", () => {
  it("turns a labelled link to our own site into a button and keeps the link readable", () => {
    const html = emailHtml(`Hello.\n\nChoose a new password:\n${site}/reset?a=1&b=2\n\nAasaas`, site);
    expect(html).toContain(">Choose a new password</a>");
    expect(html).toContain(`href="${site}/reset?a=1&#38;b=2"`);
  });
  it("shows HTML in a business name as text", () => {
    const html = emailHtml('The plan for <img src=x onerror="alert(1)"> is ready', site);
    expect(html).not.toContain("<img");
    expect(html).toContain("&#60;img");
  });
  it("never makes a button of a link to another site", () => {
    expect(emailHtml("Log in here:\nhttps://aasaas.org.example.com/login", site)).not.toContain("<a ");
  });
});
