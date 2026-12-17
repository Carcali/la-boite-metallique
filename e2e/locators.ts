import type { Page } from "@playwright/test";

/**
 * Text shown on the current page. Next.js keeps recently visited pages in the
 * document, hidden (cacheComponents): the list visited before may hold the
 * same text ("60 %", a name…). getByRole() already skips hidden elements;
 * getByText() and getByLabel() do not, hence this helper. For fields, prefer
 * getByRole("textbox", { name }).
 */
export function visibleText(page: Page, text: string) {
  return page.getByText(text).filter({ visible: true });
}
