import { describe, expect, it } from "vitest";
import { daysLeftInBin, excerpt, groupByMonth, headline } from "@/lib/db/entries";

describe("entries helpers", () => {
  it("groups by month in the person's time zone", () => {
    // 31 Dec 23:30 UTC is already 1 January in Lagos
    const groups = groupByMonth(
      [{ entryAt: "2026-12-31T23:30:00Z" }, { entryAt: "2026-12-10T08:00:00Z" }, { entryAt: "2026-11-02T08:00:00Z" }],
      "Africa/Lagos",
    );
    expect(groups.map((g) => g.label)).toEqual(["January 2027", "December 2026", "November 2026"]);
  });

  it("uses the title, or the first line, as the headline", () => {
    expect(headline({ title: "  Wait  ", bodyText: "x" })).toBe("Wait");
    expect(headline({ title: "", bodyText: "Be still\nand know" })).toBe("Be still");
    expect(excerpt({ title: "", bodyText: "Be still\nand know\nthat I am" })).toBe("and know that I am");
  });

  it("counts days left in the bin", () => {
    expect(daysLeftInBin("2026-12-01T00:00:00Z", new Date("2026-12-18T00:00:00Z"))).toBe(13);
    expect(daysLeftInBin("2026-10-01T00:00:00Z", new Date("2026-12-18T00:00:00Z"))).toBe(0);
  });
});
