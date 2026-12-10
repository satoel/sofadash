import { expect, type Page } from '@playwright/test';

/** Drives the app the way a person with a remote would. */
export class Remote {
  constructor(readonly page: Page) {}

  async press(...keys: string[]) {
    for (const key of keys) {
      await this.page.keyboard.press(key);
      await this.page.waitForTimeout(60);
    }
  }

  /** A key kept down, repeating like the TV's remote does. */
  async hold(key: string, ms = 1000) {
    for (let elapsed = 0; elapsed < ms; elapsed += 50) {
      await this.page.keyboard.down(key);
      await this.page.waitForTimeout(50);
    }
    await this.page.keyboard.up(key);
  }

  /** Presses a key until the focus gets to a card. */
  async moveTo(text: string, key: string, max = 12) {
    for (let i = 0; i < max; i++) {
      if ((await this.focused().innerText()).indexOf(text) >= 0) return;
      await this.press(key);
    }
    await this.expectFocus(text);
  }

  /** Finds its way to a card that is on the screen. */
  async goTo(text: string) {
    let last = '';
    for (let i = 0; i < 80; i++) {
      const [step, at] = await this.page.evaluate(
        ([wanted, wasStuck]) => {
          const center = (element: Element) => {
            const { left, top, width, height } = element.getBoundingClientRect();
            return { x: left + width / 2, y: top + height / 2 };
          };
          const cards = Array.from(document.querySelectorAll<HTMLElement>('.card'));
          const focused = document.querySelector('.is-focused');
          const target = cards.filter((card) => card.innerText.indexOf(wanted!) >= 0)[0];
          if (!focused || !target) return ['wait', ''];
          if (focused === target) return ['here', ''];
          const [from, to] = [center(focused), center(target)];
          const [dx, dy] = [to.x - from.x, to.y - from.y];
          const across = dx > 0 ? 'ArrowRight' : 'ArrowLeft';
          const along = dy > 0 ? 'ArrowDown' : 'ArrowUp';
          const here = String(cards.indexOf(focused as HTMLElement));
          const isAlongFirst = Math.abs(dy) > 40;
          const isStuck = wasStuck === here;
          return [isAlongFirst !== isStuck ? along : across, here];
        },
        [text, last] as const,
      );
      if (step === 'here') return;
      if (step === 'wait') await this.page.waitForTimeout(100);
      else await this.press(step!);
      await this.page.waitForTimeout(60);
      last = at!;
    }
    await this.expectFocus(text);
  }

  focused() {
    return this.page.locator('.is-focused');
  }

  async expectFocus(text: string) {
    await expect(this.focused()).toHaveCount(1);
    await expect(this.focused()).toContainText(text);
  }

  async expectTitle(text: string) {
    await expect(this.page.locator('h1')).toHaveText(text);
  }
}

/** Like somebody who closes the app and opens it again: not in the very instant of a change. */
export async function reopen(page: Page): Promise<void> {
  await page.waitForTimeout(500);
  await page.reload();
}

/** Starts past the first steps, and in Spanish. */
export async function skipSetup(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (!localStorage.getItem('sofadash:settings')) {
      localStorage.setItem('sofadash:settings', '{}');
    }
  });
}
