import { t, tName } from '../../i18n';
import type { ComponentChildren } from 'preact';
import { useApp } from '../../app-context';
import { Card } from '../../components/Card';
import { Icon } from '../../components/Icon';
import { findLayout, layouts } from '../../layouts';
import type { ThemeChoices } from '../../services/settings';
import { useStore } from '../../services/store';
import { findTheme, type Theme, themes } from '../../themes';
import { settingValue, themeVariables } from '../../themes/apply';
import { LayoutPreview } from './LayoutPreview';

const BACKGROUNDS = [
  { mode: 'animated', title: 'Animado' },
  { mode: 'still', title: 'Quieto' },
  { mode: 'plain', title: 'Liso' },
] as const;

export function AppearanceSection() {
  return (
    <>
      <h2 class="label">{t('Tema')}</h2>
      <ThemePicker />
      <h2 class="label settings__label">{t('Layout del Inicio')}</h2>
      <LayoutPicker />
    </>
  );
}

/** The themes, and the settings of the chosen one. */
export function ThemePicker() {
  const { settings } = useApp();
  const { theme: choices } = useStore(settings);
  const current = findTheme(choices.id);
  return (
    <>
      <div class="themes">
        {themes.map((theme) => (
          <PickCard
            key={theme.manifest.id}
            id={`theme:${theme.manifest.id}`}
            className="theme-card"
            name={theme.manifest.name}
            on={theme === current}
            onPress={() => settings.update('theme', { id: theme.manifest.id })}
          >
            <ThemeSample theme={theme} choices={choices} />
          </PickCard>
        ))}
      </div>
      <div class="theme-settings" key={current.manifest.id}>
        <ThemeSettings theme={current} />
        {current.manifest.background && <BackgroundSetting />}
      </div>
    </>
  );
}

export function LayoutPicker() {
  const { settings } = useApp();
  const current = findLayout(useStore(settings).layout.id);
  return (
    <div class="layouts">
      {layouts.map((layout) => (
        <PickCard
          key={layout.id}
          id={`layout:${layout.id}`}
          className="layout-card"
          name={layout.name}
          on={layout === current}
          onPress={() => settings.update('layout', { id: layout.id })}
        >
          <LayoutPreview layout={layout} />
        </PickCard>
      ))}
    </div>
  );
}

interface PickCardProps {
  id: string;
  className: string;
  name: string;
  on: boolean;
  onPress: () => void;
  children: ComponentChildren;
}

function PickCard({ id, className, name, on, onPress, children }: PickCardProps) {
  return (
    <Card id={id} className={className} onPress={onPress}>
      {children}
      <div class="theme-card__text">
        <b>{tName(name)}</b>
        {on && <Icon name="check" size={36} />}
      </div>
    </Card>
  );
}

/** A theme's look, whatever the layout: background, type, a card, the focus and the accent. */
function ThemeSample({ theme, choices }: { theme: Theme; choices: ThemeChoices }) {
  return (
    <div class="theme-sample" style={themeVariables(theme, choices)}>
      <span class="theme-sample__clock">22:41</span>
      <div class="theme-sample__tiles">
        <div />
        <div class="theme-sample__focus" />
        <div class="theme-sample__accent" />
      </div>
    </div>
  );
}

function ThemeSettings({ theme }: { theme: Theme }) {
  const { settings } = useApp();
  const choices = useStore(settings).theme;
  const { id: themeId, settings: options = [] } = theme.manifest;

  function pick(settingId: string, value: string): void {
    const picked = { ...choices.options[themeId], [settingId]: value };
    settings.update('theme', { options: { ...choices.options, [themeId]: picked } });
  }

  if (!options.length) return null;
  return (
    <>
      {options.map((setting) => (
        <div class="swatches" key={setting.id}>
          <span>{tName(setting.label)}</span>
          {setting.options.map((color) => (
            <Card
              key={color}
              id={`${setting.id}:${color}`}
              className="swatch"
              onPress={() => pick(setting.id, color)}
            >
              <div class="swatch__color" style={{ background: color }}>
                {settingValue(theme, setting, choices) === color && <Icon name="check" size={36} />}
              </div>
            </Card>
          ))}
        </div>
      ))}
    </>
  );
}

function BackgroundSetting() {
  const { settings } = useApp();
  const { mode: current } = useStore(settings).background;
  return (
    <div class="swatches">
      <span>{t('Fondo')}</span>
      {BACKGROUNDS.map(({ mode, title }) => (
        <Card
          key={mode}
          id={`background:${mode}`}
          className={`pill background-mode${mode === current ? ' is-on' : ''}`}
          onPress={() => settings.update('background', { mode })}
        >
          {t(title)}
        </Card>
      ))}
    </div>
  );
}
