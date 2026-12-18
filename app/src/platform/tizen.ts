import { createLinker, createLookout, createSunshine } from './linker';
import { documentVisibility, FULL_SCREEN, setPageTransparent, sortSources } from './shared';
import { listTizenBrewModules } from './tizenbrew';
import type { TizenApi, TizenVideoSource } from './tizen-api';
import type { PlatformAdapter, Rect, VideoSource } from './types';

/** As in tizen/config.xml, after the id of the package. */
const LINK_SERVICE = '.LinkService';
const TV_VIEWER = 'org.tizen.tv-viewer';

/** Turns a Tizen success/error callback pair into a promise. Sync throws reject too. */
function call<T>(run: (ok: (value: T) => void, fail: (error: unknown) => void) => void) {
  return new Promise<T>(run);
}

function need<T>(api: T | undefined, name: string): T {
  if (!api) throw new Error(`tizen.${name} is not available`);
  return api;
}

export function createTizenPlatform(tizen: TizenApi): PlatformAdapter {
  /** The Node of service/index.js. */
  const launchService = () =>
    call<void>((ok, fail) => {
      const application = need(tizen.application, 'application');
      const current = need(application.getCurrentApplication, 'getCurrentApplication').call(
        application,
      );
      const Control = need(tizen.ApplicationControl, 'ApplicationControl');
      const control = new Control('http://tizen.org/appcontrol/operation/service');
      const { packageId } = need(current.appInfo, 'appInfo');
      application.launchAppControl(control, packageId + LINK_SERVICE, ok, fail);
    });
  const rawSources = new Map<string, TizenVideoSource>();
  /** Bumped by every video call, so a slow one notices it has been replaced. */
  let videoCall = 0;

  function setSource(source: VideoSource): Promise<void> {
    return call((ok, fail) => {
      const raw = rawSources.get(source.id);
      if (!raw) throw new Error(`Unknown video source ${source.id}`);
      need(tizen.tvwindow, 'tvwindow').setSource(raw, ok, fail, 'MAIN');
    });
  }

  async function show(source: VideoSource, rect: Rect, behind: boolean): Promise<boolean> {
    const current = ++videoCall;
    await setSource(source);
    if (current !== videoCall) return false;

    const px = [rect.left, rect.top, rect.width, rect.height].map((n) => `${Math.round(n)}px`);
    setPageTransparent(behind);
    try {
      await call<void>((ok, fail) => {
        const tvwindow = need(tizen.tvwindow, 'tvwindow');
        if (behind) tvwindow.show(ok, fail, px, 'MAIN', 'BEHIND');
        else tvwindow.show(ok, fail, px, 'MAIN');
      });
    } catch (error) {
      if (current === videoCall) setPageTransparent(false);
      throw error;
    }
    return current === videoCall;
  }

  return {
    kind: 'tizen',

    apps: {
      async list() {
        const list = await call<
          Array<{ id: string; name?: string; show?: boolean; iconPath?: string }>
        >((ok, fail) => need(tizen.application, 'application').getAppsInfo(ok, fail));
        return list.map((app) => ({
          id: app.id,
          name: app.name || '',
          show: app.show === true,
          iconPath: app.iconPath || null,
        }));
      },
      launch: (appId) =>
        call((ok, fail) => need(tizen.application, 'application').launch(appId, ok, fail)),
      listModules: listTizenBrewModules,
      launchModule: ({ type, name }, tizenBrewId) =>
        call((ok, fail) => {
          const Data = need(tizen.ApplicationControlData, 'ApplicationControlData');
          const Control = need(tizen.ApplicationControl, 'ApplicationControl');
          const module = JSON.stringify({ moduleName: name, moduleType: type, args: '' });
          const control = new Control(
            'http://tizen.org/appcontrol/operation/view',
            null,
            null,
            null,
            [new Data('module', [module])],
          );
          need(tizen.application, 'application').launchAppControl(control, tizenBrewId, ok, fail);
        }),
      launchWith: (appId, operation, data) =>
        call((ok, fail) => {
          const Data = need(tizen.ApplicationControlData, 'ApplicationControlData');
          const Control = need(tizen.ApplicationControl, 'ApplicationControl');
          const fields = Object.keys(data).map((key) => new Data(key, [data[key] as string]));
          const control = new Control(operation, null, null, null, fields);
          need(tizen.application, 'application').launchAppControl(control, appId, ok, fail);
        }),
    },

    video: {
      async listSources() {
        const info = await call<{
          connected?: TizenVideoSource[];
          disconnected?: TizenVideoSource[];
        }>((ok, fail) =>
          need(tizen.systeminfo, 'systeminfo').getPropertyValue('VIDEOSOURCE', ok, fail),
        );
        const sources: VideoSource[] = [];
        const add = (list: TizenVideoSource[] | undefined, connected: boolean) => {
          for (const raw of list || []) {
            if (raw.type !== 'HDMI') continue;
            const id = raw.type + raw.number;
            rawSources.set(id, raw);
            sources.push({
              id,
              type: raw.type,
              number: raw.number,
              editName: raw.editName || '',
              hasSignal: connected || raw.signal === true,
              reported: `${connected ? 'connected' : 'disconnected'}, signal ${raw.signal}`,
            });
          }
        };
        add(info.connected, true);
        add(info.disconnected, false);
        return sortSources(sources);
      },
      showPreview: (source, rect) => show(source, rect, false),
      showBehind: (source) => show(source, FULL_SCREEN, true),
      async openDirect(source) {
        videoCall++;
        await setSource(source);
        const application = need(tizen.application, 'application');
        try {
          await call<void>((ok, fail) => application.launch(TV_VIEWER, ok, fail));
        } catch {
          await call<void>((ok, fail) => {
            const Control = need(tizen.ApplicationControl, 'ApplicationControl');
            const control = new Control('http://tizen.org/appcontrol/operation/main');
            application.launchAppControl(control, TV_VIEWER, ok, fail);
          });
        }
      },
      hide() {
        videoCall++;
        setPageTransparent(false);
        return call((ok, fail) => need(tizen.tvwindow, 'tvwindow').hide(ok, fail, 'MAIN'));
      },
    },

    audio: {
      isMuted: () => need(tizen.tvaudiocontrol, 'tvaudiocontrol').isMute(),
      setMuted: (muted) => need(tizen.tvaudiocontrol, 'tvaudiocontrol').setMute(muted),
      beep: () => need(tizen.tvaudiocontrol, 'tvaudiocontrol').playSound('WARNING'),
    },

    keys: {
      codes: { 10009: 'back', 403: 'red', 404: 'green', 405: 'yellow', 406: 'blue' },
      register() {
        for (const key of ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue']) {
          try {
            need(tizen.tvinputdevice, 'tvinputdevice').registerKey(key);
          } catch (error) {
            // A remote without this key must not stop the app from starting.
            console.warn(`Could not register ${key}`, error);
          }
        }
      },
    },

    linker: createLinker(launchService),
    sunshine: createSunshine(launchService),
    lookout: createLookout(launchService),

    lifecycle: {
      ...documentVisibility,
      exit() {
        const application = tizen.application;
        if (application && application.getCurrentApplication) {
          application.getCurrentApplication().exit();
        } else {
          window.close();
        }
      },
    },
  };
}
