type Localized = Record<string, string | undefined> | null | undefined;

/**
 * The apps show a translation before the plain text. When a form changes only the plain
 * text, the translation that held the old wording is changed with it; others are kept.
 * Returns undefined when there is nothing to change.
 */
export function carryPlainEdit(saved: Localized, before?: string | null, after?: string | null) {
  if (!saved || !before || !after || before === after) return undefined;
  const same = Object.keys(saved).filter((language) => saved[language]?.trim() === before.trim());
  if (same.length === 0) return undefined;
  return { ...saved, ...Object.fromEntries(same.map((language) => [language, after.trim()])) };
}
