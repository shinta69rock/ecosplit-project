import { describe, it, expect } from "vitest";
import { classifyDescription, getCategoryById } from "../category-classifier";
import { DEFAULT_CATEGORIES } from "../types";

describe("classifyDescription", () => {
  it("classifies convenience store", () => {
    expect(classifyDescription("セブンイレブン", DEFAULT_CATEGORIES)).toBe("convenience");
    expect(classifyDescription("ファミマで買い物", DEFAULT_CATEGORIES)).toBe("convenience");
    expect(classifyDescription("ローソン", DEFAULT_CATEGORIES)).toBe("convenience");
  });

  it("classifies eating out", () => {
    expect(classifyDescription("レストランでランチ", DEFAULT_CATEGORIES)).toBe("eating_out");
    expect(classifyDescription("カフェ", DEFAULT_CATEGORIES)).toBe("eating_out");
    expect(classifyDescription("居酒屋", DEFAULT_CATEGORIES)).toBe("eating_out");
  });

  it("classifies food/groceries", () => {
    expect(classifyDescription("スーパーで食品", DEFAULT_CATEGORIES)).toBe("food");
  });

  it("classifies daily necessities", () => {
    expect(classifyDescription("ドラッグストアでシャンプー", DEFAULT_CATEGORIES)).toBe("daily");
  });

  it("classifies transport", () => {
    expect(classifyDescription("電車代", DEFAULT_CATEGORIES)).toBe("transport");
    expect(classifyDescription("タクシー", DEFAULT_CATEGORIES)).toBe("transport");
  });

  it("returns other for empty description", () => {
    expect(classifyDescription("", DEFAULT_CATEGORIES)).toBe("other");
    expect(classifyDescription("  ", DEFAULT_CATEGORIES)).toBe("other");
  });

  it("returns other for unmatched description", () => {
    expect(classifyDescription("プレゼント", DEFAULT_CATEGORIES)).toBe("other");
  });
});

describe("getCategoryById", () => {
  it("returns correct category", () => {
    const cat = getCategoryById("food", DEFAULT_CATEGORIES);
    expect(cat).toBeDefined();
    expect(cat!.name).toBe("食費");
  });

  it("returns undefined for unknown id", () => {
    const cat = getCategoryById("nonexistent", DEFAULT_CATEGORIES);
    expect(cat).toBeUndefined();
  });
});
