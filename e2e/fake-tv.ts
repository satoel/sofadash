import type { Page } from '@playwright/test';

declare global {
  interface Window {
    tv: { calls: string[]; muted: boolean; signal: boolean; setVisible(visible: boolean): void };
  }
}

/** Gives the page the part of the Tizen API that the app uses, and records what it does. */
export async function installFakeTv(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let hidden = false;
    const tv = (window.tv = {
      calls: [] as string[],
      muted: false as boolean,
      signal: true,
      setVisible(visible: boolean) {
        hidden = !visible;
        document.dispatchEvent(new Event('visibilitychange'));
      },
    });
    Object.defineProperty(document, 'hidden', { get: () => hidden });

    const record =
      (name: string) =>
      (...args: unknown[]) => {
        const data = args.filter((arg) => typeof arg !== 'function');
        tv.calls.push([name, ...data.map((arg) => JSON.stringify(arg))].join(' '));
        const ok = args.filter((arg) => typeof arg === 'function')[0] as (() => void) | undefined;
        if (ok) setTimeout(ok, 10);
      };
    const source = { type: 'HDMI', number: 2 };

    Object.assign(window, {
      tizen: {
        ApplicationControl: class {
          data: unknown;
          constructor(...args: unknown[]) {
            this.data = args[4];
          }
        },
        ApplicationControlData: class {
          constructor(
            readonly key: string,
            readonly value: string[],
          ) {}
        },
        application: {
          getAppsInfo: (ok: (apps: object[]) => void) =>
            ok([
              { id: 'MoonLightS.MoonlightWasm', name: 'Moonlight', show: true },
              { id: 'xvvl3S1bvH.TizenBrewStandalone', name: 'TizenBrew', show: true },
            ]),
          launchAppControl: record('launchAppControl'),
          launch: record('launch'),
          getCurrentApplication: () => ({
            exit: record('exit'),
            appInfo: { packageId: 'SofadashTV' },
          }),
        },
        systeminfo: {
          getPropertyValue: (_: string, ok: (info: object) => void) =>
            ok(
              tv.signal
                ? { connected: [source], disconnected: [] }
                : { connected: [], disconnected: [source] },
            ),
        },
        tvwindow: {
          setSource: record('setSource'),
          show: record('show'),
          hide: record('hide'),
        },
        tvinputdevice: { registerKey() {} },
        tvaudiocontrol: {
          isMute: () => tv.muted,
          setMute: (muted: boolean) => {
            tv.muted = muted;
          },
          playSound: record('playSound'),
        },
      },
    });
  });
}
