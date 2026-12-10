'use strict';
/*
 * Runs in the TV's own Node. Its only job, for now, is linking Home Assistant: for a few minutes
 * it serves a page to the phone and hands what the user enters there to the app. One file and
 * no dependencies: nothing installs them on the TV.
 */
const http = require('http');
const https = require('https');
const os = require('os');
const querystring = require('querystring');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = 8099;
const SESSION_MS = 5 * 60 * 1000;
/** Time for the phone to load the last page. */
const GOODBYE_MS = 10 * 1000;
const PROBE_MS = 6000;
const MAX_WRONG_PINS = 5;
const MAX_BODY = 8192;

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function page(content) {
  return `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<title>Sofadash</title><style>
body{margin:0;padding:24px;background:#0B0C0E;color:#F3F4F6;font:18px/1.5 system-ui,sans-serif}
main{max-width:440px;margin:auto}h1{font-size:28px;line-height:1.2}p{color:#9AA0A8}
label{display:block;margin:20px 0 6px}a{color:#F5B95B}
input,textarea{box-sizing:border-box;width:100%;padding:14px;border:1px solid #3a3d43;border-radius:12px;background:#15171B;color:inherit;font:inherit}
button{width:100%;margin-top:24px;padding:16px;border:0;border-radius:32px;background:#F5B95B;color:#0B0C0E;font:600 18px system-ui,sans-serif}
details{margin-top:32px}summary{color:#9AA0A8}.error{padding:14px;border-radius:12px;background:#3a1517;color:#ffb4b6}
</style><main>${content}</main></html>`;
}

function formPage(values, error) {
  const url = escapeHtml(values.url || '');
  const pin = escapeHtml(values.pin || '');
  return page(`<h1>Conectá tu Home Assistant</h1>
${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
<form method="post" action="/link" autocomplete="off">
<label for="pin">Código que muestra la tele</label>
<input id="pin" name="pin" inputmode="numeric" maxlength="4" required value="${pin}">
<label for="url">Dirección de Home Assistant</label>
<input id="url" name="url" inputmode="url" autocapitalize="off" required placeholder="192.168.0.10:8123" value="${url}">
<button>Entrar con Home Assistant</button>
<details><summary>Prefiero pegar un token</summary>
<p>En Home Assistant: tu perfil › Seguridad › Tokens de acceso de larga duración.</p>
<textarea name="token" rows="4" autocapitalize="off"></textarea>
<button>Usar el token</button></details></form>
<script>if(/^#\\d{4}$/.test(location.hash))document.getElementById('pin').value=location.hash.slice(1)</script>`);
}

const donePage = () => page('<h1>Listo</h1><p>Ya podés soltar el celular y mirar la tele.</p>');
const closedPage = () =>
  page(
    '<h1>El código venció</h1><p>Pedí otro en la tele: Ajustes › Home Assistant › Vincular.</p>',
  );

/** "192.168.0.10:8123/lovelace" becomes "http://192.168.0.10:8123". Null if it makes no sense. */
function normalizeUrl(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`);
    return url.hostname && !url.username ? url.origin : null;
  } catch (error) {
    return null;
  }
}

/** Whether there is a Home Assistant there, as seen from the TV. */
function probeHomeAssistant(url, callback) {
  let pending = true;
  const answer = (ok) => {
    if (pending) callback(ok);
    pending = false;
  };
  const client = url.indexOf('https:') === 0 ? https : http;
  const request = client.get(`${url}/auth/providers`, (response) => {
    response.resume();
    answer(response.statusCode === 200);
  });
  request.setTimeout(PROBE_MS, () => request.destroy());
  request.on('error', () => answer(false));
  request.on('close', () => answer(false));
}

/** The TV's address in the house. Wi-Fi and cable first, over any virtual interface. */
function findAddress(callback) {
  const found = [];
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const { family, internal, address } of interfaces[name]) {
      if ((family === 'IPv4' || family === 4) && !internal) {
        found.push({ address, rank: /^(wlan|eth|en|wl)/.test(name) ? 0 : 1 });
      }
    }
  }
  found.sort((a, b) => a.rank - b.rank);
  if (found.length) return callback(found[0].address);

  // The TV's own API also knows it. TizenBrew asks it the same way.
  const request = http.get('http://127.0.0.1:8001/api/v2/', (response) => {
    let text = '';
    response.on('data', (chunk) => (text += chunk));
    response.on('end', () => {
      try {
        callback(JSON.parse(text).device.ip || null);
      } catch (error) {
        callback(null);
      }
    });
  });
  request.on('error', () => callback(null));
}

function readBody(request, callback) {
  let body = '';
  request.on('data', (chunk) => {
    body += chunk;
    if (body.length > MAX_BODY) request.destroy();
  });
  request.on('end', () => callback(body));
}

function parseJson(text) {
  try {
    return JSON.parse(text) || {};
  } catch (error) {
    return {};
  }
}

function createLinkServer(options) {
  const settings = Object.assign(
    { port: PORT, sessionMs: SESSION_MS, findAddress, isLocal, onClose() {} },
    options,
  );
  let session = null;
  let closing = null;
  const server = http.createServer(handle);

  function isLocal(request) {
    return /^((::ffff:)?127\.|::1$)/.test(request.socket.remoteAddress || '');
  }

  function scheduleClose(ms) {
    clearTimeout(closing);
    closing = setTimeout(() => {
      session = null;
      server.close();
      settings.onClose();
    }, ms);
  }

  function html(response, body, status) {
    response.writeHead(status || 200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    response.end(body);
  }

  function json(response, body, status) {
    response.writeHead(status || 200, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      // Only this machine gets here, and only with the secret.
      'Access-Control-Allow-Origin': '*',
    });
    response.end(JSON.stringify(body));
  }

  function redirect(response, location) {
    response.writeHead(302, { Location: location, 'Cache-Control': 'no-store' });
    response.end();
  }

  function finish(response, result) {
    session.result = result;
    session.status = 'done';
    html(response, donePage());
  }

  /** What the app on this same TV asks for. */
  function handleApp(path, body, response) {
    const { pin, secret } = parseJson(body);
    if (path === '/app/start') {
      if (!/^\d{4}$/.test(pin) || String(secret).length < 16) return json(response, {}, 400);
      settings.findAddress((address) => {
        if (!address) return json(response, { error: 'no-address' }, 500);
        const origin = `http://${address}:${server.address().port}`;
        const state = crypto.randomBytes(16).toString('hex');
        session = { pin, secret, state, origin, status: 'waiting', url: null, wrongPins: 0 };
        scheduleClose(settings.sessionMs);
        json(response, { origin });
      });
      return;
    }
    if (!session || session.secret !== secret) return json(response, { status: 'gone' });
    if (path === '/app/stop') {
      session = null;
      scheduleClose(0);
      return json(response, {});
    }
    const { status, result } = session;
    if (status === 'done') {
      session = null;
      scheduleClose(GOODBYE_MS);
    }
    json(response, { status, result });
  }

  function handleForm(body, response) {
    const { pin, url: typedUrl, token } = querystring.parse(body);
    const values = { pin, url: typedUrl };
    if (pin !== session.pin) {
      session.wrongPins++;
      if (session.wrongPins >= MAX_WRONG_PINS) {
        session = null;
        return html(response, closedPage(), 410);
      }
      return html(response, formPage({ url: typedUrl }, 'Ese no es el código de la tele.'), 403);
    }
    const url = normalizeUrl(typedUrl);
    if (!url) return html(response, formPage(values, 'Esa dirección no es válida.'), 400);

    const asked = session;
    asked.status = 'opened';
    probeHomeAssistant(url, (isThere) => {
      if (session !== asked) return html(response, closedPage(), 410);
      if (!isThere) {
        const hint = `La tele no encuentra un Home Assistant en ${url}. Si usaste un nombre, probá con la IP.`;
        return html(response, formPage(values, hint), 502);
      }
      if (token && token.trim()) return finish(response, { url, token: token.trim() });
      asked.url = url;
      const query = querystring.stringify({
        client_id: `${asked.origin}/`,
        redirect_uri: `${asked.origin}/callback`,
        state: asked.state,
      });
      redirect(response, `${url}/auth/authorize?${query}`);
    });
  }

  function handle(request, response) {
    let url;
    try {
      url = new URL(request.url, 'http://tv');
    } catch (error) {
      return html(response, page('<h1>No existe</h1>'), 404);
    }
    const { pathname, searchParams } = url;
    if (pathname.indexOf('/app/') === 0) {
      if (!settings.isLocal(request) || request.method !== 'POST') return json(response, {}, 403);
      return readBody(request, (body) => handleApp(pathname, body, response));
    }
    if (!session) return html(response, closedPage(), 410);
    if (pathname === '/link' && request.method === 'POST') {
      return readBody(request, (body) =>
        session ? handleForm(body, response) : html(response, closedPage(), 410),
      );
    }
    if (pathname === '/callback') {
      const code = searchParams.get('code');
      if (!session.url || !code || searchParams.get('state') !== session.state) {
        return html(response, formPage({}, 'Algo salió mal. Probá de nuevo.'), 400);
      }
      return finish(response, { url: session.url, code, clientId: `${session.origin}/` });
    }
    if (pathname === '/') {
      if (session.status === 'done') return html(response, donePage());
      session.status = 'opened';
      return html(response, formPage({}));
    }
    html(response, page('<h1>No existe</h1>'), 404);
  }

  return {
    listen(callback) {
      // Nobody asks for a link: no reason to stay.
      scheduleClose(30 * 1000);
      server.listen(settings.port, '0.0.0.0', callback);
      return server;
    },
    close() {
      clearTimeout(closing);
      server.close();
    },
  };
}

let running = null;

function ensureRunning() {
  if (running) return;
  running = createLinkServer({
    onClose() {
      running = null;
    },
  });
  running.listen().on('error', (error) => {
    console.error('Link server failed', error);
    running = null;
  });
}

module.exports = {
  createLinkServer,
  normalizeUrl,
  // Called by Tizen. Launching a service that already runs is a request.
  onStart: ensureRunning,
  onRequest: ensureRunning,
  onStop() {
    if (running) running.close();
    running = null;
  },
};
