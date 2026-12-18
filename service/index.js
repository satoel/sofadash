'use strict';
/*
 * Runs in the TV's own Node: 4.4 on Tizen 5.5, which cannot even parse destructuring, default
 * parameters or spread, and has no URL. The build refuses what it cannot translate for it.
 *
 * Its first job is linking Home Assistant: for a few minutes it serves a page to the phone and
 * hands what the user enters there to the app. It also asks Sunshine for its games, which the
 * page cannot: Sunshine's certificate is its own. One file and no dependencies: nothing installs
 * them on the TV.
 */
var http = require('http');
var https = require('https');
var os = require('os');
var querystring = require('querystring');
var crypto = require('crypto');
var Buffer = require('buffer').Buffer;
var parseUrl = require('url').parse;

var PORT = 8099;
var SESSION_MS = 5 * 60 * 1000;
/** Time for the phone to load the last page. */
var GOODBYE_MS = 10 * 1000;
var PROBE_MS = 6000;
var MAX_WRONG_PINS = 5;
var MAX_BODY = 8192;
var MAX_SOURCE = 500;
var PURPOSES = ['home-assistant', 'theme'];
var SUNSHINE_PORT = 47990;
var SUNSHINE_MS = 8000;
var MAX_GAMES = 40;
var MAX_COVER = 4 * 1024 * 1024;
var PNG_SIGNATURE = '89504e470d0a1a0a';

var TEXTS = {
  es: {
    title: 'Conectá tu Home Assistant',
    pin: 'Código que muestra la tele',
    url: 'Dirección de Home Assistant',
    go: 'Entrar con Home Assistant',
    paste: 'Prefiero pegar un token',
    where: 'En Home Assistant: tu perfil › Seguridad › Tokens de acceso de larga duración.',
    use: 'Usar el token',
    done: 'Listo',
    look: 'Ya podés soltar el celular y mirar la tele.',
    closed: 'El código venció',
    again: 'Pedí otro en la tele.',
    badPin: 'Ese no es el código de la tele.',
    badUrl: 'Esa dirección no es válida.',
    notFound:
      'La tele no encuentra un Home Assistant en {url}. Si usaste un nombre, probá con la IP.',
    wrong: 'Algo salió mal. Probá de nuevo.',
    themeTitle: 'Instalá un tema',
    themeSource: 'Tema de GitHub (usuario/repo@versión) o dirección de un .zip',
    themeGo: 'Mandar a la tele',
    themeHint: 'Por ejemplo: autor/mi-tema@1.0.0',
    badTheme: 'No es un tema de GitHub ni una dirección.',
    themeDone: 'La tele lo está bajando y revisando.',
  },
  en: {
    title: 'Connect your Home Assistant',
    pin: 'Code shown on the TV',
    url: 'Home Assistant address',
    go: 'Sign in with Home Assistant',
    paste: 'I would rather paste a token',
    where: 'In Home Assistant: your profile › Security › Long-lived access tokens.',
    use: 'Use the token',
    done: 'Done',
    look: 'You can put the phone down and look at the TV.',
    closed: 'The code has expired',
    again: 'Get another one on the TV.',
    badPin: 'That is not the code on the TV.',
    badUrl: 'That address is not valid.',
    notFound: 'The TV cannot find a Home Assistant at {url}. If you used a name, try the IP.',
    wrong: 'Something went wrong. Try again.',
    themeTitle: 'Install a theme',
    themeSource: 'GitHub theme (user/repo@version) or the address of a .zip',
    themeGo: 'Send to the TV',
    themeHint: 'For example: author/my-theme@1.0.0',
    badTheme: 'That is not a GitHub theme or an address.',
    themeDone: 'The TV is downloading and checking it.',
  },
  de: {
    title: 'Verbinde dein Home Assistant',
    pin: 'Code auf dem Fernseher',
    url: 'Adresse von Home Assistant',
    go: 'Mit Home Assistant anmelden',
    paste: 'Lieber ein Token einfügen',
    where: 'In Home Assistant: dein Profil › Sicherheit › Langlebige Zugriffstoken.',
    use: 'Token verwenden',
    done: 'Fertig',
    look: 'Du kannst das Handy weglegen und auf den Fernseher schauen.',
    closed: 'Der Code ist abgelaufen',
    again: 'Hol dir am Fernseher einen neuen.',
    badPin: 'Das ist nicht der Code vom Fernseher.',
    badUrl: 'Diese Adresse ist ungültig.',
    notFound:
      'Der Fernseher findet unter {url} kein Home Assistant. Versuch es mit der IP statt mit einem Namen.',
    wrong: 'Etwas ist schiefgelaufen. Versuch es noch mal.',
    themeTitle: 'Design installieren',
    themeSource: 'Design auf GitHub (benutzer/repo@version) oder Adresse einer .zip',
    themeGo: 'An den Fernseher senden',
    themeHint: 'Zum Beispiel: autor/mein-design@1.0.0',
    badTheme: 'Das ist weder ein Design auf GitHub noch eine Adresse.',
    themeDone: 'Der Fernseher lädt es herunter und prüft es.',
  },
  ru: {
    title: 'Подключите Home Assistant',
    pin: 'Код на экране телевизора',
    url: 'Адрес Home Assistant',
    go: 'Войти через Home Assistant',
    paste: 'Вставить токен вручную',
    where: 'В Home Assistant: ваш профиль › Безопасность › Долгосрочные токены доступа.',
    use: 'Использовать токен',
    done: 'Готово',
    look: 'Можно отложить телефон и посмотреть на телевизор.',
    closed: 'Срок действия кода истёк',
    again: 'Получите новый на телевизоре.',
    badPin: 'Это не код с телевизора.',
    badUrl: 'Неверный адрес.',
    notFound:
      'Телевизор не находит Home Assistant по адресу {url}. Если указали имя, попробуйте IP.',
    wrong: 'Что-то пошло не так. Попробуйте снова.',
    themeTitle: 'Установите тему',
    themeSource: 'Тема на GitHub (user/repo@версия) или адрес .zip',
    themeGo: 'Отправить на телевизор',
    themeHint: 'Например: author/my-theme@1.0.0',
    badTheme: 'Это не тема GitHub и не адрес.',
    themeDone: 'Телевизор скачивает и проверяет её.',
  },
  ja: {
    title: 'Home Assistant に接続',
    pin: 'テレビに表示されたコード',
    url: 'Home Assistant のアドレス',
    go: 'Home Assistant でログイン',
    paste: 'トークンを貼り付ける',
    where: 'Home Assistant:プロフィール › セキュリティ › 長期アクセストークン',
    use: 'トークンを使う',
    done: '完了',
    look: 'テレビの画面をご覧ください。',
    closed: 'コードの有効期限が切れました',
    again: 'テレビで新しいコードを表示してください。',
    badPin: 'テレビのコードと一致しません。',
    badUrl: 'アドレスが正しくありません。',
    notFound:
      'テレビから {url} の Home Assistant が見つかりません。名前の代わりにIPアドレスをお試しください。',
    wrong: '問題が発生しました。もう一度お試しください。',
    themeTitle: 'テーマをインストール',
    themeSource: 'GitHub のテーマ(user/repo@バージョン)または .zip のアドレス',
    themeGo: 'テレビに送る',
    themeHint: '例:author/my-theme@1.0.0',
    badTheme: 'GitHub のテーマでもアドレスでもありません。',
    themeDone: 'テレビがダウンロードして確認しています。',
  },
  zh: {
    title: '连接你的 Home Assistant',
    pin: '电视上显示的验证码',
    url: 'Home Assistant 地址',
    go: '用 Home Assistant 登录',
    paste: '我想粘贴令牌',
    where: '在 Home Assistant 中:个人资料 › 安全 › 长期访问令牌。',
    use: '使用令牌',
    done: '完成',
    look: '可以放下手机,看电视了。',
    closed: '验证码已过期',
    again: '请在电视上重新获取。',
    badPin: '与电视上的验证码不符。',
    badUrl: '该地址无效。',
    notFound: '电视在 {url} 找不到 Home Assistant。如果用的是名称,请改用 IP。',
    wrong: '出了点问题,请重试。',
    themeTitle: '安装主题',
    themeSource: 'GitHub 主题(user/repo@版本)或 .zip 的地址',
    themeGo: '发送到电视',
    themeHint: '例如:author/my-theme@1.0.0',
    badTheme: '这不是 GitHub 主题,也不是地址。',
    themeDone: '电视正在下载并检查它。',
  },
};

/** Of whoever is linking: there is only one at a time. */
var texts = TEXTS.es;

var escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function page(content) {
  return `<!doctype html><html><meta charset="utf-8">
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
  var url = escapeHtml(values.url || '');
  var pin = escapeHtml(values.pin || '');
  return page(`<h1>${texts.title}</h1>
${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
<form method="post" action="/link" autocomplete="off">
<label for="pin">${texts.pin}</label>
<input id="pin" name="pin" inputmode="numeric" maxlength="4" required value="${pin}">
<label for="url">${texts.url}</label>
<input id="url" name="url" inputmode="url" autocapitalize="off" required placeholder="192.168.0.10:8123" value="${url}">
<button>${texts.go}</button>
<details><summary>${texts.paste}</summary>
<p>${texts.where}</p>
<textarea name="token" rows="4" autocapitalize="off"></textarea>
<button>${texts.use}</button></details></form>
<script>if(/^#\\d{4}$/.test(location.hash))document.getElementById('pin').value=location.hash.slice(1)</script>`);
}

function themeFormPage(values, error) {
  return page(`<h1>${texts.themeTitle}</h1>
${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
<form method="post" action="/theme" autocomplete="off">
<label for="pin">${texts.pin}</label>
<input id="pin" name="pin" inputmode="numeric" maxlength="4" required value="${escapeHtml(values.pin || '')}">
<label for="source">${texts.themeSource}</label>
<input id="source" name="source" inputmode="url" autocapitalize="off" required maxlength="${MAX_SOURCE}" placeholder="${texts.themeHint}" value="${escapeHtml(values.source || '')}">
<button>${texts.themeGo}</button></form>
<script>if(/^#\\d{4}$/.test(location.hash))document.getElementById('pin').value=location.hash.slice(1)</script>`);
}

/**
 * Only its shape: the app downloads and checks it. The same shapes as
 * app/src/themes/source.ts: user/repo@tag, a GitHub address or any http(s) address.
 */
function isThemeSource(text) {
  var source = String(text || '').trim();
  return (
    source.length > 0 &&
    source.length <= MAX_SOURCE &&
    !/\s/.test(source) &&
    (/^https?:\/\//i.test(source) ||
      /^[a-z0-9][a-z0-9-]*\/[\w.-]+(@[\w.-]+)?(\/[\w.-]+)*\/?$/i.test(source))
  );
}

var donePage = (purpose) =>
  page(`<h1>${texts.done}</h1><p>${purpose === 'theme' ? texts.themeDone : texts.look}</p>`);
var closedPage = () => page(`<h1>${texts.closed}</h1><p>${texts.again}</p>`);

/**
 * "192.168.0.10/lovelace" becomes "http://192.168.0.10:8123". Null if it makes no sense.
 * The same as in app/src/services/home-assistant/address.ts.
 */
function normalizeUrl(text) {
  var parts = /^(?:(https?):\/\/)?([a-z0-9.-]+|\[[0-9a-f:]+\])(?::(\d{1,5}))?(?:\/.*)?$/i.exec(
    String(text || '').trim()
  );
  if (!parts) return null;
  var port = parts[3] || (parts[1] ? '' : '8123');
  return `${parts[1] || 'http'}://${parts[2]}${port && `:${port}`}`.toLowerCase();
}

/** Whether there is a Home Assistant there, as seen from the TV. */
function probeHomeAssistant(url, callback) {
  var pending = true;
  var answer = (ok) => {
    if (pending) callback(ok);
    pending = false;
  };
  var client = url.indexOf('https:') === 0 ? https : http;
  var target = parseUrl(`${url}/auth/providers`);
  // Only to know whether it is there: nothing is sent. Old Nodes do not know today's authorities.
  target.rejectUnauthorized = false;
  var request = client.get(target, (response) => {
    response.resume();
    answer(response.statusCode === 200);
  });
  request.setTimeout(PROBE_MS, () => request.abort());
  request.on('error', () => answer(false));
  request.on('close', () => answer(false));
}

/** The TV's address in the house. Wi-Fi and cable first, over any virtual interface. */
function findAddress(callback) {
  var found = [];
  var interfaces = {};
  try {
    interfaces = os.networkInterfaces();
  } catch (error) {
    // Apps may not be allowed to look: some sandboxes answer with an exception.
    console.warn('Could not list the network interfaces', error);
  }
  Object.keys(interfaces).forEach((name) => {
    interfaces[name].forEach((one) => {
      if ((one.family === 'IPv4' || one.family === 4) && !one.internal) {
        found.push({ address: one.address, rank: /^(wlan|eth|en|wl)/.test(name) ? 0 : 1 });
      }
    });
  });
  found.sort((a, b) => a.rank - b.rank);
  if (found.length) return callback(found[0].address);

  // The TV's own API also knows it. TizenBrew asks it the same way.
  var request = http.get('http://127.0.0.1:8001/api/v2/', (response) => {
    var text = '';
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
  var body = '';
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

var CRC_TABLE = (() => {
  var table = [];
  for (var n = 0; n < 256; n++) {
    var c = n;
    for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(text) {
  // Buffer.from came after Node 4.4.
  var bytes = new Buffer(text, 'utf8');
  var crc = 0xffffffff;
  for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * The id that Sunshine gives a game, as in its src/process.cpp: the CRC-32 of the name and the
 * SHA-256 of its picture, as a signed 32-bit number without its sign. With the index if two
 * games would share one.
 */
function gameIds(games) {
  var taken = {};
  return games.map((game, index) => {
    var text = game.name + (game.hash || '');
    var id = Math.abs(crc32(text) | 0);
    if (taken[id]) id = Math.abs(crc32(text + index) | 0);
    taken[id] = true;
    return id;
  });
}

/** Sunshine's own certificate is not one any authority signed: it is taken as it is. */
function askSunshine(host, path, credentials, callback) {
  var pending = true;
  var answer = (error, status, body) => {
    if (pending) callback(error, status, body);
    pending = false;
  };
  var request = https.get(
    {
      host,
      port: SUNSHINE_PORT,
      path,
      rejectUnauthorized: false,
      headers: { Authorization: `Basic ${new Buffer(credentials, 'utf8').toString('base64')}` },
    },
    (response) => {
      var chunks = [];
      var size = 0;
      response.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_COVER) return request.abort();
        chunks.push(chunk);
      });
      response.on('end', () => answer(null, response.statusCode, Buffer.concat(chunks)));
    }
  );
  request.setTimeout(SUNSHINE_MS, () => request.abort());
  request.on('error', (error) => answer(error));
  request.on('close', () => answer(new Error('closed')));
}

/** Its games, with what Moonlight needs to open each, and its picture as a data URL. */
function listGames(host, username, password, callback) {
  var credentials = `${username}:${password}`;
  askSunshine(host, '/api/apps', credentials, (error, status, body) => {
    if (error) return callback({ error: 'unreachable', status: 502 });
    if (status === 401) return callback({ error: 'wrong', status: 401 });
    if (status !== 200) return callback({ error: `sunshine ${status}`, status: 502 });
    var listed = (parseJson(body.toString('utf8')).apps || []).slice(0, MAX_GAMES);
    var games = [];
    var next = (index) => {
      if (index === listed.length) {
        var ids = gameIds(games);
        return callback(
          null,
          games.map((game, at) => ({ name: game.name, id: ids[at], cover: game.cover }))
        );
      }
      var name = String(listed[index].name || '');
      var picture = String(listed[index]['image-path'] || '');
      // Without a PNG, Sunshine hashes nothing but the name.
      if (!/\.png$/i.test(picture)) {
        games.push({ name, hash: null, cover: null });
        return next(index + 1);
      }
      askSunshine(host, `/api/covers/${index}`, credentials, (failed, coverStatus, cover) => {
        var isPng =
          !failed && coverStatus === 200 && cover.slice(0, 8).toString('hex') === PNG_SIGNATURE;
        games.push({
          name,
          hash: isPng ? crypto.createHash('sha256').update(cover).digest('hex') : null,
          cover: isPng ? `data:image/png;base64,${cover.toString('base64')}` : null,
        });
        next(index + 1);
      });
    };
    next(0);
  });
}

/*
 * The lookout: while the TV is on an input in direct mode, the page sleeps, so this watches Home
 * Assistant for it. On the doorbell, the alarm or an automation's notification with priority
 * high, it brings Sofadash to the front and keeps what happened until the page asks.
 */
var WEBSOCKET_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
/** Nothing a doorbell or an alarm says is anywhere near this. */
var MAX_MESSAGE = 1024 * 1024;
var SOCKET_TIMEOUT_MS = 10 * 1000;
/** A game can last a whole evening; after that, nobody is likely to be looking. */
var LOOKOUT_MS = 12 * 60 * 60 * 1000;
/** For a page that never came back to ask. */
var KEEP_ALERT_MS = 10 * 60 * 1000;
var RETRY_MS = 10 * 1000;
var PING_MS = 60 * 1000;
var MAX_WORDS = 400;
var ENTITIES_ID = 1;
var EVENTS_ID = 2;

/** A frame from the client side, which has to be masked. */
function encodeFrame(opcode, payload) {
  var length = payload.length;
  var header = length < 126 ? 2 : length < 65536 ? 4 : 10;
  var frame = new Buffer(header + 4 + length);
  frame[0] = 0x80 | opcode;
  if (length < 126) frame[1] = 0x80 | length;
  else if (length < 65536) {
    frame[1] = 0x80 | 126;
    frame.writeUInt16BE(length, 2);
  } else {
    frame[1] = 0x80 | 127;
    frame.writeUInt32BE(0, 2);
    frame.writeUInt32BE(length, 6);
  }
  var mask = crypto.randomBytes(4);
  mask.copy(frame, header);
  for (var i = 0; i < length; i++) frame[header + 4 + i] = payload[i] ^ mask[i % 4];
  return frame;
}

/** Puts frames back together from what arrives. False once it got something it will not take. */
function frameReader(onMessage) {
  var pending = new Buffer(0);
  var parts = [];
  var kind = 1;
  return (chunk) => {
    pending = Buffer.concat([pending, chunk]);
    for (;;) {
      if (pending.length < 2) return true;
      var opcode = pending[0] & 0x0f;
      var isLast = (pending[0] & 0x80) !== 0;
      var isMasked = (pending[1] & 0x80) !== 0;
      var length = pending[1] & 0x7f;
      var offset = 2;
      if (length === 126) {
        if (pending.length < 4) return true;
        length = pending.readUInt16BE(2);
        offset = 4;
      } else if (length === 127) {
        if (pending.length < 10) return true;
        length = pending.readUInt32BE(2) * 4294967296 + pending.readUInt32BE(6);
        offset = 10;
      }
      if (length > MAX_MESSAGE) return false;
      var start = offset + (isMasked ? 4 : 0);
      if (pending.length < start + length) return true;
      var payload = pending.slice(start, start + length);
      if (isMasked) {
        for (var i = 0; i < length; i++) payload[i] ^= pending[offset + (i % 4)];
      }
      pending = pending.slice(start + length);
      if (opcode >= 8) {
        onMessage(opcode, payload);
        continue;
      }
      if (opcode !== 0) kind = opcode;
      parts.push(payload);
      var size = parts.reduce((sum, part) => sum + part.length, 0);
      if (size > MAX_MESSAGE) return false;
      if (isLast) {
        onMessage(kind, Buffer.concat(parts));
        parts = [];
      }
    }
  };
}

/** A WebSocket to Home Assistant, with the TV's Node and nothing else. */
function openSocket(url, events) {
  var target = parseUrl(`${url}/api/websocket`);
  var key = crypto.randomBytes(16).toString('base64');
  var socket = null;
  var isClosed = false;
  var request = (target.protocol === 'https:' ? https : http).request({
    hostname: target.hostname,
    port: target.port,
    path: target.path,
    headers: {
      Connection: 'Upgrade',
      Upgrade: 'websocket',
      'Sec-WebSocket-Key': key,
      'Sec-WebSocket-Version': '13',
    },
  });

  function close() {
    if (isClosed) return;
    isClosed = true;
    clearTimeout(timer);
    if (socket) socket.destroy();
    else request.abort();
    events.onClose();
  }

  /** Text frames are utf8; a pong sends back the ping's bytes as they came. */
  function write(opcode, data) {
    var payload = Buffer.isBuffer(data) ? data : new Buffer(data, 'utf8');
    if (socket && !isClosed) socket.write(encodeFrame(opcode, payload));
  }

  var timer = setTimeout(close, SOCKET_TIMEOUT_MS);
  request.on('upgrade', (response, upgraded, head) => {
    clearTimeout(timer);
    socket = upgraded;
    var accept = crypto
      .createHash('sha1')
      .update(key + WEBSOCKET_GUID)
      .digest('base64');
    if (response.headers['sec-websocket-accept'] !== accept) return close();
    var read = frameReader((opcode, payload) => {
      if (opcode === 1) events.onText(payload.toString('utf8'));
      else if (opcode === 9) write(10, payload);
      else if (opcode === 8) close();
    });
    var take = (chunk) => {
      if (!read(chunk)) close();
    };
    socket.on('data', take);
    socket.on('close', close);
    socket.on('error', close);
    if (head && head.length) take(head);
    events.onOpen();
  });
  request.on('response', (response) => {
    response.resume();
    close();
  });
  request.on('error', close);
  request.end();
  return { send: (text) => write(1, text), close };
}

var isGone = (state) => state === 'unavailable' || state === 'unknown';

/** As the page does it: a button that is pressed, or an event, whose state is the last time. */
function didRing(id, before, after) {
  if (before === undefined || after === undefined || isGone(after) || before === after) {
    return false;
  }
  if (id.indexOf('event.') === 0) return before !== 'unavailable';
  return after === 'on' && !isGone(before);
}

/** Only what the page reads, as words. It comes from any automation: the page checks it again. */
function wordsOf(data) {
  var picked = {};
  ['title', 'message', 'image', 'duration', 'tag'].forEach((name) => {
    var value = data[name];
    if (typeof value === 'string' || typeof value === 'number') {
      picked[name] = String(value).slice(0, MAX_WORDS);
    }
  });
  return picked;
}

var ENTITY_ID = /^[a-z_]+\.\w+$/;

/** What the page asks to watch. Null if something in it is not what it should be. */
function readWatch(fields) {
  var url = String(fields.url || '');
  var request = {
    url: url.replace(/\/+$/, ''),
    token: String(fields.token || ''),
    sourceId: String(fields.sourceId || '').slice(0, 40),
    doorbell: String(fields.doorbell || ''),
    alarm: String(fields.alarm || ''),
    event: String(fields.event || ''),
  };
  if (!/^https?:\/\/[^\s/]+/.test(url) || !request.token || !request.sourceId) return null;
  if (request.doorbell && !ENTITY_ID.test(request.doorbell)) return null;
  if (request.alarm && !ENTITY_ID.test(request.alarm)) return null;
  if (request.event && !/^\w+$/.test(request.event)) return null;
  if (!request.doorbell && !request.alarm && !request.event) return null;
  return request;
}

function bringToFront() {
  var app = `${tizen.application.getCurrentApplication().appInfo.packageId}.Sofadash`;
  tizen.application.launch(
    app,
    () => {},
    (error) => console.error('Could not come to the front', error)
  );
}

function createLookout(options) {
  var settings = Object.assign(
    {
      open: openSocket,
      bringToFront,
      watchMs: LOOKOUT_MS,
      retryMs: RETRY_MS,
      pingMs: PING_MS,
      keepMs: KEEP_ALERT_MS,
    },
    options
  );
  /** What it is watching, while it is. */
  var watching = null;
  /** What happened, until the page takes it. */
  var happened = null;
  var forget = null;

  function stop() {
    if (!watching) return;
    var was = watching;
    watching = null;
    clearTimeout(was.until);
    clearTimeout(was.retry);
    clearInterval(was.ping);
    if (was.socket) was.socket.close();
  }

  function raise(alert) {
    if (!watching) return;
    happened = { alert, sourceId: watching.request.sourceId };
    stop();
    clearTimeout(forget);
    forget = setTimeout(() => (happened = null), settings.keepMs);
    settings.bringToFront();
  }

  function readEntities(event) {
    var states = watching.states;
    var request = watching.request;
    Object.keys(event.a || {}).forEach((id) => (states[id] = event.a[id].s));
    var changed = event.c || {};
    Object.keys(changed).forEach((id) => {
      var plus = changed[id]['+'];
      if (!plus || plus.s === undefined) return;
      var before = states[id];
      states[id] = plus.s;
      if (!watching) return;
      if (id === request.doorbell && didRing(id, before, plus.s)) raise({ kind: 'doorbell' });
      else if (id === request.alarm && before !== 'triggered' && plus.s === 'triggered') {
        raise({ kind: 'alarm' });
      }
    });
  }

  function read(text) {
    var message = parseJson(text);
    var current = watching;
    var request = current.request;
    var send = (body) => current.socket.send(JSON.stringify(body));
    if (message.type === 'auth_required') {
      send({ type: 'auth', access_token: request.token });
    } else if (message.type === 'auth_invalid') {
      // Another try would get the same answer.
      console.error('Home Assistant did not take the token');
      stop();
    } else if (message.type === 'auth_ok') {
      var entities = [request.doorbell, request.alarm].filter(Boolean);
      if (entities.length) {
        send({ id: ENTITIES_ID, type: 'subscribe_entities', entity_ids: entities });
      }
      // Home Assistant only tells administrators about events: without it, the rest still works.
      if (request.event)
        send({ id: EVENTS_ID, type: 'subscribe_events', event_type: request.event });
    } else if (message.type === 'event' && message.event) {
      if (message.id === ENTITIES_ID) readEntities(message.event);
      var data = message.event.data;
      if (message.id === EVENTS_ID && data && data.priority === 'high') {
        raise({ kind: 'event', data: wordsOf(data) });
      }
    }
  }

  function connect() {
    var current = watching;
    if (!current) return;
    var nextId = EVENTS_ID;
    current.states = {};
    current.heard = Date.now();
    current.socket = settings.open(current.request.url, {
      onOpen: () => {},
      onText: (text) => {
        current.heard = Date.now();
        if (watching === current) read(text);
      },
      onClose: () => {
        clearInterval(current.ping);
        if (watching !== current) return;
        current.socket = null;
        current.retry = setTimeout(connect, settings.retryMs);
      },
    });
    // A connection can die without a word: asking now and then finds out.
    current.ping = setInterval(() => {
      if (!current.socket) return;
      if (Date.now() - current.heard > 2 * settings.pingMs) return current.socket.close();
      current.socket.send(JSON.stringify({ id: ++nextId, type: 'ping' }));
    }, settings.pingMs);
  }

  return {
    /** Starts over with a new request. False if it cannot be watched. */
    watch: (fields) => {
      var request = readWatch(fields);
      if (!request) return false;
      stop();
      happened = null;
      watching = { request, until: setTimeout(stop, settings.watchMs) };
      connect();
      return true;
    },
    /** What happened, once, and the end of watching: the page is back. */
    take: () => {
      var answer = happened || {
        alert: null,
        sourceId: watching ? watching.request.sourceId : null,
      };
      happened = null;
      clearTimeout(forget);
      stop();
      return answer;
    },
    /** Something to keep the service for. */
    isBusy: () => !!watching || !!happened,
    stop,
  };
}

function createLinkServer(options) {
  var settings = Object.assign(
    {
      port: PORT,
      sessionMs: SESSION_MS,
      findAddress,
      isLocal,
      listGames,
      lookout: null,
      onClose: () => {},
    },
    options
  );
  var session = null;
  var closing = null;
  var server = http.createServer(handle);
  var lookout = settings.lookout || createLookout();

  function isLocal(request) {
    return /^((::ffff:)?127\.|::1$)/.test(request.socket.remoteAddress || '');
  }

  function scheduleClose(ms) {
    clearTimeout(closing);
    closing = setTimeout(() => {
      // Not while it watches the house for an input in direct mode.
      if (lookout.isBusy()) return scheduleClose(ms);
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
    html(response, donePage(session.purpose));
  }

  /** What the app on this same TV asks for. */
  function handleApp(path, body, response) {
    var fields = parseJson(body);
    var pin = fields.pin;
    var secret = fields.secret;
    if (path === '/app/sunshine') {
      var host = String(fields.host || '');
      if (!/^([a-z0-9.-]+|\[[0-9a-f:]+\])$/i.test(host)) return json(response, {}, 400);
      // Not while it works, whatever a link was going to do.
      if (!session) clearTimeout(closing);
      settings.listGames(
        host,
        String(fields.username || ''),
        String(fields.password || ''),
        (problem, apps) => {
          if (!session) scheduleClose(GOODBYE_MS);
          if (problem) return json(response, { error: problem.error }, problem.status);
          json(response, { apps });
        }
      );
      return;
    }
    if (path === '/app/watch') {
      if (!lookout.watch(fields)) return json(response, {}, 400);
      if (!session) scheduleClose(GOODBYE_MS);
      return json(response, {});
    }
    if (path === '/app/alert') {
      var answer = lookout.take();
      if (!session) scheduleClose(GOODBYE_MS);
      return json(response, answer);
    }
    if (path === '/app/start') {
      if (!/^\d{4}$/.test(pin) || String(secret).length < 16) return json(response, {}, 400);
      texts = TEXTS[fields.language] || TEXTS.es;
      var purpose = PURPOSES.indexOf(fields.purpose) < 0 ? PURPOSES[0] : fields.purpose;
      settings.findAddress((address) => {
        if (!address) return json(response, { error: 'no-address' }, 500);
        var origin = `http://${address}:${server.address().port}`;
        var state = crypto.randomBytes(16).toString('hex');
        session = {
          pin,
          secret,
          purpose,
          state,
          origin,
          status: 'waiting',
          url: null,
          wrongPins: 0,
        };
        scheduleClose(settings.sessionMs);
        json(response, { origin });
      });
      return;
    }
    if (!session || session.secret !== secret) return json(response, { status: 'gone' });
    if (path === '/app/stop') {
      session = null;
      // Not at once: whoever stops one often starts another.
      scheduleClose(GOODBYE_MS);
      return json(response, {});
    }
    var status = session.status;
    var result = session.result;
    if (status === 'done') {
      session = null;
      scheduleClose(GOODBYE_MS);
    }
    json(response, { status, result });
  }

  /** False, having answered, if the pin is not the TV's. Too many wrong ones end the session. */
  function checkPin(pin, response, retry) {
    if (pin === session.pin) return true;
    session.wrongPins++;
    if (session.wrongPins >= MAX_WRONG_PINS) {
      session = null;
      html(response, closedPage(), 410);
    } else {
      html(response, retry(texts.badPin), 403);
    }
    return false;
  }

  function handleThemeForm(body, response) {
    var fields = querystring.parse(body);
    var source = String(fields.source || '').trim();
    if (!checkPin(fields.pin, response, (error) => themeFormPage({ source }, error))) return;
    if (!isThemeSource(source)) {
      return html(response, themeFormPage({ pin: fields.pin, source }, texts.badTheme), 400);
    }
    finish(response, { theme: source });
  }

  function handleForm(body, response) {
    var fields = querystring.parse(body);
    var pin = fields.pin;
    var typedUrl = fields.url;
    var token = fields.token;
    var values = { pin, url: typedUrl };
    if (!checkPin(pin, response, (error) => formPage({ url: typedUrl }, error))) return;
    var url = normalizeUrl(typedUrl);
    if (!url) return html(response, formPage(values, texts.badUrl), 400);

    var asked = session;
    asked.status = 'opened';
    probeHomeAssistant(url, (isThere) => {
      if (session !== asked) return html(response, closedPage(), 410);
      if (!isThere) {
        var hint = texts.notFound.replace('{url}', url);
        return html(response, formPage(values, hint), 502);
      }
      if (token && token.trim()) return finish(response, { url, token: token.trim() });
      asked.url = url;
      var query = querystring.stringify({
        client_id: `${asked.origin}/`,
        redirect_uri: `${asked.origin}/callback`,
        state: asked.state,
      });
      redirect(response, `${url}/auth/authorize?${query}`);
    });
  }

  function handle(request, response) {
    var url = parseUrl(request.url, true);
    var pathname = url.pathname || '/';
    if (pathname.indexOf('/app/') === 0) {
      if (!settings.isLocal(request) || request.method !== 'POST') return json(response, {}, 403);
      return readBody(request, (body) => handleApp(pathname, body, response));
    }
    if (!session) return html(response, closedPage(), 410);
    var isTheme = session.purpose === 'theme';
    if (pathname === (isTheme ? '/theme' : '/link') && request.method === 'POST') {
      return readBody(request, (body) => {
        if (!session) return html(response, closedPage(), 410);
        if (isTheme) handleThemeForm(body, response);
        else handleForm(body, response);
      });
    }
    if (pathname === '/callback' && !isTheme) {
      var code = url.query.code;
      if (!session.url || !code || url.query.state !== session.state) {
        return html(response, formPage({}, texts.wrong), 400);
      }
      return finish(response, { url: session.url, code, clientId: `${session.origin}/` });
    }
    if (pathname === '/') {
      if (session.status === 'done') return html(response, donePage(session.purpose));
      session.status = 'opened';
      return html(response, isTheme ? themeFormPage({}) : formPage({}));
    }
    html(response, page('<h1>404</h1>'), 404);
  }

  return {
    listen: (callback) => {
      // Nobody asks for a link: no reason to stay.
      scheduleClose(30 * 1000);
      server.listen(settings.port, '0.0.0.0', callback);
      return server;
    },
    close: () => {
      clearTimeout(closing);
      lookout.stop();
      server.close();
    },
  };
}

var running = null;

function ensureRunning() {
  if (running) return;
  running = createLinkServer({
    onClose: () => {
      running = null;
      // So that the next launch starts it afresh.
      try {
        tizen.application.getCurrentApplication().exit();
      } catch (error) {
        console.warn('Could not leave', error);
      }
    },
  });
  running.listen().on('error', (error) => {
    console.error('Link server failed', error);
    running = null;
  });
}

/** Only on the TV, where nobody else would hear about it. */
function start() {
  process.on('uncaughtException', (error) => console.error('Link service error', error));
  ensureRunning();
}

function stop() {
  if (running) running.close();
  running = null;
}

module.exports = {
  createLinkServer,
  createLookout,
  crc32,
  encodeFrame,
  frameReader,
  gameIds,
  isThemeSource,
  normalizeUrl,
  // Called by Tizen. Launching a service that already runs is a request.
  onStart: start,
  onRequest: ensureRunning,
  onStop: stop,
  onExit: stop,
};
