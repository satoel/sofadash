'use strict';
/*
 * Sofadash Probe · servicio
 * Corre dentro del servicio Node.js de TizenBrew (vm con `tizen` y `require`).
 * Solo usa módulos nativos de Node: TizenBrew no trae dependencias para los módulos.
 * Escrito en ES5 porque algunas teles traen Node 4.
 */
var http = require('http');
var fs = require('fs');

var PORT = 8099;
var STARTED_AT = Date.now();
var lastReport = null;

function hasTizenApp() {
  return typeof tizen !== 'undefined' && tizen && !!tizen.application;
}

function errText(e) {
  if (!e) return 'error desconocido';
  return (e.name || 'Error') + ': ' + (e.message || String(e));
}

function send(res, code, body, type) {
  var data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': type || 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store'
  });
  res.end(data);
}

function listApps(cb) {
  var t0 = Date.now();
  if (!hasTizenApp()) return cb('tizen.application no existe en el servicio');
  try {
    tizen.application.getAppsInfo(function (list) {
      var apps = [];
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        apps.push({
          id: a.id,
          name: a.name,
          show: a.show,
          iconPath: a.iconPath,
          packageId: a.packageId,
          categories: a.categories
        });
      }
      cb(null, { ms: Date.now() - t0, total: apps.length, apps: apps });
    }, function (e) {
      cb('getAppsInfo falló: ' + errText(e));
    });
  } catch (e) {
    cb('getAppsInfo lanzó excepción: ' + errText(e));
  }
}

function launchApp(id, cb) {
  if (!hasTizenApp()) return cb('tizen.application no existe en el servicio');
  var t0 = Date.now();
  try {
    tizen.application.launch(id, function () {
      cb(null, { ms: Date.now() - t0 });
    }, function (e) {
      cb('launch falló: ' + errText(e));
    });
  } catch (e) {
    cb('launch lanzó excepción: ' + errText(e));
  }
}

function launchViaRest(id, cb) {
  var t0 = Date.now();
  var req = http.request({
    host: '127.0.0.1',
    port: 8001,
    method: 'POST',
    path: '/api/v2/applications/' + encodeURIComponent(id),
    headers: { 'Content-Length': 0 }
  }, function (r) {
    var body = '';
    r.on('data', function (c) { body += c; });
    r.on('end', function () {
      cb(null, { ms: Date.now() - t0, status: r.statusCode, body: body.slice(0, 300) });
    });
  });
  req.on('error', function (e) { cb('REST 8001 falló: ' + errText(e)); });
  req.setTimeout(4000, function () { req.abort(); });
  req.end();
}

function runningApps(cb) {
  if (!hasTizenApp()) return cb('tizen.application no existe en el servicio');
  try {
    tizen.application.getAppsContext(function (ctx) {
      var out = [];
      for (var i = 0; i < ctx.length; i++) out.push(ctx[i].appId);
      cb(null, { running: out });
    }, function (e) { cb('getAppsContext falló: ' + errText(e)); });
  } catch (e) {
    cb('getAppsContext lanzó excepción: ' + errText(e));
  }
}

function readBody(req, cb) {
  var body = '';
  req.on('data', function (c) { body += c; if (body.length > 200000) req.destroy(); });
  req.on('end', function () { cb(body); });
}

function reply(res) {
  return function (err, data) {
    if (err) send(res, 500, { ok: false, error: err });
    else send(res, 200, { ok: true, data: data });
  };
}

var server = http.createServer(function (req, res) {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  var u = require('url').parse(req.url, true);
  var q = u.query;

  switch (u.pathname) {
    case '/ping':
      return send(res, 200, {
        ok: true,
        node: process.version,
        serviceStartedAt: STARTED_AT,
        now: Date.now(),
        hasTizen: typeof tizen !== 'undefined',
        hasTizenApplication: hasTizenApp()
      });
    case '/apps':
      return listApps(reply(res));
    case '/launch':
      return launchApp(String(q.id || ''), reply(res));
    case '/launch-rest':
      return launchViaRest(String(q.id || ''), reply(res));
    case '/running':
      return runningApps(reply(res));
    case '/icon':
      return fs.readFile(String(q.path || ''), function (err, buf) {
        if (err) return send(res, 404, { ok: false, error: errText(err) });
        var ext = String(q.path).split('.').pop().toLowerCase();
        var types = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' };
        send(res, 200, buf, types[ext] || 'application/octet-stream');
      });
    case '/report':
      if (req.method === 'POST') {
        return readBody(req, function (body) {
          try { lastReport = JSON.parse(body); } catch (e) { lastReport = { raw: body }; }
          lastReport.receivedAt = new Date().toISOString();
          send(res, 200, { ok: true });
        });
      }
      return send(res, 200, lastReport || { ok: false, error: 'todavía no hay reporte: abrí Sofadash Probe en la tele' });
    default:
      return send(res, 404, { ok: false, error: 'ruta desconocida' });
  }
});

server.on('error', function (e) {
  // EADDRINUSE: el servicio ya estaba corriendo de un arranque anterior.
  console.log('[sofadash-probe] servidor: ' + errText(e));
});

server.listen(PORT, '0.0.0.0', function () {
  console.log('[sofadash-probe] escuchando en el puerto ' + PORT);
});
