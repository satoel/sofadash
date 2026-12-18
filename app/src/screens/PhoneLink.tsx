import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { QrCode } from '../components/QrCode';
import { currentLanguage, t } from '../i18n';
import type { LinkPurpose } from '../platform/types';
import { randomHex, randomPin } from '../services/random';

const POLL_MS = 1500;

export type PhoneLinkFailure = 'expired' | 'no-service';

export interface PhoneLink {
  pin: string;
  /** Where the phone page is, once the service is up. */
  origin: string;
  /** Somebody opened the page on the phone. */
  isOpened: boolean;
}

/**
 * Starts the phone page of the service and waits for what is sent from it. A new `round` starts
 * over with another code. The handlers only hear while the screen is still waiting.
 */
export function usePhoneLink<Result>(options: {
  purpose?: LinkPurpose;
  round?: number;
  /** `isCurrent` says whether the screen still waits, after something slow done with it. */
  onResult(result: Result, isCurrent: () => boolean): void;
  /** Without an error, the code simply ran out. */
  onFail(reason: PhoneLinkFailure, error?: unknown): void;
}): PhoneLink {
  const { linker } = useApp();
  const handlers = useRef(options);
  handlers.current = options;
  const [link, setLink] = useState<PhoneLink>({ pin: '', origin: '', isOpened: false });

  useEffect(() => {
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const pin = randomPin();
    const secret = randomHex(16);
    const isCurrent = () => current;
    setLink({ pin, origin: '', isOpened: false });

    function fail(reason: PhoneLinkFailure, error?: unknown): void {
      if (error) console.error('Could not hear from the phone', error);
      if (current) handlers.current.onFail(reason, error);
    }

    async function poll(): Promise<void> {
      const { status, result } = await linker.poll<Result>(secret);
      if (!current) return;
      if (status === 'gone') return fail('expired');
      if (status === 'done' && result) return handlers.current.onResult(result, isCurrent);
      setLink((old) => ({ ...old, isOpened: status === 'opened' }));
      timer = setTimeout(pollAgain, POLL_MS);
    }
    // The service goes away with the code.
    const pollAgain = () => void poll().catch((error) => fail('expired', error));

    linker
      .start(pin, secret, currentLanguage(), options.purpose)
      .then((origin) => {
        if (!current) return;
        setLink((old) => ({ ...old, origin }));
        pollAgain();
      })
      .catch((error) => fail('no-service', error));

    return () => {
      current = false;
      if (timer !== undefined) clearTimeout(timer);
      linker.stop(secret).catch(() => {});
    };
  }, [options.round || 0]);

  return link;
}

/** The QR code, the address and the code to type on the phone, under what `children` says. */
export function PhoneCode({ link, children }: { link: PhoneLink; children?: ComponentChildren }) {
  const { origin, pin } = link;
  return (
    <div class="link__code">
      {children}
      {origin && <QrCode text={`${origin}/#${pin}`} />}
      {origin && <p>{t('o abrí {url}', { url: origin.replace('http://', '') })}</p>}
      <p class="label">{t('Código')}</p>
      <p class="link__pin">{pin}</p>
    </div>
  );
}
