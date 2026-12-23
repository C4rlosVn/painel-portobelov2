/* Service worker: deixa o site abrindo mesmo sem sinal na praia.
   Troque a versão sempre que publicar mudanças nos arquivos. */
const VERSION = "pb-v10";
const ASSETS = ["./", "css/styles.css", "js/data.js", "js/es.js", "js/app.js", "css/fiscalizacao.css", "js/fiscalizacao-contatos.js", "js/fiscalizacao-regras.js", "js/fiscalizacao.js", "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css", "assets/icon.svg", "manifest.webmanifest",
  "assets/marca/ondas.svg", "assets/marca/camarao.svg", "assets/marca/sol.svg", "assets/marca/boi.svg", "assets/marca/barco.svg",
  "assets/marca/tucano.svg", "assets/marca/onda.svg", "assets/marca/feira.svg", "assets/marca/igreja.svg", "assets/marca/prancha.svg", "assets/marca/esfera.svg",
  "assets/fonts/ibm-plex-sans-latin-400-normal.woff2", "assets/fonts/ibm-plex-sans-latin-500-normal.woff2", "assets/fonts/ibm-plex-sans-latin-600-normal.woff2", "assets/fonts/ibm-plex-sans-latin-700-normal.woff2", "assets/fonts/ibm-plex-sans-latin-400-italic.woff2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("pb-") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Rede primeiro (para pegar atualizações); a cópia guardada vale quando não há sinal ou o servidor falha.
  // Só respostas boas (200) entram na cópia, e links com "?..." usam a mesma página, sem duplicar.
  const pagina = e.request.mode === "navigate";
  const inicio = new URL("./", location).pathname;
  const chave = pagina ? "./" : url.origin + url.pathname;
  const guardado = () => caches.open(VERSION).then((c) => c.match(chave));
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r.status >= 500) return (await guardado()) || r;
      if (r.status === 200 && (!pagina || url.pathname === inicio)) {
        const copia = r.clone();
        e.waitUntil(caches.open(VERSION).then((c) => c.put(chave, copia)));
      }
      return r;
    } catch {
      return (await guardado()) || Response.error();
    }
  })());
});
