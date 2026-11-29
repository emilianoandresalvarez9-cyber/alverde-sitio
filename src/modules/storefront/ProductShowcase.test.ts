import { describe, expect, it } from "vitest";
import { directionTo, stepIndex, visibleIndex } from "./ProductShowcase";

describe("stepIndex", () => {
  it("avanza y vuelve de a uno", () => {
    expect(stepIndex(0, 1, 6)).toBe(1);
    expect(stepIndex(3, -1, 6)).toBe(2);
  });

  it("da la vuelta en los extremos", () => {
    expect(stepIndex(5, 1, 6)).toBe(0);
    expect(stepIndex(0, -1, 6)).toBe(5);
  });
});

describe("directionTo", () => {
  it("una miniatura de más adelante entra por la derecha y una de atrás por la izquierda", () => {
    expect(directionTo(1, 4)).toBe(1);
    expect(directionTo(4, 1)).toBe(-1);
  });
});

describe("visibleIndex", () => {
  it("si llegan menos productos que la posición en la que estaba el visitante, muestra el último", () => {
    expect(visibleIndex(2, 1)).toBe(0);
    expect(visibleIndex(4, 3)).toBe(2);
    expect(visibleIndex(1, 3)).toBe(1);
  });
});
