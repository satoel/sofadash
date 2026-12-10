import type { SettingsSection } from '../app-context';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { FocusGroup } from '../navigation/FocusGroup';
import { Screen } from '../navigation/Screen';
import { ScreenHeader } from './ScreenHeader';
import { ClockSection } from './settings/ClockSection';
import { HdmiSection } from './settings/HdmiSection';

const SECTIONS = {
  hdmi: { title: 'Entradas HDMI', component: HdmiSection },
  clock: { title: 'Reloj y clima', component: ClockSection },
};

const IDS: SettingsSection[] = ['hdmi', 'clock'];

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
