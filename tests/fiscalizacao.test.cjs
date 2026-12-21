// Fiscalização de Praias — executar com node --test tests/fiscalizacao.test.cjs e Playwright instalado.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const { join, extname } = require("node:path");

test("Fiscalização de Praias", async (t) => {
  const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
  const server = createServer(async (req, res) => {
    const path = req.url.split("?")[0] === "/" ? "/index.html" : req.url.split("?")[0];
    const mime = types[extname(path)];
    if (!mime || path.includes("..")) return res.writeHead(404).end();
    try {
      const file = await readFile(join(__dirname, "..", path));
      res.writeHead(200, { "Content-Type": mime + "; charset=utf-8" }).end(file);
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
  page.setDefaultTimeout(5000);
  await ctx.route("**/*", (route) => route.request().url().startsWith(url) ? route.continue() : route.abort());
  await page.goto(url);
  const emergency = ["tel:193", "tel:192", "tel:190", "tel:185"];
  const links = (selector) => page.locator(selector).evaluateAll((els) => els.map((el) => el.getAttribute("href")));

  await t.test("aba no menu e destaque na página inicial", async () => {
    await page.setViewportSize({ width: 1366, height: 800 });
    assert.equal(await page.locator('.nav-links a[href="#fiscalizacao"]').textContent(), "Fiscalização de Praias");
    const cta = page.locator(".fisc-cta");
    assert.equal(await cta.getAttribute("href"), "#fiscalizacao/abrir");
    assert.match(await cta.textContent(), /Viu algo irregular na praia\?[\s\S]*Abrir chamado/);
    assert.ok(await page.locator("#fiscalizacao").isHidden());
  });

  await t.test("página com as três opções e volta ao painel", async () => {
    await page.click('.nav-links a[href="#fiscalizacao"]');
    await page.waitForSelector("#fiscalizacao", { state: "visible" });
    assert.ok(await page.locator("#fiscalizacao").isVisible());
    assert.ok(await page.locator(".hero").isHidden());
    assert.deepEqual(await links(".fisc-option"), ["#fiscalizacao/abrir", "#fiscalizacao/acompanhar", "#fiscalizacao/regras"]);
    assert.equal(await page.locator('.nav-links a[href="#fiscalizacao"]').getAttribute("aria-current"), "page");
    await page.click('.fisc-option[href="#fiscalizacao/regras"]');
    await page.waitForFunction(() => document.activeElement.tagName === "H2");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "O que pode e o que não pode na praia");
    await page.click('a[href="#fiscalizacao"].btn');
    await page.click("[data-fisc-back]");
    await page.waitForSelector(".hero", { state: "visible" });
    assert.ok(await page.locator(".hero").isVisible());
    assert.ok(await page.locator("#fiscalizacao").isHidden());
  });

  await t.test("celular, espanhol e SOS dentro da fiscalização", async () => {
    for (const width of [320, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: width === 320 ? 660 : 844 });
      await page.goto(url + "#fiscalizacao");
      for (const lang of ["pt", "es"]) {
        await page.click(`[data-lang="${lang}"]`);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        assert.equal(await page.locator(".fisc-option").count(), 3);
        assert.deepEqual(await links(".dock a"), emergency);
      }
      assert.match(await page.locator(".fisc-option strong").first().textContent(), /Abrir solicitud/);
      assert.match(await page.title(), /Fiscalización de Playas/);
      await page.click("#sosOpen");
      assert.deepEqual(await links(".sos-list a"), [...emergency, "tel:199"]);
      await page.click("#sheetClose");
      await page.click('[data-lang="pt"]');
    }
    await page.goto(url);
    await page.setViewportSize({ width: 320, height: 660 });
    const grid = await page.locator("#beachSOS").boundingBox();
    const dock = await page.locator(".dock").boundingBox();
    assert.ok(grid.y + grid.height <= dock.y, "o destaque não empurra as emergências para baixo da barra");
  });

  await t.test("aviso de emergência abre o mesmo SOS e mantém o endereço", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url + "#fiscalizacao");
    await page.click('[data-lang="pt"]');
    assert.match(await page.locator(".fisc-sos").textContent(), /Chamado não é emergência/);
    assert.deepEqual(await links(".fisc-sos-nums a"), ["tel:193", "tel:190", "tel:192", "tel:185"]);
    const option = await page.locator(".fisc-option").first().boundingBox();
    const dock = await page.locator(".dock").boundingBox();
    assert.ok(option.y + option.height <= dock.y, "Abrir chamado aparece inteiro na primeira tela do celular");
    await page.click('.fisc-option[href="#fiscalizacao/regras"]');
    await page.waitForFunction(() => document.activeElement.tagName === "H2");
    await page.click(".fisc-sos-btn");
    assert.deepEqual(await links(".sos-list a"), [...emergency, "tel:199"]);
    await page.click("dialog [data-open=pmp]");
    assert.equal(await page.evaluate(() => location.hash), "#s=pmp");
    await page.click("#sheetClose");
    assert.equal(await page.evaluate(() => location.hash), "#fiscalizacao/regras");
    assert.ok(await page.locator("#fiscalizacao").isVisible());
    await page.click('[data-lang="es"]');
    assert.match(await page.locator(".fisc-sos").textContent(), /Una solicitud no es una emergencia/);
    await page.click('[data-lang="pt"]');
  });

  assert.deepEqual(errors, []);
});
