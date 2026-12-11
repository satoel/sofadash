import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { EntityCard } from '../components/EntityCard';
import { ScrollArea } from '../components/ScrollArea';
import { t, trail } from '../i18n';
import { FocusGroup } from '../navigation/FocusGroup';
import { Screen } from '../navigation/Screen';
import { canTurnOff, countOn, type Room, roomTile } from '../services/home-assistant/rooms';
import { isSwitchable } from '../services/home-assistant/entities';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';

/** Where somebody who went to look at something comes back to. */
let lastRoom: string | null = null;

function roomText(room: Room): string {
  const on = countOn(room);
  if (on === 1) return t('1 encendido');
  if (on > 1) return t('{n} encendidos', { n: on });
  return room.entities.some(isSwitchable) ? t('Todo apagado') : '';
}

/** The whole house, room by room. */
export function HouseScreen() {
  const { home } = useApp();
  const { rooms, status } = useStore(home.store);
  const [hasFailed, setHasFailed] = useState(false);
  const [roomId, setRoomId] = useState(lastRoom);

  // Again when it comes back, if it was not there.
  const isConnected = status === 'connected';
  useEffect(() => {
    let isCurrent = true;
    setHasFailed(false);
    home.openRooms().catch((error) => {
      console.error('Could not read the rooms', error);
      if (isCurrent) setHasFailed(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [isConnected]);

  const room = rooms && (rooms.filter(({ id }) => id === roomId)[0] || rooms[0]);
  function enter(id: string): void {
    lastRoom = id;
    setRoomId(id);
  }

  return (
    <Screen name="house">
      <ScreenHeader path={trail('Inicio')} title={t('Casa')} />
      {!room && (
        <p class="settings__note">
          {rooms
            ? t('No hay nada para mostrar.')
            : t(hasFailed ? 'No se pudo leer la lista de Home Assistant.' : 'Cargando…')}
        </p>
      )}
      {rooms && room && (
        <div class="settings">
          <FocusGroup focusKey="house:menu" className="settings__menu rooms">
            <ScrollArea>
              {(reveal) =>
                rooms.map((one) => (
                  <Card
                    key={one.id}
                    id={`room:${one.id}`}
                    className={`settings__section room${one === room ? ' is-current' : ''}`}
                    onFocus={(node) => {
                      reveal(node);
                      enter(one.id);
                    }}
                  >
                    <b class="room__name">{one.name || t('Otros')}</b>
                    <span class={`room__text${countOn(one) ? ' is-on' : ''}`}>{roomText(one)}</span>
                  </Card>
                ))
              }
            </ScrollArea>
          </FocusGroup>
          <FocusGroup focusKey="house:room" className="settings__content" key={room.id}>
            <RoomContent room={room} />
          </FocusGroup>
        </div>
      )}
    </Screen>
  );
}

function RoomContent({ room }: { room: Room }) {
  const { home } = useApp();
  const turnOffs = room.entities.filter(canTurnOff);
  return (
    <ScrollArea>
      {(reveal) => (
        <>
          <div class="entities entities--room">
            {room.entities.map((entity) => (
              <EntityCard key={entity.id} tile={roomTile(entity)} iconSize={44} onFocus={reveal} />
            ))}
          </div>
          {turnOffs.length > 0 && (
            <div class="pills room__actions">
              <Card
                id="all-off"
                className="pill"
                onFocus={reveal}
                onPress={() => {
                  const on = turnOffs.filter((entity) => entity.isOn).map(({ id }) => id);
                  if (on.length) home.call('homeassistant.turn_off', on);
                }}
              >
                {t('Apagar luces y clima')}
              </Card>
            </div>
          )}
        </>
      )}
    </ScrollArea>
  );
}
