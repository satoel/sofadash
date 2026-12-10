import { useApp } from '../app-context';
import { APP_ICONS } from '../components/AppIcon';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { t } from '../i18n';
import { Screen } from '../navigation/Screen';
import { type AppMenuOrigin, parentOf } from '../routes';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';

export function AppIconScreen({ appId, from }: { appId: string; from: AppMenuOrigin }) {
  const { apps, settings, goTo } = useApp();
  const app = useStore(apps.store).filter(({ id }) => id === appId)[0];

  function pick(icon: string): void {
    const { icons } = settings.get().dock;
    settings.update('dock', { icons: { ...icons, [appId]: icon } });
    goTo(parentOf({ name: 'app-icon', appId, from })!);
  }

  return (
    <Screen name="app-icon" startsOver>
      <ScreenHeader path={app ? app.name : appId} title={t('Elegí un ícono')} />
      <div class="app-icons">
        <Card id="own" className="app-icons__one" onPress={() => pick('own')}>
          {app && app.iconPath ? (
            <img class="tile__icon" src={app.iconPath} />
          ) : (
            <Icon name="app" size={48} />
          )}
        </Card>
        {Object.keys(APP_ICONS).map((name) => (
          <Card key={name} id={name} className="app-icons__one" onPress={() => pick(name)}>
            {APP_ICONS[name]!()}
          </Card>
        ))}
      </div>
      <p class="settings__note">{t('El primero es el que trae la app.')}</p>
    </Screen>
  );
}
