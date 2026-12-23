// Executar com node --test tests/painel.test.cjs e Playwright instalado.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const { join, extname } = require("node:path");
const cabecalhos = require("./cabecalhos.cjs");

test("Painel PT/ES e emergências de praia", async (t) => {
  const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
  let falha = false; // simula o servidor fora do ar por um momento
  const server = createServer(async (req, res) => {
    if (falha) return res.writeHead(500, { "Content-Type": "text/html" }).end("ERRO");
    const limpo = req.url.split("?")[0];
    const path = limpo === "/" ? "/index.html" : limpo;
    const mime = types[extname(path)];
    if (!mime || path.includes("..")) return res.writeHead(404).end();
    try {
      const file = await readFile(join(__dirname, "..", path));
      res.writeHead(200, { ...cabecalhos, "Content-Type": mime + "; charset=utf-8" }).end(file);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const ctx = await browser.newContext({ locale: "pt-BR", reducedMotion: "reduce", timezoneId: "America/Sao_Paulo" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (/Content Security Policy|Permissions policy/i.test(m.text())) errors.push(m.text()); });
  page.setDefaultTimeout(5000);
  // Sem microfone, chamadas ou tráfego de terceiros.
  await ctx.route("**/*", (route) => route.request().url().startsWith(url) ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() { window.speech = this; }
      stop() { this.onend(); }
    };
  });
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const links = (selector) => page.locator(selector).evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  const emergency = ["tel:193", "tel:192", "tel:190", "tel:185"];
  const contactLinks = await links("#grid .card-actions a");
  assert.equal(await page.locator("html").getAttribute("lang"), "pt-BR");
  assert.equal(await page.locator("#grid [data-open]:is(button)").count(), 19);

  await t.test("atalhos e discagem permanecem acessíveis em larguras diferentes", async () => {
    for (const width of [320, 360, 390, 640, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: width === 320 ? 660 : 844 });
      for (const lang of ["pt", "es"]) {
        await page.click(`[data-lang="${lang}"]`);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        assert.deepEqual(await links(".dock a"), emergency);
        assert.deepEqual(await links("#sosRow a"), emergency);
        assert.deepEqual(await links("#grid .card-actions a"), contactLinks);
        assert.equal(await page.locator("#beachSOS button").count(), 6);
        if (width <= 640) {
          const grid = await page.locator("#beachSOS").boundingBox();
          const dock = await page.locator(".dock").boundingBox();
          assert.ok(grid.y + grid.height <= dock.y);
          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          assert.equal((await page.locator(".dock").boundingBox()).y, dock.y);
          assert.ok((await page.locator("#sosOpen").boundingBox()).y >= 0);
          await page.evaluate(() => window.scrollTo(0, 0));
        }
      }
    }
  });

  await t.test("menu de seções no celular e autoria no rodapé", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const praias = page.locator('.nav-links a[href="#praias"]');
    await praias.click();
    await page.waitForFunction(() => Math.abs(document.getElementById("praias").getBoundingClientRect().top) < 120);
    await page.waitForFunction(() => document.querySelector(".nav").classList.contains("recolhido"));
    await page.evaluate(() => window.scrollBy({ top: -200, behavior: "instant" }));
    await page.waitForFunction(() => !document.querySelector(".nav").classList.contains("recolhido"));
    assert.ok(await praias.isVisible(), "o menu volta ao subir");
    await page.click('[data-lang="pt"]');
    assert.match(await page.locator(".footer-autor").textContent(), /Carlos Henrique Martins Viana Filho\s*Assessor de Cadastro Imobiliário/);
    await page.evaluate(() => { history.replaceState(null, "", location.pathname); window.scrollTo({ top: 0, behavior: "instant" }); });
  });

  await t.test("SOS, orientações, ligações e fichas nos dois idiomas", async () => {
    await page.setViewportSize({ width: 320, height: 660 });
    for (const lang of ["pt", "es"]) {
      await page.click(`[data-lang="${lang}"]`);
      await page.click("#sosOpen");
      assert.deepEqual(await links(".sos-list a"), [...emergency, "tel:199"]);
      await page.click("dialog [data-open=crianca]");
      assert.equal(await page.locator(".child-guide details").count(), 2);
      await page.click(".child-guide details:last-child summary");
      assert.ok(await page.locator(".child-guide details:last-child p").isVisible());
      await page.click("#sheetClose");
      for (const [id, tel] of Object.entries({ bombeiros: 193, crianca: 193, aguaviva: 193, samu: 192, salvamar: 185, pmp: "08006423341" })) {
        await page.click(`#beachSOS [data-open=${id}]`);
        assert.equal(await page.locator(".sheet-actions .btn-call").getAttribute("href"), "tel:" + tel);
        assert.equal(await page.locator("#sheetTitle").textContent(), await page.evaluate(([id, lang]) =>
          lang === "es" ? PB_ES.servicos[id].nome : PB.servicos.find((s) => s.id === id).nome, [id, lang]));
        assert.ok(await page.locator(".sheet-card").evaluate((el) => el.scrollWidth <= el.clientWidth));
        await page.click("#sheetClose");
      }
    }
  });

  await t.test("texto, filtro anterior e voz simulada", async () => {
    await page.click(".chip[data-cat=cidade]");
    for (const [q, id] of Object.entries({
      "meu filho não respira": "samu", "engasgo": "samu", "mi hijo no respira": "samu",
      "se está ahogando": "bombeiros", "afogamento": "bombeiros", "correnteza": "bombeiros",
      "niño perdido": "crianca", "perdi minha filha": "crianca", "água-viva": "aguaviva",
      "medusas": "aguaviva", "sem água": "agua", "sin agua": "agua", "sem luz": "celesc",
      "barco en peligro": "salvamar", "golpe do aluguel": "pc",
    })) {
      await page.fill("#q", q);
      assert.equal(await page.locator("#matches button").first().getAttribute("data-open"), id, q);
    }
    await page.fill("#q", "socorro");
    await page.press("#q", "Enter");
    assert.ok(await page.locator("#sheet").isVisible());
    assert.deepEqual(await links(".sos-list a"), [...emergency, "tel:199"]);
    await page.click("#sheetClose");
    for (const [lang, locale] of [["pt", "pt-BR"], ["es", "es-AR"]]) {
      await page.click(`[data-lang="${lang}"]`);
      await page.press("#mic", "Enter");
      assert.equal(await page.evaluate(() => speech.lang), locale);
      await page.evaluate(() => { speech.onresult({ results: [[{ transcript: "niño perdido" }]] }); speech.stop(); });
      assert.equal(await page.locator("#matches button").first().getAttribute("data-open"), "crianca");
    }
  });

  await t.test("erro do servidor não estraga a cópia sem internet", async () => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    const itens = () => page.evaluate(async () => { const [v] = await caches.keys(); return (await (await caches.open(v)).keys()).length; });
    const antes = await itens();
    for (const q of ["?fbclid=1", "?fbclid=2"]) await page.goto(url + q);
    assert.equal(await itens(), antes, "links com ? não criam cópias");
    falha = true;
    await page.goto(url);
    assert.deepEqual(await links(".dock a"), emergency, "servidor com erro 500");
    falha = false;
    await ctx.setOffline(true);
    await page.goto(url + "?x=1");
    assert.deepEqual(await links(".dock a"), emergency, "sem internet depois do erro");
    await ctx.setOffline(false);
    await page.goto(url);
  });

  await t.test("idioma salvo, links diretos e troca sem internet", async () => {
    await ctx.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("lang"), "es");
    await page.goto(url + "#s=bombeiros");
    assert.match(await page.innerText("#sheetTitle"), /Ahogamiento/);
    await page.click("#sheetClose");
    await page.click("[data-lang=pt]");
    assert.equal(await page.locator("#quickTitle").textContent(), "Emergências na praia");
    assert.deepEqual(await links(".dock a"), emergency);
  });
  assert.deepEqual(errors, []);
});
