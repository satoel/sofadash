import { useApp } from '../app-context';
import { Card } from '../components/Card';

export function KeyHints() {
  const { goTo } = useApp();
  return (
    <footer class="footer">
      <span>OK abrir · Mantener OK para editar</span>
      <Card
        id="settings"
        className="footer__button"
        onPress={() => goTo({ name: 'settings', section: 'appearance' })}
      >
        Ajustes
      </Card>
    </footer>
  );
}
