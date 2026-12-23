/* Painel Porto Belo — Fiscalização de Praias
   ---------------------------------------------------------
   Fluxo: filtro "Fiscalização" (ou botão ABRIR CHAMADO) → "O que está acontecendo?"
   → card → "Ver opções" → janela de baixo para cima → tipo de ocorrência, orientação
   legal e formulário → PREPARAR MENSAGEM → WhatsApp, copiar ou ligar.

   Nesta versão nada é gravado em servidor: a mensagem só é montada no aparelho e o
   cidadão envia pelo WhatsApp. Por isso o painel nunca diz que o chamado foi registrado.

   Dados editáveis:
     js/fiscalizacao-regras.js    ocorrências, regras, normas e praias
     js/fiscalizacao-contatos.js  setores, telefones e WhatsApp (desligados até confirmar)

   Integração futura (Supabase, protocolo, painel dos fiscais): use `chamado()`, que
   devolve os dados estruturados, e troque `enviar` sem mexer nas telas. */
(() => {
  "use strict";
  const D = window.PB || {};
  const R = window.PB_FISC_REGRAS;
  const C = window.PB_FISC_CONTATOS || { setores: {} };
  if (!R) return;

  let lang = "pt";
  try { if (localStorage.getItem("pb_lang") === "es") lang = "es"; } catch {}
  const t = (pt, es) => (lang === "es" ? es : pt);
  const L = (pair) => (Array.isArray(pair) ? t(pair[0], pair[1] || pair[0]) : pair || "");
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const icon = (id, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const pad = (n) => String(n).padStart(2, "0");
  const TZ = "America/Sao_Paulo";
  const MAX_FOTOS = 5;

  const ON_DARK = new Set(["sol", "pesca"]);
  const cats = R.categorias;
  const catById = (id) => cats.find((c) => c.id === id);
  const praiaById = (id) => R.praias.find((p) => p.id === id);
  const optCount = cats.length;

  /* =========================================================
     DESTINOS (js/fiscalizacao-contatos.js)
     ========================================================= */
  const setor = (id) => (id && C.setores[id]) || null;
  const usable = (s) => !!(s && s.ativo && (s.whatsapp || s.telefone));
  const setorNome = (s) => (s ? t(s.nome, s.nomeES || s.nome) : "");
  // Setor sugerido para a ocorrência (mesmo que ainda não esteja ativo).
  function sugerido(cat, op) {
    return setor(op?.setor) || setor(cat?.setor) || setor(C.padrao);
  }
  // Primeiro destino ativo: setor da opção, do card e, por fim, o padrão.
  function destino(cat, op, campo) {
    for (const id of [op?.setor, cat?.setor, C.padrao]) {
      const s = setor(id);
      if (s && s.ativo && (campo ? s[campo] : s.whatsapp || s.telefone)) return s;
    }
    return null;
  }
  function telFmt(n) {
    let d = String(n || "").replace(/\D/g, "");
    if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
    if (/^0800/.test(d)) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return d;
  }

  /* =========================================================
     CARDS "O QUE ESTÁ ACONTECENDO?" (dentro da grade de contatos)
     ========================================================= */
  function sosMini(id) {
    return `
      <div class="fisc-sos-mini" role="note">
        ${icon("lifebuoy")}
        <p><b>${t("Chamado não é emergência.", "Una solicitud no es una emergencia.")}</b> ${t("Perigo agora, como afogamento, briga, pessoa ferida ou fogo? Use o SOS.", "¿Peligro ahora, como ahogamiento, pelea, persona herida o fuego? Usa el SOS.")}</p>
        <button type="button" class="fisc-sos-btn" data-sos ${id ? `id="${id}"` : ""}><span class="pulse-dot" aria-hidden="true"></span>SOS</button>
      </div>`;
  }

  function cardHTML(cat, i) {
    const dest = destino(cat);
    const org = dest || sugerido(cat);
    const contact = dest
      ? (dest.whatsapp ? `${icon("whats")}WhatsApp ${esc(telFmt(dest.whatsapp))}` : `${icon("phone")}${esc(telFmt(dest.telefone))}`)
      : `${icon("info")}${t("Contato a confirmar", "Contacto a confirmar")}`;
    const n = cat.opcoes.length;
    return `
      <article class="card fisc-card" style="--c:var(--${cat.cor});--on-c:${ON_DARK.has(cat.cor) ? "var(--ink)" : "#fff"};animation-delay:${Math.min(i, 8) * 35}ms">
        <div class="fisc-card-art" aria-hidden="true">
          ${cat.arte ? `<img src="assets/marca/${cat.arte}.svg" alt="" />` : ""}
          <span class="fisc-card-ico">${icon(cat.icone)}</span>
        </div>
        <div class="card-body">
          <h3>${esc(L(cat.titulo))}</h3>
          <p class="card-org">${esc(setorNome(org))}</p>
          <p class="fisc-card-contact ${dest ? "ok" : ""}">${contact}</p>
        </div>
        <div class="card-actions">
          <button class="btn btn-call fisc-card-go" type="button" data-fisc-open="${cat.id}" aria-haspopup="dialog">
            ${t("Ver opções", "Ver opciones")}<span class="fisc-card-n">${n}</span>${icon("arrow")}
          </button>
        </div>
      </article>`;
  }

  function cards(l) {
    lang = l === "es" ? "es" : "pt";
    return `
      <div class="fisc-intro">
        <div class="fisc-intro-copy">
          <p class="fisc-kicker">${t("Fiscalização de Praias · Porto Belo – SC", "Fiscalización de Playas · Porto Belo – SC")}</p>
          <h3 id="fiscIntroTitle" tabindex="-1">${t("O que está acontecendo?", "¿Qué está pasando?")}</h3>
          <p>${t("Escolha o assunto, marque o tipo de ocorrência e prepare a mensagem para a fiscalização.", "Elige el tema, marca el tipo de situación y prepara el mensaje para la fiscalización.")}</p>
        </div>
        ${sosMini()}
      </div>
      ${cats.map(cardHTML).join("")}`;
  }

  // Atalhos do bloco ABRIR CHAMADO e da faixa na lista de contatos.
  const ATALHOS = [
    ["som", "Som alto", "Música alta"],
    ["fogo", "Churrasco", "Parrilla"],
    ["comercio", "Comércio", "Comercio"],
    ["veiculos", "Veículos", "Vehículos"],
  ];
  function atalhos() {
    return ATALHOS.map(([id, pt, es]) => {
      const cat = catById(id);
      return cat ? `<button type="button" class="fisc-quick-btn" data-fisc-open="${id}" aria-haspopup="dialog">${icon(cat.icone)}<span>${t(pt, es)}</span></button>` : "";
    }).join("") + `<button type="button" class="fisc-quick-btn fisc-quick-more" data-fisc-go>${t(`Mais ${optCount - ATALHOS.length}`, `${optCount - ATALHOS.length} más`)}${icon("arrow")}</button>`;
  }
  function renderAtalhos() {
    const box = $("#fiscQuick");
    if (box) box.innerHTML = atalhos();
  }
  function banner(l) {
    lang = l === "es" ? "es" : "pt";
    return `
      <article class="fisc-banner">
        <div class="fisc-banner-copy">
          <p class="fisc-kicker">${icon("megaphone")}${t("Fiscalização de Praias", "Fiscalización de Playas")}</p>
          <h3>${t("Viu algo irregular na praia?", "¿Viste algo irregular en la playa?")}</h3>
          <p>${t("Som alto, churrasco, comércio, veículos, lixo e outras situações. Prepare o aviso e envie pelo WhatsApp.", "Música alta, parrillas, comercio, vehículos, basura y otras situaciones. Prepara el aviso y envíalo por WhatsApp.")}</p>
        </div>
        <button type="button" class="fisc-cta-btn" data-fisc-go>${t("ABRIR CHAMADO", "ABRIR SOLICITUD")}${icon("arrow")}</button>
      </article>`;
  }

  // Interface usada pelo app.js para o filtro "Fiscalização".
  window.PB_FISC = {
    id: "fiscalizacao",
    count: optCount,
    chipName: (l) => (l === "es" ? "Fiscalización" : "Fiscalização"),
    countText: (l) => (l === "es" ? `${optCount} tipos de situación` : `${optCount} tipos de ocorrência`),
    cards,
    banner,
  };

  /* =========================================================
     ESTADO DO CHAMADO (fica no aparelho enquanto a página estiver aberta)
     ========================================================= */
  function nowLocal() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
  }
  const S = {
    cat: null, opcao: null, praia: "", local: "", ref: "", obs: "", quando: "",
    lat: null, lon: null, acc: null, origem: "", locMsg: "", mapa: false,
    fotos: [], step: "form", msg: "", erro: "",
  };

  /* Dados estruturados do chamado: base para integrações futuras. */
  function chamado() {
    const cat = catById(S.cat);
    const op = cat?.opcoes.find((o) => o.id === S.opcao) || null;
    const praia = praiaById(S.praia);
    return {
      categoria: cat ? { id: cat.id, titulo: cat.titulo[0] } : null,
      ocorrencia: op ? { id: op.id, nome: op.nome[0], regra: op.regra } : null,
      setorSugerido: cat ? (op?.setor || cat.setor) : null,
      praia: praia ? praia.nome : S.praia === "outro" ? "Outro local" : "",
      local: S.local.trim(),
      referencia: S.ref.trim(),
      observacoes: S.obs.trim(),
      quando: S.quando || nowLocal(),
      localizacao: S.lat != null ? { lat: S.lat, lon: S.lon, precisao: S.acc, origem: S.origem } : null,
      fotos: S.fotos.length,
      idioma: lang,
    };
  }

  const end = (s) => (/[.!?…)]$/.test(s) ? s : s + ".");
  const mapsLink = (lat, lon) => `https://www.google.com/maps?q=${lat.toFixed(6)},${lon.toFixed(6)}`;

  // A mensagem sai sempre em português: quem lê é a fiscalização municipal.
  function mensagem() {
    const c = chamado();
    const cat = catById(S.cat);
    const op = cat.opcoes.find((o) => o.id === S.opcao);
    const dest = destino(cat, op);
    const ocorr = op.regra === "outra" && /^outra/.test(op.id) && op.id === "outra" ? `Outra ocorrência (${cat.titulo[0]})` : op.nome[0];
    const [data, hora] = c.quando.split("T");
    const [y, m, d] = data.split("-");
    const [hh, mm] = hora.split(":");
    const linhas = [
      `Olá, ${dest ? dest.nome : "Fiscalização de Praias"} de Porto Belo.`,
      "",
      "Gostaria de comunicar uma possível irregularidade na orla do município.",
      "",
      `Ocorrência: ${end(ocorr)}`,
    ];
    if (c.praia) linhas.push(`Praia: ${end(c.praia)}`);
    if (c.local) linhas.push(`Local: ${end(c.local)}`);
    if (c.referencia) linhas.push(`Referência: ${end(c.referencia)}`);
    linhas.push(`Data: ${d}/${m}/${y}.`, `Horário: ${hh}h${mm}.`);
    if (c.observacoes) linhas.push(`Observações: ${end(c.observacoes)}`);
    if (c.localizacao) linhas.push(`Localização: ${mapsLink(c.localizacao.lat, c.localizacao.lon)}`);
    if (c.fotos) linhas.push(`Fotos: ${c.fotos} (envio a seguir).`);
    linhas.push("", "Solicito, por gentileza, a verificação da ocorrência.", "", "Mensagem preparada pelo Painel Porto Belo.");
    return linhas.join("\n");
  }

  /* =========================================================
     JANELA (bottom sheet)
     ========================================================= */
  const sheet = $("#fiscSheet");
  const content = $("#fiscSheetContent");
  let lastFocus = null;

  function regraHTML(op) {
    if (!op) return "";
    const r = R.regras[op.regra];
    if (!r) return "";
    const tipo = R.tipos[r.tipo] || R.tipos.orientacao;
    const normas = (r.normas || []).map(([id, ref]) => {
      const n = R.normas[id];
      return n ? `<li><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(t(n.nome, n.nomeES || n.nome))}${ref ? `, ${esc(ref)}` : ""} ${icon("ext")}</a></li>` : "";
    }).join("");
    const pen = r.penalidade && R.penalidades[r.penalidade];
    return `
      <div class="fisc-rule" data-tipo="${r.tipo}">
        <span class="fisc-rule-tag">${esc(L(tipo))}</span>
        <p>${esc(L(r.texto))}</p>
        ${pen ? `<p class="fisc-rule-pen">${esc(L(pen))}</p>` : ""}
        ${normas ? `
          <button type="button" class="fisc-law-btn" data-law-toggle aria-expanded="false">${icon("rules")}${t("Consultar legislação", "Consultar legislación")}</button>
          <div class="fisc-law" hidden>
            <ul>${normas}</ul>
            <p>${esc(t(R.fonte.titulo, R.fonte.tituloES))}. ${t("Confira sempre o texto oficial.", "Consulta siempre el texto oficial.")}</p>
          </div>` : ""}
      </div>
      ${r.urgente ? `<div class="fisc-urgent" role="note">${icon("lifebuoy")}<p>${t("Há risco imediato para alguém? Não espere a fiscalização: use o SOS ou ligue 185 (Salvamar) se for no mar.", "¿Hay riesgo inmediato para alguien? No esperes a la fiscalización: usa el SOS o llama al 185 (Salvamar) si es en el mar.")}</p><button type="button" class="fisc-sos-btn" data-sos>SOS</button></div>` : ""}`;
  }

  function fotosHTML() {
    return S.fotos.map((f, i) => `
      <li><img src="${f.url}" alt="${t("Foto", "Foto")} ${i + 1}" /><button type="button" data-foto-remove="${i}" aria-label="${t("Remover foto", "Quitar foto")} ${i + 1}">${icon("x")}</button></li>`).join("");
  }

  function locHTML() {
    const has = S.lat != null;
    return `
      <div class="fisc-loc-actions">
        <button type="button" class="btn fisc-btn-soft" data-gps>${icon("locate")}${t("Usar minha localização atual", "Usar mi ubicación actual")}</button>
        ${has ? "" : `<button type="button" class="btn fisc-btn-soft" data-map-open>${icon("pin")}${t("Marcar no mapa", "Marcar en el mapa")}</button>`}
      </div>
      ${S.locMsg ? `<p class="fisc-loc-msg" role="status">${esc(S.locMsg)}</p>` : ""}
      ${has ? `
        <div class="fisc-map" id="fiscMap" role="application" aria-label="${t("Mapa: toque ou arraste o alfinete para ajustar o local", "Mapa: toca o arrastra el alfiler para ajustar el lugar")}"></div>
        <p class="fisc-coords">${icon("pin")}<span>${S.lat.toFixed(5)}, ${S.lon.toFixed(5)}${S.acc ? ` · ± ${Math.round(S.acc)} m` : ""}</span>
          <button type="button" class="fisc-link-btn" data-loc-clear>${t("Remover", "Quitar")}</button></p>
        <p class="fisc-hint">${t("Toque no mapa ou arraste o alfinete para ajustar o ponto.", "Toca el mapa o arrastra el alfiler para ajustar el punto.")}</p>` : ""}
      <p class="fisc-hint">${t("Opcional. O mapa é do OpenStreetMap, que recebe a região aproximada. O ponto exato só segue na mensagem, quando você abre o WhatsApp.", "Opcional. El mapa es de OpenStreetMap, que recibe la región aproximada. El punto exacto solo va en el mensaje, cuando abres WhatsApp.")}</p>`;
  }

  function formHTML(cat) {
    const op = cat.opcoes.find((o) => o.id === S.opcao);
    const praias = R.praias.map((p) => `<option value="${p.id}" ${S.praia === p.id ? "selected" : ""}>${esc(p.nome)}</option>`).join("");
    return `
      <form class="fisc-form" id="fiscForm" novalidate>
        <fieldset class="fisc-opts">
          <legend>${t("Selecione o tipo de ocorrência", "Selecciona el tipo de situación")}</legend>
          ${cat.opcoes.map((o) => `
            <label class="fisc-opt">
              <input type="radio" name="opcao" value="${o.id}" ${S.opcao === o.id ? "checked" : ""} />
              <span>${esc(L(o.nome))}</span>${icon("check", "ico fisc-opt-check")}
            </label>`).join("")}
        </fieldset>
        <p class="fisc-error" id="fiscErrOpt" ${S.erro === "opcao" ? "" : "hidden"} role="alert">${t("Escolha o tipo de ocorrência.", "Elige el tipo de situación.")}</p>
        <div id="fiscRule" aria-live="polite">${regraHTML(op)}</div>

        <div class="fisc-field">
          <label for="fPraia">${t("Praia da ocorrência", "Playa de la situación")}</label>
          <select id="fPraia" name="praia">
            <option value="">${t("Selecione a praia", "Selecciona la playa")}</option>
            ${praias}
            <option value="outro" ${S.praia === "outro" ? "selected" : ""}>${t("Outro local", "Otro lugar")}</option>
          </select>
        </div>
        <div class="fisc-field">
          <label for="fLocal">${t("Local da ocorrência", "Lugar de la situación")}</label>
          <input id="fLocal" name="local" type="text" autocomplete="off" maxlength="160" value="${esc(S.local)}" placeholder="${t("Ex. Av. Senador Atílio Fontana", "Ej. Av. Senador Atílio Fontana")}" />
        </div>
        <div class="fisc-field">
          <label for="fRef">${t("Rua ou ponto de referência", "Calle o punto de referencia")}</label>
          <input id="fRef" name="ref" type="text" autocomplete="off" maxlength="160" value="${esc(S.ref)}" placeholder="${t("Ex. Em frente ao posto de guarda-vidas", "Ej. Frente al puesto de guardavidas")}" />
        </div>
        <p class="fisc-error" id="fiscErrLocal" ${S.erro === "local" ? "" : "hidden"} role="alert">${t("Informe a praia, o local ou a localização no mapa.", "Indica la playa, el lugar o la ubicación en el mapa.")}</p>
        <div class="fisc-field">
          <label for="fObs">${t("Observações adicionais", "Observaciones adicionales")}</label>
          <textarea id="fObs" name="obs" rows="3" maxlength="600" placeholder="${t("Descreva brevemente o ocorrido, sem dados pessoais desnecessários", "Describe brevemente lo ocurrido, sin datos personales innecesarios")}">${esc(S.obs)}</textarea>
        </div>
        <div class="fisc-field">
          <label for="fQuando">${t("Data e hora", "Fecha y hora")}</label>
          <input id="fQuando" name="quando" type="datetime-local" value="${esc(S.quando)}" />
        </div>

        <div class="fisc-field">
          <span class="fisc-label">${t("Foto (opcional)", "Foto (opcional)")}</span>
          <div class="fisc-photo-actions">
            <label class="btn fisc-btn-soft">${icon("camera")}${t("Tirar foto", "Sacar foto")}<input type="file" accept="image/*" capture="environment" data-foto hidden /></label>
            <label class="btn fisc-btn-soft">${icon("image")}${t("Escolher da galeria", "Elegir de la galería")}<input type="file" accept="image/*" multiple data-foto hidden /></label>
          </div>
          <ul class="fisc-photos" id="fiscPhotos">${fotosHTML()}</ul>
          <p class="fisc-hint">${t("As fotos ficam só no seu celular. Anexe-as manualmente na conversa do WhatsApp.", "Las fotos quedan solo en tu teléfono. Adjúntalas a mano en la conversación de WhatsApp.")}</p>
        </div>

        <div class="fisc-field">
          <span class="fisc-label">${t("Localização", "Ubicación")}</span>
          <div id="fiscLoc">${locHTML()}</div>
        </div>

        <button type="submit" class="fisc-prepare">${icon("chat")}${t("PREPARAR MENSAGEM", "PREPARAR MENSAJE")}</button>
      </form>`;
  }

  function previewHTML(cat) {
    const op = cat.opcoes.find((o) => o.id === S.opcao);
    const zap = destino(cat, op, "whatsapp");
    const tel = destino(cat, op, "telefone");
    const href = `https://wa.me/${zap ? zap.whatsapp.replace(/\D/g, "") : ""}?text=${encodeURIComponent(S.msg)}`;
    return `
      <div class="fisc-preview">
        <p class="fisc-preview-status">${icon("info")}<span>${t("A mensagem ainda não foi enviada. Confira e toque em enviar no WhatsApp.", "El mensaje todavía no se envió. Revísalo y toca enviar en WhatsApp.")}</span></p>
        <p class="fisc-dest">${zap
          ? `${icon("whats")}<span>${t("Destino:", "Destino:")} <b>${esc(setorNome(zap))}</b> · WhatsApp ${esc(telFmt(zap.whatsapp))}</span>`
          : `${icon("info")}<span>${t("O WhatsApp oficial da fiscalização ainda não foi cadastrado neste painel. O WhatsApp vai abrir para você escolher o contato.", "El WhatsApp oficial de la fiscalización todavía no está cargado en este panel. WhatsApp se abrirá para que elijas el contacto.")}</span>`}</p>
        <a class="btn fisc-btn-whats" id="fiscZap" href="${esc(href)}" target="_blank" rel="noopener">${icon("whats")}${t("Abrir WhatsApp com mensagem", "Abrir WhatsApp con el mensaje")}</a>
        ${S.fotos.length ? `<p class="fisc-photo-note">${icon("camera")}<span>${t(`Você escolheu ${S.fotos.length} foto(s). Elas não vão junto: anexe-as manualmente na conversa do WhatsApp.`, `Elegiste ${S.fotos.length} foto(s). No se envían junto: adjúntalas a mano en la conversación de WhatsApp.`)}</span></p>` : ""}
        <label class="fisc-label" for="fMsg">${t("Prévia da mensagem (você pode editar)", "Vista previa del mensaje (puedes editarlo)")}</label>
        <textarea id="fMsg" class="fisc-msg" rows="14" spellcheck="true">${esc(S.msg)}</textarea>
        ${lang === "es" ? `<p class="fisc-hint">El mensaje se prepara en portugués para la fiscalización municipal.</p>` : ""}
        <div class="fisc-preview-actions">
          <button type="button" class="btn btn-ghost" data-copy-msg>${icon("copy")}${t("Copiar mensagem", "Copiar mensaje")}</button>
          <button type="button" class="btn btn-ghost" data-edit>${icon("edit")}${t("Editar informações", "Editar información")}</button>
          ${tel
            ? `<a class="btn btn-ghost" href="tel:${esc(tel.telefone.replace(/\D/g, ""))}">${icon("phone")}${t("Ligar para", "Llamar a")} ${esc(setorNome(tel))}</a>`
            : `<button type="button" class="btn btn-ghost" disabled aria-describedby="fiscTelInfo">${icon("phone")}${t("Ligar para fiscalização", "Llamar a la fiscalización")}</button>
               <p class="fisc-hint fisc-tel-info" id="fiscTelInfo">${t("Telefone da fiscalização ainda não cadastrado.", "Teléfono de la fiscalización todavía no cargado.")}</p>`}
        </div>
      </div>`;
  }

  function render() {
    const cat = catById(S.cat);
    if (!cat) return;
    const dest = destino(cat);
    const org = dest || sugerido(cat);
    destroyMap();
    content.innerHTML = `
      <div class="fisc-sheet-head" style="--c:var(--${cat.cor});--on-c:${ON_DARK.has(cat.cor) ? "var(--ink)" : "#fff"}">
        <p class="fisc-kicker">${t("Comunicar possível irregularidade", "Comunicar posible irregularidad")}</p>
        <h2 id="fiscSheetTitle">${esc(L(cat.titulo))}</h2>
        <p class="fisc-sheet-org">${t("Fiscalização de Praias", "Fiscalización de Playas")} · Porto Belo – SC<br />
          <span>${t("Encaminhamento:", "Derivación:")} ${esc(setorNome(org))} — ${dest ? (dest.whatsapp ? t("WhatsApp confirmado", "WhatsApp confirmado") : t("telefone confirmado", "teléfono confirmado")) : t("contato a confirmar", "contacto a confirmar")}</span></p>
      </div>
      ${S.step === "preview" ? previewHTML(cat) : formHTML(cat) + sosMini()}`;
    if (S.step === "form" && S.lat != null) showMap();
  }

  function open(catId) {
    const cat = catById(catId);
    if (!cat) return;
    if (S.cat !== catId) { S.cat = catId; S.opcao = null; }
    S.step = "form";
    S.erro = "";
    if (!S.quando) S.quando = nowLocal();
    if (!sheet.open) lastFocus = document.activeElement;
    render();
    if (!sheet.open) sheet.showModal();
    $(".fisc-sheet-card", sheet).scrollTop = 0;
    $("#fiscSheetClose").focus({ preventScroll: true });
  }
  function close() { sheet.close(); }

  sheet.addEventListener("close", () => {
    destroyMap();
    if (location.hash.startsWith("#f=")) history.replaceState(null, "", location.pathname + location.search);
    lastFocus?.focus?.({ preventScroll: true });
  });
  sheet.addEventListener("click", (e) => { if (e.target === sheet) close(); });
  $("#fiscSheetClose").addEventListener("click", close);

  /* ---------- Campos ---------- */
  sheet.addEventListener("input", (e) => {
    const el = e.target;
    if (el.name === "local") S.local = el.value;
    else if (el.name === "ref") S.ref = el.value;
    else if (el.name === "obs") S.obs = el.value;
    else if (el.name === "quando") S.quando = el.value || nowLocal();
    else if (el.id === "fMsg") {
      S.msg = el.value;
      const a = $("#fiscZap");
      if (a) a.href = a.href.replace(/\?text=.*$/, "?text=" + encodeURIComponent(S.msg));
    }
    if (S.erro === "local" && (S.local.trim() || S.ref.trim())) { S.erro = ""; $("#fiscErrLocal").hidden = true; }
  });
  sheet.addEventListener("change", (e) => {
    const el = e.target;
    if (el.name === "opcao") {
      S.opcao = el.value;
      S.erro = S.erro === "opcao" ? "" : S.erro;
      $("#fiscErrOpt").hidden = true;
      $("#fiscRule").innerHTML = regraHTML(catById(S.cat).opcoes.find((o) => o.id === S.opcao));
    } else if (el.name === "praia") {
      S.praia = el.value;
      if (S.erro === "local") { S.erro = ""; $("#fiscErrLocal").hidden = true; }
    } else if (el.matches("[data-foto]")) {
      addFotos(el.files);
      el.value = "";
    }
  });

  function addFotos(files) {
    const list = [...(files || [])].filter((f) => f.type.startsWith("image/"));
    for (const file of list) {
      if (S.fotos.length >= MAX_FOTOS) { toast(t(`Até ${MAX_FOTOS} fotos`, `Hasta ${MAX_FOTOS} fotos`)); break; }
      S.fotos.push({ file, url: URL.createObjectURL(file) });
    }
    const ul = $("#fiscPhotos");
    if (ul) ul.innerHTML = fotosHTML();
  }

  /* ---------- Localização ---------- */
  function setLoc(lat, lon, origem, acc = null) {
    S.lat = lat; S.lon = lon; S.origem = origem; S.acc = acc;
    const p = $(".fisc-coords span", sheet);
    if (p) p.textContent = `${lat.toFixed(5)}, ${lon.toFixed(5)}${acc ? ` · ± ${Math.round(acc)} m` : ""}`;
  }
  function renderLoc() {
    const box = $("#fiscLoc");
    if (!box) return;
    destroyMap();
    box.innerHTML = locHTML();
    if (S.lat != null) showMap();
  }
  function gps() {
    if (!("geolocation" in navigator) || !window.isSecureContext) {
      S.locMsg = t("Este navegador não liberou a localização. Marque o ponto no mapa ou descreva o local acima.", "Este navegador no permite la ubicación. Marca el punto en el mapa o describe el lugar arriba.");
      renderLoc();
      return;
    }
    S.locMsg = t("Buscando sua localização…", "Buscando tu ubicación…");
    renderLoc();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        S.locMsg = "";
        setLoc(pos.coords.latitude, pos.coords.longitude, "gps", pos.coords.accuracy);
        renderLoc();
      },
      (err) => {
        S.locMsg = err.code === 1
          ? t("Você não autorizou a localização. Sem problema: marque o ponto no mapa ou descreva o local acima.", "No autorizaste la ubicación. No hay problema: marca el punto en el mapa o describe el lugar arriba.")
          : t("Não foi possível obter a localização agora. Marque o ponto no mapa ou descreva o local acima.", "No fue posible obtener la ubicación ahora. Marca el punto en el mapa o describe el lugar arriba.");
        renderLoc();
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  }
  function mapOpen() {
    const p = praiaById(S.praia);
    const c = p || D.coords || { lat: -27.158, lon: -48.553 };
    S.locMsg = "";
    setLoc(c.lat, c.lon ?? c.lng, "mapa");
    renderLoc();
  }

  let leafletP = null, map = null, marker = null;
  function loadLeaflet() {
    if (window.L?.map) return Promise.resolve(window.L);
    if (!leafletP) {
      leafletP = new Promise((resolve, reject) => {
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = "vendor/leaflet/leaflet.css";
        document.head.append(css);
        const js = document.createElement("script");
        js.src = "vendor/leaflet/leaflet.js";
        js.onload = () => resolve(window.L);
        js.onerror = () => { leafletP = null; reject(new Error("leaflet")); };
        document.head.append(js);
      });
    }
    return leafletP;
  }
  function destroyMap() {
    if (map) { map.remove(); map = null; marker = null; }
  }
  async function showMap() {
    const box = $("#fiscMap");
    if (!box || S.lat == null) return;
    let Lf;
    try { Lf = await loadLeaflet(); } catch {
      box.classList.add("off");
      box.textContent = t("Mapa indisponível sem internet. A localização marcada continua valendo.", "Mapa no disponible sin internet. La ubicación marcada sigue siendo válida.");
      return;
    }
    if (!box.isConnected || map) return;
    map = Lf.map(box, { zoomControl: true, attributionControl: true, tap: true }).setView([S.lat, S.lon], 17);
    Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    marker = Lf.marker([S.lat, S.lon], {
      draggable: true, keyboard: true, title: t("Local da ocorrência", "Lugar de la situación"),
      icon: Lf.divIcon({ className: "fisc-pin", html: "<span></span>", iconSize: [30, 40], iconAnchor: [15, 38] }),
    }).addTo(map);
    marker.on("dragend", () => { const p = marker.getLatLng(); setLoc(p.lat, p.lng, "ajuste"); });
    map.on("click", (e) => { marker.setLatLng(e.latlng); setLoc(e.latlng.lat, e.latlng.lng, "ajuste"); });
    setTimeout(() => map?.invalidateSize(), 60);
    setTimeout(() => map?.invalidateSize(), 400);
  }

  /* ---------- Ações ---------- */
  function prepare() {
    const cat = catById(S.cat);
    if (!S.opcao) {
      S.erro = "opcao";
      $("#fiscErrOpt").hidden = false;
      $(".fisc-opts").scrollIntoView({ block: "center", behavior: "smooth" });
      $(".fisc-opts input").focus({ preventScroll: true });
      return;
    }
    if (!S.praia && !S.local.trim() && !S.ref.trim() && S.lat == null) {
      S.erro = "local";
      $("#fiscErrLocal").hidden = false;
      $("#fPraia").scrollIntoView({ block: "center", behavior: "smooth" });
      $("#fPraia").focus({ preventScroll: true });
      return;
    }
    if (!cat) return;
    S.erro = "";
    S.msg = mensagem();
    S.step = "preview";
    render();
    $(".fisc-sheet-card", sheet).scrollTop = 0;
    $("#fiscZap")?.focus({ preventScroll: true });
  }

  const toastEl = $("#toast");
  let toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }
  async function copyMsg() {
    const text = $("#fMsg")?.value || S.msg;
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement("textarea"); ta.value = text; sheet.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    toast(t("Mensagem copiada", "Mensaje copiado"));
  }

  sheet.addEventListener("submit", (e) => { e.preventDefault(); prepare(); });
  sheet.addEventListener("click", (e) => {
    const b = e.target.closest("button, a");
    if (!b) return;
    if (b.matches("[data-gps]")) gps();
    else if (b.matches("[data-map-open]")) mapOpen();
    else if (b.matches("[data-loc-clear]")) { S.lat = S.lon = S.acc = null; S.origem = ""; renderLoc(); }
    else if (b.dataset.fotoRemove != null) {
      const [f] = S.fotos.splice(+b.dataset.fotoRemove, 1);
      if (f) URL.revokeObjectURL(f.url);
      $("#fiscPhotos").innerHTML = fotosHTML();
    }
    else if (b.matches("[data-law-toggle]")) {
      const box = b.nextElementSibling;
      box.hidden = !box.hidden;
      b.setAttribute("aria-expanded", String(!box.hidden));
    }
    else if (b.matches("[data-copy-msg]")) copyMsg();
    else if (b.matches("[data-edit]")) {
      S.step = "form";
      render();
      $(".fisc-sheet-card", sheet).scrollTop = 0;
      $(".fisc-opts input:checked")?.focus({ preventScroll: true });
    }
    else if (b.id === "fiscZap") toast(t("Confira a mensagem e toque em enviar no WhatsApp.", "Revisa el mensaje y toca enviar en WhatsApp."));
  });

  /* =========================================================
     ENTRADAS: filtro, botão ABRIR CHAMADO, menu e links diretos
     ========================================================= */
  function goFisc(focus = true) {
    const chip = $('.chip[data-cat="fiscalizacao"]');
    if (chip && chip.getAttribute("aria-pressed") !== "true") chip.click();
    if (focus) $("#fiscIntroTitle")?.focus({ preventScroll: true });
    ($("#chips") || $("#contatos"))?.scrollIntoView({ block: "start" });
  }
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-fisc-go]");
    if (go) {
      e.preventDefault();
      history.replaceState(null, "", "#fiscalizacao");
      goFisc();
      return;
    }
    const openBtn = e.target.closest("[data-fisc-open]");
    if (openBtn) {
      e.preventDefault();
      open(openBtn.dataset.fiscOpen);
    }
  });
  function fromHash() {
    const h = location.hash;
    if (h === "#fiscalizacao") goFisc(false);
    const m = h.match(/^#f=([\w-]+)/);
    if (m && catById(m[1])) { goFisc(false); open(m[1]); }
  }
  renderAtalhos();
  window.addEventListener("hashchange", fromHash);
  document.addEventListener("DOMContentLoaded", fromHash);

  // Troca de idioma: o app.js já redesenhou a grade; aqui só a janela aberta.
  document.addEventListener("pb:lang", (e) => {
    lang = e.detail === "es" ? "es" : "pt";
    renderAtalhos();
    if (sheet.open) render();
  });
})();
