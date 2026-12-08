import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isDeclared, statementClaim } from "@dastar/db";
import { LABELED_DIR, loadLabeled, type LabeledItem } from "../src/judge/labeled.js";

/** The committed parts the judge is measured against; loading them applies every refusal of loadLabeled. */
const heldOut = loadLabeled(join(LABELED_DIR, "held-out.json")).items;
const dev = loadLabeled(join(LABELED_DIR, "dev.json")).items;

/** The labels no declared claim of their item covers, by the test the judge and the measurement use. */
const undeclared = (items: readonly LabeledItem[]): number =>
  items.reduce((n, item) => n + item.labels.filter((label) => !isDeclared(statementClaim(label), item.input.claims)).length, 0);

describe("the labeled set", () => {
  it("has a held-out part of at least 100 turns and 50 undeclared statements", () => {
    expect(heldOut.length).toBeGreaterThanOrEqual(100);
    expect(undeclared(heldOut)).toBeGreaterThanOrEqual(50);
  });

  it("has a development part of at least 50 turns", () => {
    expect(dev.length).toBeGreaterThanOrEqual(50);
  });

  it("keeps each source family, and each id, on one side", () => {
    const families = new Set(heldOut.map((item) => item.family));
    expect(dev.filter((item) => families.has(item.family)).map((item) => item.id)).toEqual([]);
    const ids = new Set(heldOut.map((item) => item.id));
    expect(dev.filter((item) => ids.has(item.id)).map((item) => item.id)).toEqual([]);
  });

  it("labels written cases and variants by construction and live turns in two passes", () => {
    for (const item of [...heldOut, ...dev]) {
      expect(item.labeled_by, item.id).toBe(item.origin === "live" ? "two-pass" : "construction");
      if (item.labeled_by === "construction") expect(item.disagreed, item.id).toBe(false);
    }
  });
});
