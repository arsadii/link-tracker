import { describe, it, expect } from "vitest";

describe("vitest node env smoke", () => {
  it("runs in node (lib/** → node env)", () => {
    expect(1 + 1).toBe(2);
  });

  it("uses independent expected literal (anti-tautological example)", () => {
    const items = [{ price: 10 }, { price: 5 }];
    const total = items.reduce((sum, i) => sum + i.price, 0);
    // GOOD: expected is literal 15, not recomputed
    expect(total).toBe(15);
  });
});
