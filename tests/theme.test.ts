import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { themeBootstrap } from "@/lib/theme";

describe("theme bootstrap", () => {
  it.each([[null, false], ["light", false], ["dark", true]])("uses the saved preference %s", (preference, dark) => {
    let applied: boolean | undefined;
    runInNewContext(themeBootstrap, {
      localStorage: { getItem: () => preference },
      document: { documentElement: { classList: { toggle: (_name: string, value: boolean) => { applied = value; } } } },
    });
    expect(applied).toBe(dark);
  });
});
