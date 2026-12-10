import { t, trail } from '../i18n';
import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { AppTile } from '../components/AppTile';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { Screen } from '../navigation/Screen';
import { useReveal } from '../navigation/useReveal';
import { isHidden, visibleApps } from '../services/dock';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';

export function AppsScreen() {
  const { apps, settings } = useApp();
  const list = useStore(apps.store);
  const { dock } = useStore(settings);
  const [showHidden, setShowHidden] = useState(false);
  const shown = showHidden ? list : visibleApps(list, dock);
  const hiddenCount = list.length - visibleApps(list, dock).length;
  const { viewport, reveal, style } = useReveal('y', 24);

  return (
    <Screen name="apps">
      <ScreenHeader path={trail('Inicio')} title={t('Todas las apps')} />
      <div class="apps" ref={viewport}>
        <div class="apps__grid" style={style}>
          {shown.map((app) => (
            <AppTile
              key={app.id}
              app={app}
              from="apps"
              dimmed={isHidden(list, dock, app)}
              onFocus={reveal}
            />
          ))}
          {hiddenCount > 0 && (
            <Card
              id="hidden"
              className="tile"
              onPress={() => setShowHidden((on) => !on)}
              onFocus={reveal}
            >
              <Icon name="apps" size={48} />
              <b class="tile__name">
                {t(showHidden ? 'No mostrar ocultas ({n})' : 'Mostrar ocultas ({n})', {
                  n: hiddenCount,
                })}
              </b>
            </Card>
          )}
        </div>
        {!list.length && <p class="apps__empty">{t('Buscando las apps de la tele…')}</p>}
      </div>
    </Screen>
  );
}
