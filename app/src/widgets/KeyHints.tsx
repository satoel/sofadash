import { t } from '../i18n';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { hasRooms } from '../services/home-assistant/rooms';
import { useStore } from '../services/store';

export function KeyHints() {
  const { goTo, home, settings } = useApp();
  const showsHouse = hasRooms(useStore(home.store), useStore(settings));
  return (
    <footer class="footer">
      <span>{t('OK abrir · Mantener OK para editar')}</span>
      <div class="footer__buttons">
        {showsHouse && (
          <Card id="house" className="footer__button" onPress={() => goTo({ name: 'house' })}>
            {t('Casa')}
          </Card>
        )}
        <Card
          id="settings"
          className="footer__button"
          onPress={() => goTo({ name: 'settings', section: 'appearance' })}
        >
          {t('Ajustes')}
        </Card>
      </div>
    </footer>
  );
}
