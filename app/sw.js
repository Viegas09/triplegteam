/* Service worker do app TripleG: abre rápido e funciona com internet fraca.
   Ao mudar arquivos do app, aumente a VERSAO para os celulares baixarem a nova. */
var VERSAO = "tg-app-11";
var ARQUIVOS = [
  "./", "./index.html", "./app.css", "./app.js", "./config.js", "./posicoes.js", "./manifest.webmanifest",
  "./vendor/supabase.js", "./vendor/qrcode.js", "./vendor/jsqr.js", "./icons/icon-192.png",
  "/js/dados.js", "/img/logo-branco.svg", "/img/favicon.svg", "/fonts/archivo-latin-wdth-normal.woff2"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; /* servidor de dados: sempre direto */
  /* página, código e horários: tenta a rede primeiro (sempre atualizado), cai no cache sem internet */
  e.respondWith(fetch(req).then(function (res) {
    var copia = res.clone();
    if (res.ok) caches.open(VERSAO).then(function (c) { c.put(req, copia); });
    return res;
  }).catch(function () {
    return caches.match(req).then(function (r) { return r || caches.match("/app/index.html"); });
  }));
});
