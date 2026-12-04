// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import {
  PAGE_SIZE,
  countByBand,
  filterLevels,
  filterToParams,
  numberLevels,
  pageSlots,
  paginate,
  parseFilter,
} from "../../src/features/level-select/level-filter";

const numbered = numberLevels(BUILT_IN_LEVELS);

describe("numberLevels", () => {
  it("numbers levels by pack position, starting at 1", () => {
    expect(numbered[0]).toMatchObject({ number: 1, level: BUILT_IN_LEVELS[0] });
    expect(numbered.at(-1)?.number).toBe(BUILT_IN_LEVELS.length);
  });
});

describe("parseFilter / filterToParams", () => {
  it("defaults when the URL has nothing", () => {
    expect(parseFilter(new URLSearchParams())).toEqual({ band: "all", status: "all", page: 1 });
  });

  it("ignores unknown or malformed values instead of failing", () => {
    const params = new URLSearchParams("band=nonsense&status=maybe&page=-4");
    expect(parseFilter(params)).toEqual({ band: "all", status: "all", page: 1 });
    expect(parseFilter(new URLSearchParams("page=abc")).page).toBe(1);
  });

  it("round-trips a filter and leaves defaults out of the address", () => {
    const filter = { band: "hard", status: "todo", page: 3 } as const;
    expect(filterToParams(filter).toString()).toBe("band=hard&status=todo&page=3");
    expect(parseFilter(filterToParams(filter))).toEqual(filter);
    expect(filterToParams({ band: "all", status: "all", page: 1 }).toString()).toBe("");
  });
});

describe("filterLevels / countByBand", () => {
  const first = BUILT_IN_LEVELS[0]!;
  const completed = { [first.id]: { bestMoves: 3 } };

  it("filters by band, keeping pack order and numbers", () => {
    const easy = filterLevels(numbered, { band: "easy", status: "all" }, {});
    expect(easy.length).toBeGreaterThan(0);
    expect(easy.every((item) => item.level.difficulty === "easy")).toBe(true);
    expect(easy.map((i) => i.number)).toEqual([...easy.map((i) => i.number)].sort((a, b) => a - b));
  });

  it("splits levels into done and to do by progress", () => {
    const done = filterLevels(numbered, { band: "all", status: "done" }, completed);
    const todo = filterLevels(numbered, { band: "all", status: "todo" }, completed);
    expect(done.map((i) => i.level.id)).toEqual([first.id]);
    expect(done.length + todo.length).toBe(numbered.length);
  });

  it("counts per band under the current status", () => {
    const all = countByBand(numbered, "all", completed);
    expect(all.all).toBe(numbered.length);
    expect(all.starter + all.easy + all.medium + all.hard + all.expert + all.challenge).toBe(all.all);
    const done = countByBand(numbered, "done", completed);
    expect(done.all).toBe(1);
    expect(done[first.difficulty]).toBe(1);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 5_000 }, (_, i) => i + 1);

  it("slices a large list into pages of PAGE_SIZE", () => {
    const page = paginate(items, 2);
    expect(page.items).toHaveLength(PAGE_SIZE);
    expect(page.items[0]).toBe(PAGE_SIZE + 1);
    expect(page).toMatchObject({ page: 2, pageCount: Math.ceil(5_000 / PAGE_SIZE), total: 5_000 });
    expect([page.from, page.to]).toEqual([PAGE_SIZE + 1, PAGE_SIZE * 2]);
  });

  it("shows a short last page", () => {
    const last = paginate(items, 9_999);
    expect(last.page).toBe(last.pageCount);
    expect(last.items.at(-1)).toBe(5_000);
    expect(last.to).toBe(5_000);
  });

  it("clamps an out-of-range page instead of showing nothing", () => {
    expect(paginate(items.slice(0, 10), 7).page).toBe(1);
    expect(paginate(items, 0).page).toBe(1);
  });

  it("handles an empty list", () => {
    expect(paginate([], 1)).toMatchObject({ items: [], page: 1, pageCount: 1, total: 0, from: 0, to: 0 });
  });
});

describe("pageSlots", () => {
  it("shows every page when there are few", () => {
    expect(pageSlots(1, 1)).toEqual([1]);
    expect(pageSlots(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps the bar short for hundreds of pages, with gaps", () => {
    expect(pageSlots(100, 209)).toEqual([1, "gap", 99, 100, 101, "gap", 209]);
  });

  it("shows a longer run near either end", () => {
    expect(pageSlots(1, 209)).toEqual([1, 2, 3, 4, "gap", 209]);
    expect(pageSlots(209, 209)).toEqual([1, "gap", 206, 207, 208, 209]);
  });

  it("shows a lone skipped page as that page, because a gap would hide no more than the number", () => {
    expect(pageSlots(4, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    // Two or more skipped pages do become a gap.
    expect(pageSlots(5, 20)).toEqual([1, "gap", 4, 5, 6, "gap", 20]);
  });

  describe("compact (phone) layout", () => {
    /** Counts the numbered buttons in a bar, ignoring gaps. */
    const numbers = (slots: ReturnType<typeof pageSlots>) => slots.filter((s) => s !== "gap").length;

    it("shows every page when there are four or fewer", () => {
      expect(pageSlots(1, 1, true)).toEqual([1]);
      expect(pageSlots(2, 4, true)).toEqual([1, 2, 3, 4]);
    });

    it("shows only the first, current and last pages, with gaps between", () => {
      expect(pageSlots(4, 8, true)).toEqual([1, "gap", 4, "gap", 8]);
      expect(pageSlots(100, 209, true)).toEqual([1, "gap", 100, "gap", 209]);
    });

    it("adds the neighbouring page on the first and last page so there is a visible next step", () => {
      expect(pageSlots(1, 8, true)).toEqual([1, 2, "gap", 8]);
      expect(pageSlots(8, 8, true)).toEqual([1, "gap", 7, 8]);
    });

    it("keeps a one-page gap as a gap, so the bar never grows to four numbers", () => {
      expect(pageSlots(3, 8, true)).toEqual([1, "gap", 3, "gap", 8]);
    });

    it("never shows more than three numbered buttons and always includes first, current and last", () => {
      for (const count of [5, 8, 20, 209]) {
        for (let page = 1; page <= count; page++) {
          const slots = pageSlots(page, count, true);
          expect(numbers(slots)).toBeLessThanOrEqual(3);
          expect(slots).toContain(1);
          expect(slots).toContain(page);
          expect(slots).toContain(count);
        }
      }
    });

    it("is shorter than the wide layout whenever there are enough pages to collapse", () => {
      expect(pageSlots(4, 8, true).length).toBeLessThan(pageSlots(4, 8).length);
    });
  });

  it("always includes the first, current and last pages in order", () => {
    for (const [page, count] of [[2, 30], [15, 30], [29, 30], [4, 8]] as const) {
      const slots = pageSlots(page, count);
      const numbers = slots.filter((s): s is number => s !== "gap");
      expect(numbers[0]).toBe(1);
      expect(numbers.at(-1)).toBe(count);
      expect(numbers).toContain(page);
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    }
  });
});
