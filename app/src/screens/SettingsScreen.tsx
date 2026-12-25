import { tName, trail } from '../i18n';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { ScrollArea } from '../components/ScrollArea';
import { FocusGroup } from '../navigation/FocusGroup';
import { Screen } from '../navigation/Screen';
import type { SettingsSection } from '../routes';
import { TIZENBREW_ID } from '../services/modules';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { AppearanceSection } from './settings/AppearanceSection';
import { ClockSection } from './settings/ClockSection';
import { HdmiSection } from './settings/HdmiSection';
import { HouseSection } from './settings/HouseSection';
import { JellyfinSection } from './settings/JellyfinSection';
import { KeysSection } from './settings/KeysSection';
import { ModulesSection } from './settings/ModulesSection';
import { MoonlightSection } from './settings/MoonlightSection';
import { NotificationsSection } from './settings/NotificationsSection';
import { ScreensaverSection } from './settings/ScreensaverSection';
import { ScreensSection } from './settings/ScreensSection';
import { SystemSection } from './settings/SystemSection';

const SECTIONS = {
  appearance: { title: 'Apariencia y temas', component: AppearanceSection },
  screens: { title: 'Pantallas', component: ScreensSection },
  hdmi: { title: 'Entradas HDMI', component: HdmiSection },
  house: { title: 'Home Assistant', component: HouseSection },
  jellyfin: { title: 'Jellyfin', component: JellyfinSection },
  moonlight: { title: 'Moonlight', component: MoonlightSection },
  notifications: { title: 'Notificaciones', component: NotificationsSection },
  modules: { title: 'Módulos de TizenBrew', component: ModulesSection },
  clock: { title: 'Reloj y clima', component: ClockSection },
  screensaver: { title: 'Protector de pantalla', component: ScreensaverSection },
  keys: { title: 'Teclas de colores', component: KeysSection },
  system: { title: 'Idioma y sistema', component: SystemSection },
};

const IDS: SettingsSection[] = [
  'appearance',
  'screens',
  'hdmi',
  'house',
  'jellyfin',
  'moonlight',
  'notifications',
  'modules',
  'clock',
  'screensaver',
  'keys',
  'system',
];

export function SettingsScreen({ section }: { section: SettingsSection }) {
  const { apps, goTo } = useApp();
  const hasTizenBrew = useStore(apps.store).some(({ id }) => id === TIZENBREW_ID);
  const shown = IDS.filter((id) => id !== 'modules' || hasTizenBrew);
  const { title, component: Section } = SECTIONS[section];
  return (
    <Screen name="settings" fallback={`section:${section}`}>
      <ScreenHeader path={trail('Inicio', 'Ajustes')} title={tName(title)} />
      <div class="settings">
        <FocusGroup focusKey="settings:menu" className="settings__menu">
          {shown.map((id) => (
            <Card
              key={id}
              id={`section:${id}`}
              className={`settings__section${id === section ? ' is-current' : ''}`}
              onFocus={() => goTo({ name: 'settings', section: id })}
            >
              {tName(SECTIONS[id].title)}
            </Card>
          ))}
        </FocusGroup>
        <FocusGroup focusKey="settings:content" className="settings__content" key={section}>
          {/* Every section scrolls: some are taller than the room above the tabs. */}
          <ScrollArea>
            <Section />
          </ScrollArea>
        </FocusGroup>
      </div>
    </Screen>
  );
}
