import type { Category } from "./types";

/**
 * Auto-classify a description into a category using regex patterns.
 * Returns the category ID, or "other" if no match.
 */
export function classifyDescription(
  description: string,
  categories: Category[]
): string {
  if (!description.trim()) return "other";

  const lower = description.toLowerCase();

  for (const category of categories) {
    if (category.id === "other") continue;
    for (const pattern of category.patterns) {
      try {
        const regex = new RegExp(pattern, "i");
        if (regex.test(lower)) {
          return category.id;
        }
      } catch {
        // If regex is invalid, try simple includes
        if (lower.includes(pattern.toLowerCase())) {
          return category.id;
        }
      }
    }
  }

  return "other";
}

/**
 * Get category by ID
 */
export function getCategoryById(
  categoryId: string,
  categories: Category[]
): Category | undefined {
  return categories.find((c) => c.id === categoryId);
}
