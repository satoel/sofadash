import { useContext } from 'preact/hooks';
import { t } from '../i18n';
import { Tabs } from '../navigation/Deck';
import { FocusGroup } from '../navigation/FocusGroup';
import { ScreenContext } from '../navigation/Screen';

/**
 * The hint, and the tabs of the screens (ADR-017): every layout has them somewhere. The group
 * spans the whole row, so ← and → from the screen never land on a tab: only ↓ does, and at the
 * edge they go on to the screen beside.
 */
export function KeyHints() {
  const screen = useContext(ScreenContext).name;
  return (
    <FocusGroup focusKey={`${screen}:tabs`} className="footer">
      <span>{t('OK abrir · Mantener OK para editar')}</span>
      <Tabs />
    </FocusGroup>
  );
}
