import { useApp } from '../../app-context';
import { Card } from '../../components/Card';
import { Icon } from '../../components/Icon';
import { useStore } from '../../services/store';
import { findTheme, type Theme, themes } from '../../themes';
import { settingValue } from '../../themes/apply';
import { ThemePreview } from './ThemePreview';

export function AppearanceSection() {
  const { settings } = useApp();
  const choices = useStore(settings).theme;
  const current = findTheme(choices.id);
  return (
    <>
      <h2 class="label">Temas instalados</h2>
      <div class="themes">
        {themes.map((theme) => (
          <ThemeCard
            key={theme.manifest.id}
            theme={theme}
            on={theme === current}
            onPress={() => settings.update('theme', { id: theme.manifest.id })}
          />
        ))}
      </div>
      <ThemeSettings key={current.manifest.id} theme={current} />
    </>
  );
}

function ThemeCard({ theme, on, onPress }: { theme: Theme; on: boolean; onPress: () => void }) {
  const { id, name, description } = theme.manifest;
  return (
    <Card id={`theme:${id}`} className={`theme-card${on ? ' is-on' : ''}`} onPress={onPress}>
      <ThemePreview theme={theme} />
      <div class="theme-card__text">
        <div>
          <b class="theme-card__name">{name}</b>
          <span class="theme-card__about">{description}</span>
        </div>
        {on && <Icon name="check" size={36} />}
      </div>
    </Card>
  );
}

function ThemeSettings({ theme }: { theme: Theme }) {
  const { settings } = useApp();
  const choices = useStore(settings).theme;
  const { id: themeId, name, settings: options = [] } = theme.manifest;

  function pick(settingId: string, value: string): void {
    const picked = { ...choices.options[themeId], [settingId]: value };
    settings.update('theme', { options: { ...choices.options, [themeId]: picked } });
  }

  if (!options.length) return null;
  return (
    <>
      <h2 class="label settings__label">Ajustes del tema {name}</h2>
      {options.map((setting) => (
        <div class="swatches" key={setting.id}>
          <span>{setting.label}</span>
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
