import type { ComponentChildren } from 'preact';
import type { WeatherKind } from '../widgets/weather-kind';

/**
 * Each moving part is an <svg> of its own, stacked on the others: that way the TV's GPU moves it
 * and nothing has to be painted again.
 */
function Layer({ name, children }: { name: string; children: ComponentChildren }) {
  return (
    <svg class={`sky__layer sky__${name}`} viewBox="0 0 64 64">
      {children}
    </svg>
  );
}

const RAYS =
  'M32 7v6M32 51v6M7 32h6M51 32h6M14.3 14.3l4.3 4.3M45.4 45.4l4.3 4.3M14.3 49.7l4.3-4.3M45.4 18.6l4.3-4.3';
const CLOUD = 'M20 44a10 10 0 0 1-.6-20 14 14 0 0 1 27-1.8A11 11 0 0 1 47 44z';
const MOON = 'M50 37.5A20 20 0 1 1 26.5 14a16 16 0 0 0 23.5 23.5z';

function Sun() {
  return (
    <>
      <Layer name="rays">
        <path d={RAYS} />
      </Layer>
      <Layer name="sun">
        <circle cx="32" cy="32" r="12" />
      </Layer>
    </>
  );
}

function Moon() {
  return (
    <Layer name="moon">
      <path d={MOON} />
    </Layer>
  );
}

function Cloud() {
  return (
    <Layer name="cloud">
      <path d={CLOUD} />
    </Layer>
  );
}

/** What falls from the cloud, in two groups that take turns. */
const FALLING: Partial<Record<WeatherKind, [string, ComponentChildren, ComponentChildren]>> = {
  drizzle: ['drizzle', <path d="M23 49v3M43 49v3" />, <path d="M33 49v3" />],
  rain: ['rain', <path d="M24 48l-3 7M44 48l-3 7" />, <path d="M34 48l-3 7" />],
  snow: [
    'snow',
    <path d="M22 50v6M19.4 51.5l5.2 3M19.4 54.5l5.2-3M42 50v6M39.4 51.5l5.2 3M39.4 54.5l5.2-3" />,
    <path d="M32 50v6M29.4 51.5l5.2 3M29.4 54.5l5.2-3" />,
  ],
  sleet: [
    'rain',
    <path d="M24 48l-3 7M44 48l-3 7" />,
    <path d="M32 50v6M29.4 51.5l5.2 3M29.4 54.5l5.2-3" />,
  ],
  hail: [
    'hail',
    <>
      <circle cx="22" cy="51" r="2.5" />
      <circle cx="42" cy="51" r="2.5" />
    </>,
    <circle cx="32" cy="51" r="2.5" />,
  ],
  storm: ['rain', <path d="M22 48l-3 7" />, <path d="M46 48l-3 7" />],
};

export function WeatherIcon({ kind, isDay }: { kind: WeatherKind; isDay: boolean }) {
  const light = isDay ? <Sun /> : <Moon />;
  const falling = FALLING[kind];
  return (
    <div class={`sky sky--${kind}`} aria-hidden="true">
      {kind === 'clear' && light}
      {kind === 'partly' && <div class="sky__behind">{light}</div>}
      {kind !== 'clear' && <Cloud />}
      {kind === 'fog' && (
        <>
          <Layer name="fog-1">
            <path d="M16 51h32" />
          </Layer>
          <Layer name="fog-2">
            <path d="M20 58h26" />
          </Layer>
        </>
      )}
      {falling && (
        <>
          <Layer name={falling[0]}>{falling[1]}</Layer>
          <Layer name={`${falling[0]} sky__later`}>{falling[2]}</Layer>
        </>
      )}
      {kind === 'storm' && (
        <Layer name="bolt">
          <path d="M35 43l-6 9h7l-4 8" />
        </Layer>
      )}
    </div>
  );
}
