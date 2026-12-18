import type { ComponentType } from 'preact';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { CityPicker } from '../components/CityPicker';
import { Logo } from '../components/Logo';
import { t, type Text } from '../i18n';
import { FocusGroup } from '../navigation/FocusGroup';
import { Screen } from '../navigation/Screen';
import { HOME, parentOf, SETUP_STEPS, type SetupStep } from '../routes';
import { ScreenHeader } from './ScreenHeader';
import { LayoutPicker, ThemePicker } from './settings/AppearanceSection';
import { ClockChoices, UnitChoices } from './settings/ClockSection';
import { OpenModeChoices, SoundChoices } from './settings/HdmiSection';
import { HouseSection } from './settings/HouseSection';
import { LanguageChoices } from './settings/LanguageChoices';

const STEPS: Record<SetupStep, { title: Text; note?: Text; content: ComponentType }> = {
  language: {
    title: 'Elegí el idioma',
    note: 'Todo esto se puede cambiar después en Ajustes.',
    content: LanguageChoices,
  },
  city: {
    title: '¿Dónde estás?',
    note: 'Para mostrar el clima en el Inicio. Es opcional.',
    content: CityStep,
  },
  clock: { title: '¿Cómo ves la hora y la temperatura?', content: ClockStep },
  theme: { title: 'Elegí un tema', content: () => <ThemePicker /> },
  layout: { title: '¿Cómo querés ver el Inicio?', content: LayoutPicker },
  inputs: { title: 'Tus entradas HDMI', content: InputsStep },
  house: { title: '¿Usás Home Assistant?', content: () => <HouseSection from="setup" /> },
};

const nextOf = (step: SetupStep) => SETUP_STEPS[SETUP_STEPS.indexOf(step) + 1];

/** The first steps. Nothing here that is not also in Settings. */
export function SetupScreen({ step }: { step: SetupStep }) {
  const { settings, goTo } = useApp();
  const { title, note, content: Content } = STEPS[step];
  const previous = parentOf({ name: 'setup', step });
  const next = nextOf(step);

  function finish(): void {
    settings.update('setup', { done: true });
    goTo(HOME);
  }

  return (
    <Screen name={`setup-${step}`} startsOver>
      <ScreenHeader
        path={t('Paso {n} de {total}', {
          n: SETUP_STEPS.indexOf(step) + 1,
          total: SETUP_STEPS.length,
        })}
        title={t(title)}
      />
      <div class="setup">
        {step === 'language' && <Logo height={56} />}
        {note && <p class="setup__note">{t(note)}</p>}
        <Content />
      </div>
      {/* A group as wide as the screen: Down gets to it from anywhere, and to Next first. */}
      <FocusGroup focusKey={`setup-${step}:buttons`} className="setup__buttons row row--pills">
        <Card
          id="next"
          className="pill"
          onPress={next ? () => goTo({ name: 'setup', step: next }) : finish}
        >
          {t(next ? 'Siguiente' : 'Empezar')}
        </Card>
        {previous && (
          <Card id="previous" className="pill" onPress={() => goTo(previous)}>
            {t('Atrás')}
          </Card>
        )}
        <span class="setup__gap" />
        <Card id="skip" className="pill" onPress={finish}>
          {t('Omitir todo')}
        </Card>
      </FocusGroup>
    </Screen>
  );
}

function CityStep() {
  const { settings, goTo } = useApp();
  return (
    <CityPicker
      onPick={(city) => {
        settings.update('weather', { city, enabled: true });
        goTo({ name: 'setup', step: 'clock' });
      }}
    />
  );
}

function ClockStep() {
  return (
    <>
      <h2 class="label">{t('Reloj')}</h2>
      <ClockChoices />
      <h2 class="label settings__label">{t('Clima')}</h2>
      <UnitChoices />
    </>
  );
}

function InputsStep() {
  return (
    <>
      <h2 class="label">{t('Al abrir una entrada')}</h2>
      <OpenModeChoices />
      <h2 class="label settings__label">{t('Sonido de la vista previa')}</h2>
      <SoundChoices />
    </>
  );
}
