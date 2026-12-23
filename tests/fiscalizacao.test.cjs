// Fiscalização de Praias — executar com node --test tests/fiscalizacao.test.cjs e Playwright instalado.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const { join, extname } = require("node:path");
const cabecalhos = require("./cabecalhos.cjs");

// Imagem PNG mínima (1x1) para simular uma foto.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test("Fiscalização de Praias", async (t) => {
  const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webmanifest": "application/manifest+json" };
  const server = createServer(async (req, res) => {
    const clean = req.url.split("?")[0];
    const path = clean === "/" ? "/index.html" : clean;
    const mime = types[extname(path)];
    if (!mime || path.includes("..")) return res.writeHead(404).end();
    try {
      const file = await readFile(join(__dirname, "..", decodeURIComponent(path)));
      res.writeHead(200, { ...cabecalhos, "Content-Type": mime + "; charset=utf-8" }).end(file);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());

  async function newPage({ geo = true, contatos } = {}) {
    const ctx = await browser.newContext({
      locale: "pt-BR", reducedMotion: "reduce", timezoneId: "America/Sao_Paulo", viewport: { width: 390, height: 844 },
      ...(geo ? { geolocation: { latitude: -27.1505, longitude: -48.5762 }, permissions: ["geolocation"] } : {}),
    });
    await ctx.route("**/*", async (route) => {
      const u = route.request().url();
      if (!u.startsWith(url)) return route.abort();
      if (contatos && u.includes("fiscalizacao-contatos.js")) {
        const body = await readFile(join(__dirname, "..", "js", "fiscalizacao-contatos.js"), "utf8");
        return route.fulfill({ contentType: "text/javascript", body: contatos(body) });
      }
      return route.continue();
    });
    const page = await ctx.newPage();
    page.errors = [];
    page.on("pageerror", (e) => page.errors.push(e.message));
    page.setDefaultTimeout(5000);
    await page.goto(url);
    return page;
  }
  const links = (page, sel) => page.locator(sel).evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  const emergency = ["tel:193", "tel:192", "tel:190", "tel:185"];

  const page = await newPage();
  const cfg = await page.evaluate(() => ({ regras: window.PB_FISC_REGRAS, contatos: window.PB_FISC_CONTATOS }));

  await t.test("configuração: regras, normas e setores consistentes", () => {
    const { regras, contatos } = cfg;
    assert.equal(regras.categorias.length, 9);
    for (const cat of regras.categorias) {
      assert.ok(contatos.setores[cat.setor], `setor ${cat.setor}`);
      for (const op of cat.opcoes) {
        const r = regras.regras[op.regra];
        assert.ok(r, `regra ${op.regra}`);
        assert.ok(regras.tipos[r.tipo], `tipo ${r.tipo}`);
        for (const [n] of r.normas) assert.ok(regras.normas[n], `norma ${n}`);
        assert.equal(op.nome.length, 2);
      }
    }
    assert.doesNotMatch(JSON.stringify(cfg), /itapema/i);
    // Destino sem confirmação nunca fica ativo sem número.
    for (const s of Object.values(contatos.setores)) if (s.ativo) assert.ok(s.whatsapp || s.telefone);
  });

  await t.test("filtro Fiscalização e botão ABRIR CHAMADO", async () => {
    assert.equal(await page.locator("#grid [data-open]:is(button)").count(), 19, "contatos existentes continuam");
    const chip = page.locator('.chip[data-cat="fiscalizacao"]');
    assert.match(await chip.textContent(), /Fiscalização\s*9/);
    await page.click(".fisc-cta .fisc-cta-btn");
    await page.waitForFunction(() => document.querySelector('.chip[data-cat="fiscalizacao"]').getAttribute("aria-pressed") === "true");
    assert.equal(await page.locator("#fiscIntroTitle").textContent(), "O que está acontecendo?");
    assert.equal(await page.locator(".fisc-card").count(), 9);
    assert.equal(await page.locator("#grid [data-fisc-open]").count(), 9);
    const chipsTop = await page.locator("#chips").evaluate((el) => el.getBoundingClientRect().top);
    assert.ok(chipsTop >= 0 && chipsTop < 200, "leva até os filtros");
    await page.click('.chip[data-cat="todos"]');
    assert.equal(await page.locator("#grid [data-open]:is(button)").count(), 19);
    assert.equal(await page.locator("#grid .fisc-banner").count(), 1, "faixa da fiscalização na lista");
    assert.equal(await page.locator(".nav-links a").first().getAttribute("href"), "#fiscalizacao", "primeira aba do menu");
    assert.equal(await page.locator("#chips .chip").nth(1).getAttribute("data-cat"), "fiscalizacao", "filtro logo após Todos");
    // Atalho do bloco inicial abre a janela direto no assunto.
    await page.click('#fiscQuick [data-fisc-open="som"]');
    assert.match(await page.locator("#fiscSheetTitle").textContent(), /Som/);
    await page.click("#fiscSheetClose");
    await chip.click();
  });

  await t.test("janela: opções, orientação legal e validação", async () => {
    for (const cat of cfg.regras.categorias) {
      await page.click(`[data-fisc-open="${cat.id}"]`);
      assert.ok(await page.locator("#fiscSheet").evaluate((d) => d.open));
      assert.equal(await page.locator(".fisc-opt").count(), cat.opcoes.length, cat.id);
      await page.click("#fiscSheetClose");
    }
    await page.click('[data-fisc-open="fogo"]');
    assert.match(await page.locator("#fiscSheet .fisc-kicker").textContent(), /Comunicar possível irregularidade/i);
    await page.click(".fisc-prepare");
    assert.ok(await page.locator("#fiscErrOpt").isVisible());
    await page.click('.fisc-opt:has(input[value="churrasqueira"])');
    assert.equal(await page.locator(".fisc-rule").getAttribute("data-tipo"), "proibicao");
    assert.match(await page.locator(".fisc-rule").textContent(), /1\.815\/2010/);
    assert.ok(await page.locator(".fisc-law").isHidden());
    await page.click(".fisc-law-btn");
    assert.ok(await page.locator(".fisc-law a").first().isVisible());
    await page.click(".fisc-prepare");
    assert.ok(await page.locator("#fiscErrLocal").isVisible(), "pede o local");
    // Tenda dentro do horário: orientação de horário, não proibição.
    await page.click('.fisc-opt:has(input[value="tenda"])');
    assert.equal(await page.locator(".fisc-rule").getAttribute("data-tipo"), "horario");
    await page.click('.fisc-opt:has(input[value="churrasqueira"])');
  });

  await t.test("formulário, GPS, mapa, fotos e mensagem para o WhatsApp", async () => {
    await page.selectOption("#fPraia", "pereque");
    await page.fill("#fLocal", "Avenida Senador Atílio Fontana");
    await page.fill("#fRef", "Em frente ao posto de guarda-vidas");
    await page.fill("#fObs", "Grupo de pessoas utilizando churrasqueira próximo aos banhistas");
    assert.match(await page.inputValue("#fQuando"), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    await page.click("[data-gps]");
    await page.waitForSelector("#fiscMap");
    await page.waitForSelector("#fiscMap .fisc-pin");
    assert.match(await page.locator(".fisc-coords").textContent(), /-27\.150\d+, -48\.576\d+/);
    await page.setInputFiles('input[data-foto][multiple]', [{ name: "a.png", mimeType: "image/png", buffer: PNG }, { name: "b.png", mimeType: "image/png", buffer: PNG }]);
    assert.equal(await page.locator(".fisc-photos li").count(), 2);
    await page.click('[data-foto-remove="1"]');
    assert.equal(await page.locator(".fisc-photos li").count(), 1);

    await page.click(".fisc-prepare");
    const msg = await page.inputValue("#fMsg");
    for (const part of ["Olá, Fiscalização de Praias de Porto Belo.", "Ocorrência: Utilização de churrasqueira.", "Praia: Praia do Perequê.",
      "Local: Avenida Senador Atílio Fontana.", "Referência: Em frente ao posto de guarda-vidas.", "Observações: Grupo de pessoas",
      "Localização: https://www.google.com/maps?q=-27.150500,-48.576200", "Fotos: 1", "Solicito, por gentileza, a verificação da ocorrência.",
      "Mensagem preparada pelo Painel Porto Belo."]) assert.ok(msg.includes(part), part);
    assert.match(msg, /Data: \d{2}\/\d{2}\/\d{4}\.\nHorário: \d{2}h\d{2}\./);

    const dest = cfg.contatos.setores[cfg.contatos.padrao];
    const href = await page.getAttribute("#fiscZap", "href");
    assert.equal(href, `https://wa.me/${dest.ativo ? dest.whatsapp : ""}?text=${encodeURIComponent(msg)}`);
    assert.ok(await page.locator(".fisc-photo-note").isVisible(), "avisa que a foto vai manualmente");
    const text = await page.locator("#fiscSheet").textContent();
    assert.doesNotMatch(text, /registrad|protocolo/i, "não diz que o chamado foi registrado");

    await page.fill("#fMsg", msg + "\nTeste editado");
    assert.ok((await page.getAttribute("#fiscZap", "href")).endsWith(encodeURIComponent("\nTeste editado")));
    await page.click("[data-edit]");
    assert.equal(await page.inputValue("#fLocal"), "Avenida Senador Atílio Fontana");
    assert.ok(await page.locator('input[value="churrasqueira"]').isChecked());
  });

  await t.test("espanhol, ocorrência urgente e SOS", async () => {
    await page.click("#fiscSheetClose");
    await page.click('[data-lang="es"]');
    await page.click('[data-fisc-open="fogo"]');
    assert.match(await page.locator(".fisc-opts legend").textContent(), /Selecciona el tipo de situación/);
    assert.ok(await page.locator('input[value="churrasqueira"]').isChecked(), "rascunho mantido");
    assert.equal(await page.inputValue("#fLocal"), "Avenida Senador Atílio Fontana");
    await page.click(".fisc-prepare");
    assert.match(await page.inputValue("#fMsg"), /^Olá, Fiscalização de Praias/, "mensagem segue em português");
    assert.match(await page.locator(".fisc-preview").textContent(), /portugués/);
    await page.click("#fiscSheetClose");
    assert.match(await page.locator(".fisc-card-go").first().textContent(), /Ver opciones/);
    await page.click('[data-lang="pt"]');

    await page.click('[data-fisc-open="nautica"]');
    await page.click('.fisc-opt:has(input[value="jet-banhistas"])');
    assert.ok(await page.locator(".fisc-urgent").isVisible());
    await page.click(".fisc-urgent [data-sos]");
    assert.deepEqual(await links(page, ".sos-list a"), [...emergency, "tel:199"]);
    await page.click("#sheetClose");
    await page.click("#fiscSheetClose");
    assert.deepEqual(page.errors, []);
  });

  await t.test("larguras de celular a computador sem quebrar a página", async () => {
    for (const width of [320, 390, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: width === 320 ? 660 : 844 });
      for (const lang of ["pt", "es"]) {
        await page.click(`[data-lang="${lang}"]`);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        assert.deepEqual(await links(page, ".dock a"), emergency);
        assert.equal(await page.locator(".fisc-card").count(), 9);
      }
      await page.click('[data-fisc-open="comercio"]');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.click("#fiscSheetClose");
    }
    await page.click('[data-lang="pt"]');
  });

  await t.test("sem WhatsApp confirmado e com GPS recusado", async () => {
    const p = await newPage({ geo: false, contatos: (js) => js.replace(/ativo: true/g, "ativo: false") });
    await p.click(".fisc-cta .fisc-cta-btn");
    assert.match(await p.locator(".fisc-card-contact").first().textContent(), /Contato a confirmar/);
    await p.click('[data-fisc-open="som"]');
    assert.match(await p.locator(".fisc-sheet-org").textContent(), /contato a confirmar/);
    await p.click('.fisc-opt:has(input[value="caixa-som"])');
    assert.match(await p.locator(".fisc-rule").textContent(), /por si só, não é infração/);
    await p.click("[data-gps]");
    await p.waitForSelector(".fisc-loc-msg");
    assert.match(await p.locator(".fisc-loc-msg").textContent(), /marque o ponto no mapa/i);
    await p.click("[data-map-open]");
    await p.waitForSelector("#fiscMap");
    await p.click(".fisc-prepare");
    assert.match(await p.getAttribute("#fiscZap", "href"), /^https:\/\/wa\.me\/\?text=/);
    assert.match(await p.locator(".fisc-dest").textContent(), /ainda não foi cadastrado/);
    assert.ok(await p.locator('.fisc-preview-actions button[disabled]').isVisible(), "ligar desativado sem telefone");
    assert.deepEqual(p.errors, []);
    await p.context().close();
  });

  assert.deepEqual(page.errors, []);
});
