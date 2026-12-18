import { t, tName } from '../../i18n';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { useApp } from '../../app-context';
import { Card } from '../../components/Card';
import { Icon } from '../../components/Icon';
import { allLayouts, findLayout } from '../../layouts';
import type { ThemeChoices } from '../../services/settings';
import { useStore } from '../../services/store';
import { allThemes, defaultTheme, findTheme, type Theme } from '../../themes';
import { settingValue, themeVariables } from '../../themes/apply';
import type { InstalledTheme } from '../../themes/install';
import { findInstalled, installedThemes, removeTheme } from '../../themes/installed';
import { describeSource } from '../../themes/source';
import { Action } from './controls';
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
      <ThemePicker canInstall />
      <h2 class="label settings__label">{t('Layout del Inicio')}</h2>
      <LayoutPicker />
    </>
  );
}

/** The themes, and the settings of the chosen one. In Settings, also those of the community. */
export function ThemePicker({ canInstall = false }: { canInstall?: boolean }) {
  const { settings, goTo } = useApp();
  const { theme: choices } = useStore(settings);
  // Installing or removing one changes the list.
  useStore(installedThemes());
  const current = findTheme(choices.id);
  const installed = findInstalled(current.manifest.id);
  return (
    <>
      <div class="themes">
        {allThemes().map((theme) => (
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
        {canInstall && (
          <Card
            id="theme:install"
            className="theme-card theme-card--install"
            onPress={() => goTo({ name: 'theme-install' })}
          >
            <div class="theme-install__plus">+</div>
            <div class="theme-card__text">
              <b>{t('Instalar tema')}</b>
            </div>
          </Card>
        )}
      </div>
      <div class="theme-settings" key={current.manifest.id}>
        <ThemeSettings theme={current} />
        {current.manifest.background && <BackgroundSetting />}
      </div>
      {canInstall && installed && (
        <InstalledThemeInfo key={current.manifest.id} entry={installed} />
      )}
    </>
  );
}

/** Who made a community theme, where it came from, and what can be done with it. */
function InstalledThemeInfo({ entry }: { entry: InstalledTheme }) {
  const { settings, goTo } = useApp();
  const [isSure, setIsSure] = useState(false);
  const { manifest } = entry.theme;
  const fromGitHub = entry.source.kind === 'github';

  function remove(): void {
    if (!isSure) return setIsSure(true);
    const { options } = settings.get().theme;
    const kept = { ...options };
    delete kept[manifest.id];
    settings.update('theme', { id: defaultTheme.manifest.id, options: kept });
    removeTheme(manifest.id);
  }

  return (
    <>
      <h2 class="label settings__label">{t('Tema de la comunidad')}</h2>
      <p class="settings__note">
        {t('{name} {version}, de {author}. Instalado desde {source}.', {
          name: manifest.name,
          version: manifest.version,
          author: manifest.author,
          source: describeSource(entry.source),
        })}
      </p>
      <div class="inputs">
        {fromGitHub && (
          <Action
            id="theme-update"
            title={t('Buscar una versión nueva')}
            text={t('Pregunta en GitHub, solo cuando lo pedís')}
            onPress={() => goTo({ name: 'theme-install', update: manifest.id })}
          />
        )}
        <Action
          id="theme-remove"
          title={t('Quitar el tema')}
          text={isSure ? t('Apretá OK otra vez para quitarlo de esta tele') : undefined}
          onPress={remove}
        />
      </div>
    </>
  );
}

export function LayoutPicker() {
  const { settings } = useApp();
  const current = findLayout(useStore(settings).layout.id);
  return (
    <div class="layouts">
      {allLayouts().map((layout) => (
        <PickCard
          key={layout.id}
          id={`layout:${layout.id}`}
          className="layout-card"
          name={layout.name}
          on={layout.id === current.id}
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
