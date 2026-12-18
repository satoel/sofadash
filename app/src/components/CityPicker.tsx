import { t } from '../i18n';
import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import type { City } from '../services/weather-api';
import { Card } from './Card';
import { Keyboard } from './Keyboard';

const MIN_LENGTH = 2;
const MAX_LENGTH = 30;
const TYPING_PAUSE_MS = 500;

type Search = { status: 'idle' | 'loading' | 'failed' } | { status: 'done'; cities: City[] };

function message(search: Search, query: string): string {
  if (query.trim().length < MIN_LENGTH) return t('Escribí las primeras letras de tu ciudad.');
  if (search.status === 'failed') return t('No se pudo buscar. Revisá la conexión a internet.');
  if (search.status === 'done')
    return search.cities.length ? '' : t('No hay ciudades con ese nombre.');
  return t('Buscando…');
}

export function CityPicker({ onPick }: { onPick: (city: City) => void }) {
  const { weather } = useApp();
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
  const hint = message(search, query);

  return (
    <div class="typing">
      <div class="typing__keyboard">
        <div class="typing__text typing__text--name">
          <span class="typing__line">
            {query || <span class="typing__placeholder">{t('Ciudad')}</span>}
          </span>
        </div>
        <Keyboard onType={type} onDelete={() => setQuery((old) => old.slice(0, -1))} />
      </div>
      <div class="typing__side">
        {hint && <p class="typing__hint">{hint}</p>}
        {search.status === 'done' &&
          search.cities.map((city) => {
            const key = `${city.latitude},${city.longitude}`;
            return (
              <Card key={key} id={`city:${key}`} className="toggle" onPress={() => onPick(city)}>
                <div>
                  <b class="toggle__title">{city.name}</b>
                  <span class="toggle__text">{city.region}</span>
                </div>
              </Card>
            );
          })}
      </div>
    </div>
  );
}
