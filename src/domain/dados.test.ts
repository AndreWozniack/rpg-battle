import { describe, it, expect } from "vitest";
import { rolarD20, rolarIniciativa } from "./dados";

describe("rolarD20", () => {
  it("rng=0 → 1", () => {
    expect(rolarD20(() => 0)).toBe(1);
  });
  it("rng≈1 → 20", () => {
    expect(rolarD20(() => 0.999)).toBe(20);
  });
});

describe("rolarIniciativa", () => {
  it("total = d20 + bônus", () => {
    const r = rolarIniciativa(3, () => 0.999);
    expect(r.d20).toBe(20);
    expect(r.total).toBe(23);
  });
  it("bônus negativo", () => {
    const r = rolarIniciativa(-2, () => 0);
    expect(r.d20).toBe(1);
    expect(r.total).toBe(-1);
  });
});
