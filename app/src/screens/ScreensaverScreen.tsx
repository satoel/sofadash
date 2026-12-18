import { useEffect } from 'preact/hooks';
import { useApp } from '../app-context';
import { WeatherIcon } from '../components/WeatherIcon';
import { t } from '../i18n';
import { ambientFrom } from '../services/home-assistant/ambient';
import { useStore } from '../services/store';
import { clockText } from '../widgets/clock-text';
import { tileText } from '../widgets/entity-text';
import { useNow } from '../widgets/useNow';
import { weatherKind } from '../widgets/weather-kind';
import { conditionText, degrees } from '../widgets/weather-text';

const MAX_NOTICES = 3;
/** Lines about the lights, and about the doors: a glance, not a list. */
const MAX_LINES = 3;

/** Everything moves a little every minute, so that nothing stays marked on the screen. */
const PLACES = [
  [0, 0],
  [24, 16],
  [0, 32],
  [-24, 16],
] as const;

/** The time, the temperature, the house at a glance and the notifications. */
export function ScreensaverScreen() {
  const { hdmi, settings } = useApp();
  const { screensaver, clock } = useStore(settings);
  const { sources, fresh } = useStore(hdmi.store);
  const now = useNow();

  // Without a picture there would be nothing but black.
  const source = sources.filter(
    ({ id, hasSignal }) => hasSignal && id === screensaver.background,
  )[0];
  const sourceId = fresh && source ? source.id : null;
  useEffect(() => {
    if (!sourceId) return;
    hdmi.openBackground(sourceId).catch((error) => {
      console.error('Could not show the input behind the screensaver', error);
    });
    return () => hdmi.closeOverlay();
  }, [sourceId]);

  const [x, y] = PLACES[now.getMinutes() % PLACES.length]!;
  const text = clockText(now, clock.format);
  return (
    <div class={`saver${sourceId ? ' saver--video' : ''}`}>
      <div class="saver__moving" style={{ transform: `translate(${x}px, ${y}px)` }}>
        <div class="saver__main">
          <h1 class="saver__time">
            {text.time}
            {text.period && <span class="saver__period">{text.period}</span>}
          </h1>
          <p class="saver__date">{text.date}</p>
          <Temperatures />
        </div>
        <div class="saver__house">
          <House />
          <p class="saver__hint">{t('Cualquier tecla para volver')}</p>
        </div>
        {screensaver.showNotices && <Notices />}
      </div>
    </div>
  );
}

/** Outside, and inside if there is a thermometer next to the weather. */
function Temperatures() {
  const { home, settings, weather } = useApp();
  const reading = useStore(weather.store);
  const { unit, city } = useStore(settings).weather;
  const { house } = useStore(home.store);
  const kind = reading && weatherKind(reading.code);
  const inside = (house ? house.tiles : []).filter(
    ({ place, entities }) =>
      place === 'chip' && entities.some(({ deviceClass }) => deviceClass === 'temperature'),
  );
  return (
    <div class="saver__weather">
      {reading && city && (
        <div class="saver__outside">
          {kind && <WeatherIcon kind={kind} isDay={reading.isDay !== false} />}
          <span class="saver__degrees">
            {degrees(reading.celsius, unit)}
            {unit === 'fahrenheit' ? 'F' : 'C'}
          </span>
          <span class="saver__condition">{conditionText(reading.code)}</span>
        </div>
      )}
      {inside.map((tile) => (
        <p class="saver__inside" key={tile.id}>
          {tile.title} <b>{tileText(tile)}</b>
        </p>
      ))}
    </div>
  );
}

/** Which lights are on, and what was left open. */
function House() {
  const { home, settings } = useApp();
  const { rooms, status } = useStore(home.store);
  const { showAmbient } = useStore(settings).homeAssistant;
  const isConnected = status === 'connected';
  useEffect(() => {
    if (!showAmbient || !isConnected) return;
    home.openRooms().catch((error) => console.error('Could not read the rooms', error));
  }, [showAmbient, isConnected]);

  if (!showAmbient || !isConnected || !rooms) return null;
  const { lights, open, hasLights, hasDoors } = ambientFrom(rooms);
  const lines: Array<{ key: string; text: string; isOn: boolean }> = lights
    .slice(0, MAX_LINES)
    .map(({ room, count }) => {
      const text = count === 1 ? t('1 luz encendida') : t('{n} luces encendidas', { n: count });
      return {
        key: `room:${room}`,
        text: room ? t('{lights} en {room}', { lights: text, room }) : text,
        isOn: true,
      };
    });
  if (!lights.length && hasLights) {
    lines.push({ key: 'lights', text: t('Luces apagadas'), isOn: false });
  }
  for (const { id, name, domain } of open.slice(0, MAX_LINES)) {
    const text =
      domain === 'lock' ? t('{name} sin llave', { name }) : t('{name} sin cerrar', { name });
    lines.push({ key: id, text, isOn: true });
  }
  if (!open.length && hasDoors) {
    lines.push({ key: 'doors', text: t('Puertas cerradas'), isOn: false });
  }
  return (
    <ul class="saver__lines">
      {lines.map(({ key, text, isOn }) => (
        <li class={`saver__line${isOn ? ' saver__line--on' : ''}`} key={key}>
          {text}
        </li>
      ))}
    </ul>
  );
}

function Notices() {
  const { home } = useApp();
  const { notices } = useStore(home.store);
  return (
    <div class="saver__notices">
      {notices.slice(0, MAX_NOTICES).map(({ id, title, text }) => (
        <div class="saver__notice" key={id}>
          {title && <b>{title}</b>}
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}
