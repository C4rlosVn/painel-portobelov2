/* Service worker: deixa o site abrindo mesmo sem sinal na praia.
   Troque a versão sempre que publicar mudanças nos arquivos. */
const VERSION = "pb-v7";
const ASSETS = ["./", "index.html", "css/styles.css", "js/data.js", "js/es.js", "js/app.js", "css/fiscalizacao.css", "js/fiscalizacao-contatos.js", "js/fiscalizacao-regras.js", "js/fiscalizacao.js", "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css", "assets/icon.svg", "manifest.webmanifest",
  "assets/marca/ondas.svg", "assets/marca/camarao.svg", "assets/marca/sol.svg", "assets/marca/boi.svg", "assets/marca/barco.svg",
  "assets/marca/tucano.svg", "assets/marca/onda.svg", "assets/marca/feira.svg", "assets/marca/igreja.svg", "assets/marca/prancha.svg", "assets/marca/esfera.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("pb-") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Arquivos do site: rede primeiro (para pegar atualizações), cache se estiver offline
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(e.request).then((r) => { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return r; })
        .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
    );
    return;
  }
  // Fontes do Google: cache primeiro
  if (url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com")) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return res; })));
  }
});
