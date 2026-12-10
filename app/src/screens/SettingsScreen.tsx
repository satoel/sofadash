import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { FocusGroup } from '../navigation/FocusGroup';
import { Screen } from '../navigation/Screen';
import type { SettingsSection } from '../routes';
import { ScreenHeader } from './ScreenHeader';
import { AppearanceSection } from './settings/AppearanceSection';
import { ClockSection } from './settings/ClockSection';
import { HdmiSection } from './settings/HdmiSection';
import { SystemSection } from './settings/SystemSection';

const SECTIONS = {
  appearance: { title: 'Apariencia y temas', component: AppearanceSection },
  hdmi: { title: 'Entradas HDMI', component: HdmiSection },
  clock: { title: 'Reloj y clima', component: ClockSection },
  system: { title: 'Sistema', component: SystemSection },
};

const IDS: SettingsSection[] = ['appearance', 'hdmi', 'clock', 'system'];

export function SettingsScreen({ section }: { section: SettingsSection }) {
  const { goTo } = useApp();
  const { title, component: Section } = SECTIONS[section];
  return (
    <Screen name="settings">
      <ScreenHeader path="Inicio / Ajustes" title={title} />
      <div class="settings">
        <FocusGroup focusKey="settings:menu" className="settings__menu">
          {IDS.map((id) => (
            <Card
              key={id}
              id={`section:${id}`}
              className={`settings__section${id === section ? ' is-current' : ''}`}
              onFocus={() => goTo({ name: 'settings', section: id })}
            >
              {SECTIONS[id].title}
            </Card>
          ))}
        </FocusGroup>
        <div class="settings__content" key={section}>
          <Section />
        </div>
      </div>
    </Screen>
  );
}
