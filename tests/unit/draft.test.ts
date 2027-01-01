import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDraft, clearForm, pageAfterLogin, readDraft, readForm, saveDraft, saveForm } from "@/lib/draft";

beforeEach(() => {
  // As in a browser, the saved items are properties of the storage itself and its methods are not listed.
  const storage: Record<string, string> = Object.create({
    getItem(this: Record<string, string>, key: string) { return this[key] ?? null; },
    setItem(this: Record<string, string>, key: string, value: string) { this[key] = value; },
    removeItem(this: Record<string, string>, key: string) { delete this[key]; },
  });
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("sessionStorage", storage);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("the idea from the home page", () => {
  it("is kept until it is cleared, and decides where login leads", () => {
    expect(pageAfterLogin()).toBe("/start");
    expect(saveDraft("A coffee shop")).toBe(true);
    expect(readDraft()).toBe("A coffee shop");
    expect(pageAfterLogin()).toBe("/workspaces/new");
    expect(pageAfterLogin("/w/1/plan")).toBe("/w/1/plan"); // the page that asked for the login comes first
    clearDraft();
    expect(readDraft()).toBeNull();
  });

  it("is removed after seven days", () => {
    vi.useFakeTimers();
    saveDraft("A coffee shop");
    vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);
    expect(readDraft()).toBeNull();
    expect(localStorage.getItem("aasaas-idea")).toBeNull();
  });

  it("survives a browser that blocks storage or holds damaged data", () => {
    localStorage.setItem("aasaas-idea", "{broken");
    expect(readDraft()).toBeNull();
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); } });
    expect(saveDraft("x")).toBe(false);
    expect(readDraft()).toBeNull();
    clearDraft();
  });
});

describe("a business that is half filled in", () => {
  it("is kept for its own user only, until it is cleared", () => {
    saveForm("amina", { step: 1 });
    expect(readForm("amina")).toEqual({ step: 1 });
    expect(readForm("yusuf")).toBeNull();
    clearForm();
    expect(readForm("amina")).toBeNull();
  });
});
