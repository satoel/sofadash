import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Screen } from '../navigation/Screen';
import type { City } from '../services/weather-api';
import { ScreenHeader } from './ScreenHeader';

const KEYS = 'abcdefghijklmnñopqrstuvwxyz'.split('');
const MIN_LENGTH = 2;
const MAX_LENGTH = 30;
const TYPING_PAUSE_MS = 500;

type Search = { status: 'idle' | 'loading' | 'failed' } | { status: 'done'; cities: City[] };

function message(search: Search, query: string): string {
  if (query.trim().length < MIN_LENGTH) return 'Escribí las primeras letras de tu ciudad.';
  if (search.status === 'failed') return 'No se pudo buscar. Revisá la conexión a internet.';
  if (search.status === 'done')
    return search.cities.length ? '' : 'No hay ciudades con ese nombre.';
  return 'Buscando…';
}

/** Has its own keyboard: the TV's has not been verified (docs/platform-notes.md). */
export function CityScreen() {
  const { settings, weather, goTo } = useApp();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<Search>({ status: 'idle' });

  useEffect(() => {
    const name = query.trim();
    if (name.length < MIN_LENGTH) return setSearch({ status: 'idle' });
    let current = true;
    setSearch({ status: 'loading' });
    const timer = setTimeout(() => {
      weather.searchCities(name).then(
        (cities) => current && setSearch({ status: 'done', cities }),
        (error) => {
          console.warn('City search failed', error);
          if (current) setSearch({ status: 'failed' });
        },
      );
    }, TYPING_PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);

  const type = (text: string) => setQuery((old) => (old + text).slice(0, MAX_LENGTH));
  const choose = (city: City) => {
    settings.update('weather', { city, enabled: true });
    goTo({ name: 'settings', section: 'clock' });
  };
  const hint = message(search, query);

  return (
    <Screen name="city">
      <ScreenHeader path="Inicio / Ajustes / Reloj y clima" title="Elegí tu ciudad" />
      <div class="city">
        <div class="city__keyboard">
          <div class="city__query">{query || <span class="city__placeholder">Ciudad</span>}</div>
          <div class="city__keys">
            {KEYS.map((letter) => (
              <Card
                key={letter}
                id={`key:${letter}`}
                className="city__key"
                onPress={() => type(letter)}
              >
                {letter}
              </Card>
            ))}
            <Card id="key:space" className="city__key city__key--wide" onPress={() => type(' ')}>
              Espacio
            </Card>
            <Card
              id="key:delete"
              className="city__key city__key--wide"
              onPress={() => setQuery((old) => old.slice(0, -1))}
            >
              Borrar
            </Card>
          </div>
        </div>
        <div class="city__results">
          {hint && <p class="city__hint">{hint}</p>}
          {search.status === 'done' &&
            search.cities.map((city) => {
              const key = `${city.latitude},${city.longitude}`;
              return (
                <Card key={key} id={`city:${key}`} className="toggle" onPress={() => choose(city)}>
                  <div>
                    <b class="toggle__title">{city.name}</b>
                    <span class="toggle__text">{city.region}</span>
                  </div>
                </Card>
              );
            })}
        </div>
      </div>
    </Screen>
  );
}
