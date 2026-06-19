import { describe, it, expect } from "vitest";
import { pvPercent } from "./ui";

describe("pvPercent", () => {
  it("metade", () => {
    expect(pvPercent(5, 10)).toBe(50);
  });
  it("cheio", () => {
    expect(pvPercent(10, 10)).toBe(100);
  });
  it("zero", () => {
    expect(pvPercent(0, 10)).toBe(0);
  });
  it("acima do maximo trava em 100", () => {
    expect(pvPercent(15, 10)).toBe(100);
  });
  it("max <= 0 retorna 0", () => {
    expect(pvPercent(5, 0)).toBe(0);
  });
});
