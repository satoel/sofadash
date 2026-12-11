import type { Page } from '@playwright/test';

/**
 * Texts of the interface that do not fit: cut short with dots, out of their card, or out of the
 * screen. Names that belong to the user can be as long as they like, and are left out.
 */
export function findOverflows(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const USER_NAMES =
      '.tile__name, .room__name, .entity__text b, .source__name, .reading__name, .weather__summary, .chip__text, .picker .choice b, .pill--short, .typing__text, .keyboard__key, .theme-sample__clock';
    const found: string[] = [];
    const app = document.getElementById('app')!.getBoundingClientRect();
    for (const element of Array.from(document.querySelectorAll<HTMLElement>('#app *'))) {
      const hasText = Array.from(element.childNodes).some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim(),
      );
      if (!hasText || element.closest(USER_NAMES)) continue;
      // What scrolls is meant to be out of sight for a while.
      const scroll = element.closest('.scroll, .apps, .launcher__apps, .launcher-grid__apps');
      const text = element.textContent!.trim().slice(0, 60);

      const range = document.createRange();
      range.selectNodeContents(element);
      const box = range.getBoundingClientRect();
      if (!box.width) continue;
      if (getComputedStyle(element).overflow === 'hidden') {
        if (element.scrollWidth > element.clientWidth + 1) found.push(`cut: ${text}`);
        continue;
      }
      const card = element.closest('.card, .chip');
      const limit = card ? card.getBoundingClientRect() : app;
      if (box.left < limit.left - 1 || box.right > limit.right + 1) found.push(`wide: ${text}`);
      if (card && (box.top < limit.top - 2 || box.bottom > limit.bottom + 2)) {
        found.push(`tall: ${text}`);
      }
      if (!scroll && box.bottom > app.bottom + 1) found.push(`below the screen: ${text}`);
    }
    // Cards on top of each other.
    const cards = Array.from(document.querySelectorAll<HTMLElement>('#app .card'))
      .filter((card) => !card.closest('.scroll, .apps, .launcher__apps, .launcher-grid__apps'))
      .map((card) => ({ card, box: card.getBoundingClientRect() }));
    cards.forEach((a, i) =>
      cards.slice(i + 1).forEach((b) => {
        const x = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
        const y = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
        // A focused card grows a little over its neighbors.
        if (x > 20 && y > 20) {
          found.push(
            `overlap: ${a.card.innerText.slice(0, 30)} / ${b.card.innerText.slice(0, 30)}`,
          );
        }
      }),
    );
    return found;
  });
}
