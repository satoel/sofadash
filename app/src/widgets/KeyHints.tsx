import { t } from '../i18n';
import { useApp } from '../app-context';
import { Card } from '../components/Card';

export function KeyHints() {
  const { goTo } = useApp();
  return (
    <footer class="footer">
      <span>{t('OK abrir · Mantener OK para editar')}</span>
      <Card
        id="settings"
        className="footer__button"
        onPress={() => goTo({ name: 'settings', section: 'appearance' })}
      >
        {t('Ajustes')}
      </Card>
    </footer>
  );
}
