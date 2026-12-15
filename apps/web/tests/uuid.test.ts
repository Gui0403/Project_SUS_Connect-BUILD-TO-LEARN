import { describe, expect, it } from "vitest";
import { isUuid } from "../lib/uuid";

describe("isUuid", () => {
  it("aceita UUID e recusa o resto", () => {
    expect(isUuid("7f9c1a2e-1111-4a4b-9c3d-000000000001")).toBe(true);
    expect(isUuid("nao-e-uuid")).toBe(false);
    expect(isUuid("")).toBe(false);
  });
});
