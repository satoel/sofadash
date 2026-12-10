import { readJson, writeJson } from '../services/storage';
import { createStore } from '../services/store';

/** Whether the debug panel is on screen. */
export const debugPanel = createStore(
  /[?&]debug\b/.test(location.search) || readJson('debug', false),
);

debugPanel.subscribe(() => writeJson('debug', debugPanel.get()));
