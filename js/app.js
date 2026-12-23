/* Painel Porto Belo — lógica da página (sem dependências) */
(() => {
  "use strict";
  const D = window.PB;
  const ES = window.PB_ES || { categorias: {}, servicos: {}, sos: {}, praias: {} };
  let lang = "pt";
  try { if (localStorage.getItem("pb_lang") === "es") lang = "es"; } catch {}
  const t = (pt, es) => lang === "es" ? es : pt;
  const TZ = "America/Sao_Paulo";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const icon = (id, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const pad = (n) => String(n).padStart(2, "0");

  const servicos = D.servicos.filter((s) => s.ativo && s.tel);
  // Filtro extra "Fiscalização" (js/fiscalizacao.js). Sem ele, o painel funciona como antes.
  const FISC = window.PB_FISC || null;
  const categoryName = (id) => {
    const name = D.categorias.find((c) => c.id === id)?.nome || "";
    return t(name, ES.categorias[id] || name);
  };
  function service(s) {
    const translated = ES.servicos[s.id];
    return lang === "es" && translated ? { ...s, ...translated } : s;
  }
  function emergencyNumbers() {
    return D.sos.map((s) => {
      const [nome, sub, curto] = ES.sos[s.tel] || [];
      return lang === "es" && nome ? { ...s, nome, sub, curto } : s;
    });
  }
  const telFmt = (s) => s.telFormatado || s.tel;

  /* ---------- Hora local de Porto Belo (independe do fuso do aparelho) ---------- */
  const partsFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  function spNow() {
    const p = Object.fromEntries(partsFmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    const h = +p.hour, m = +p.minute, s = +p.second;
    return { y: +p.year, mo: +p.month, d: +p.day, h, m, s, mins: h * 60 + m + s / 60, dateKey: `${p.year}-${p.month}-${p.day}`, hourKey: `${p.year}-${p.month}-${p.day}T${pad(h)}:00` };
  }

  /* ---------- Cálculo astronômico do nascer/pôr do sol (NOAA simplificado) ---------- */
  function sunTimes(date, lat, lon) {
    const rad = Math.PI / 180;
    const start = Date.UTC(date.y, 0, 0);
    const doy = Math.floor((Date.UTC(date.y, date.mo - 1, date.d) - start) / 864e5);
    const g = (2 * Math.PI / 365) * (doy - 1);
    const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
    const offset = -180; // UTC-3, em minutos (Brasil sem horário de verão)
    return { rise: 720 - 4 * (lon + ha) - eqt + offset, set: 720 - 4 * (lon - ha) - eqt + offset };
  }
  const minsToHHMM = (m) => { m = ((m % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(Math.floor(m % 60))}`; };
  const isoToMins = (iso) => { const t = iso.split("T")[1]; const [h, m] = t.split(":"); return +h * 60 + +m; };

  /* =========================================================
     ESTADO
     ========================================================= */
  const state = { cat: "todos", q: "", wx: null, sun: null };

  /* =========================================================
     CÉU DINÂMICO
     ========================================================= */
  const hero = $(".hero");
  const PHASE_COLOR = { day: "#FFCB04", dawn: "#00BFD7", sunset: "#F15A30", night: "#0072BC" };

  function updateSky() {
    const now = spNow();
    const sun = state.sun || sunTimes(now, D.coords.lat, D.coords.lon);
    const t = now.mins;
    let phase;
    if (t < sun.rise - 40 || t > sun.set + 35) phase = "night";
    else if (t < sun.rise + 60) phase = "dawn";
    else if (t > sun.set - 80) phase = "sunset";
    else phase = "day";
    if (hero.dataset.phase !== phase) hero.dataset.phase = phase;
    $('meta[name="theme-color"]').content = PHASE_COLOR[phase];
    const isSun = t >= sun.rise && t <= sun.set;
    $("#nowIcon use").setAttribute("href", state.wx ? wxIcon(state.wx.current.weather_code, state.wx.current.is_day) : isSun ? "#i-sun" : "#i-moon");
  }

  /* =========================================================
     DISCAGEM RÁPIDA
     ========================================================= */
  const beachCases = [
    ["bombeiros", "Afogamento", "Ahogamiento"],
    ["crianca", "Criança perdida", "Menor perdido"],
    ["aguaviva", "Água-viva", "Medusas"],
    ["samu", "Insolação", "Insolación"],
    ["salvamar", "Barco em perigo", "Barco en peligro"],
    ["pmp", "Animal marinho", "Animal marino"],
  ];
  function beachButtons() {
    return beachCases.map(([id, pt, es]) => {
      const s = servicos.find((item) => item.id === id);
      if (!s) return "";
      return `<button type="button" class="quick-btn" data-open="${id}" aria-haspopup="dialog">
        <span>${icon(s.icone)}</span>${t(pt, es)}
      </button>`;
    }).join("");
  }
  function renderSOS() {
    const numbers = emergencyNumbers();
    $(".dock").innerHTML = numbers.map((s) => `
      <a href="tel:${s.tel}" class="dock-btn" aria-label="${t("Ligar", "Llamar al")} ${s.tel}, ${esc(s.nome)}">
        <span>${icon(s.icone)}${s.tel}</span><small>${esc(s.curto)}</small>
      </a>`).join("");
    $("#beachSOS").innerHTML = beachButtons();
    $("#sosRow").innerHTML = numbers.map((s) => `
      <a class="sos-card" href="tel:${s.tel}" aria-label="${t("Ligar", "Llamar al")} ${s.tel}, ${esc(s.nome)}">
        <span class="sos-badge">${icon(s.icone)}</span>
        <span class="sos-num">${s.tel}</span>
        <span class="sos-name">${esc(s.nome)}</span>
      </a>`).join("");
  }

  /* =========================================================
     BUSCA
     ========================================================= */
  const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, " ");
  const STOP = new Set(("a o e as os de da do das dos na no nas nos em um uma uns umas com para pra pro que meu minha tem ta esta estou aqui ai la por favor tipo quero preciso precisa ligar numero telefone contato sem nao " +
    "el la los las lo en un una unos unas con mi mis al del estoy ayuda por favor quiero necesito llamar telefono contacto sin se").split(" "));
  const index = servicos.map((s) => {
    const es = ES.servicos[s.id] || {};
    return {
      s,
      title: norm([s.nome, es.nome].join(" ")),
      org: norm([s.orgao, es.orgao].join(" ")),
      kw: norm([s.keywords, es.keywords, ...(s.quando || []), ...(es.quando || [])].join(" ")),
      cat: norm([D.categorias.find((c) => c.id === s.categoria)?.nome, ES.categorias[s.categoria]].join(" ")),
      tel: s.tel,
    };
  });

  // Expressões completas têm precedência sobre palavras isoladas, inclusive na busca por voz.
  const generalHelp = /^(socorro|ajuda|ayuda|emergencia|urgente|sos|auxilio|preciso de ajuda|necesito ayuda)$/;
  function priority(q) {
    const text = norm(q).replace(/\s+/g, " ").trim();
    if (/\b((nao|no) (esta |ta |consegue |puede )?respira\w*|parou de respirar|dejo de respirar|engasg\w*|atragant\w*|sem ar|falta de (ar|aire)|dor no peito|dolor de pecho|inconsciente|convuls\w*|infarto|desmai\w*|desmay\w*)\b/.test(text)) return ["samu"];
    if (/\b(afog\w*|ahog\w*|correnteza|corrente de retorno|corriente de retorno|arrastad[oa] pelo mar)\b/.test(text)) return ["bombeiros"];
    if (/\b(agua ?viva\w*|medusas?|caravelas?|carabelas?)\b/.test(text)) return ["aguaviva", "samu"];
    if (/\b(sem agua|sin agua|falta de agua|acabou a agua|corte de agua)\b/.test(text)) return ["agua"];
    if (/\b(sem (luz|energia)|sin (luz|energia)|corte de luz)\b/.test(text)) return ["celesc"];
    if (/\b(crianca|filh[oa]|nin[ao]|hij[oa]|nen[ae]|menor)\b/.test(text) &&
        /\b(perdi\w*|sumiu|desaparec\w*|achei|encontrei|encontre|extravi\w*|nao acho|no encuentro|se perdio)\b/.test(text)) return ["crianca"];
    if (/\b(roubaram|robaron|assalto|asalto)\b/.test(text)) return ["pm"];
    if (/\b(perdi|extravi[eé])\b/.test(text) && /\b(carteira|billetera|celular|documentos?|passaporte|pasaporte)\b/.test(text)) return ["pc"];
    if (generalHelp.test(text)) return ["bombeiros", "samu", "pm", "salvamar"];
    return [];
  }

  function tokens(q) {
    return norm(q).split(/\s+/).filter((t) => t && (t.length > 1 || /\d/.test(t)) && !STOP.has(t));
  }
  function hit(hay, tok) {
    const words = hay.split(/\s+/);
    if (words.some((w) => w === tok)) return 1;
    if (words.some((w) => w.startsWith(tok))) return 0.85;
    return 0;
  }
  function score(entry, toks) {
    let total = 0, matched = 0;
    for (const t of toks) {
      let best = 0;
      if (/^\d+$/.test(t) && entry.tel.includes(t)) best = 8;
      best = Math.max(best, hit(entry.title, t) * 6, hit(entry.kw, t) * 4, hit(entry.org, t) * 3, hit(entry.cat, t) * 2);
      if (best > 0) matched++;
      total += best;
    }
    if (!matched) return 0;
    if (entry.title.startsWith(toks[0])) total += 2; // "guarda" -> Guarda Municipal antes de guarda-vidas
    return total * (matched / toks.length) ** 1.5;
  }
  function highlight(text, toks) {
    if (!toks.length) return esc(text);
    const n = norm(text);
    const ranges = [];
    for (const t of toks) {
      const re = new RegExp(`(^|\\s)(${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "g");
      let m;
      while ((m = re.exec(n))) ranges.push([m.index + m[1].length, m.index + m[1].length + m[2].length]);
    }
    if (!ranges.length) return esc(text);
    ranges.sort((a, b) => a[0] - b[0]);
    let out = "", i = 0;
    for (const [a, b] of ranges) {
      if (a < i) continue;
      out += esc(text.slice(i, a)) + "<mark>" + esc(text.slice(a, b)) + "</mark>";
      i = b;
    }
    return out + esc(text.slice(i));
  }

  function results() {
    const toks = tokens(state.q);
    let list = index.map((e) => ({ e, sc: toks.length ? score(e, toks) : 1 })).filter((x) => x.sc > 0);
    if (toks.length) {
      list.sort((a, b) => b.sc - a.sc);
      const top = list[0]?.sc || 0;
      list = list.filter((x) => x.sc >= top * 0.3); // corta resultados fracos demais
    }
    const ordered = priority(state.q);
    if (ordered.length) {
      list = ordered.map((id) => index.find((e) => e.s.id === id)).filter(Boolean).map((e) => ({ e }));
    } else if (state.q.trim() && !toks.length) {
      list = [];
    }
    const counts = { todos: list.length };
    for (const x of list) counts[x.e.s.categoria] = (counts[x.e.s.categoria] || 0) + 1;
    if (state.cat !== "todos") list = list.filter((x) => x.e.s.categoria === state.cat);
    return { list: list.map((x) => service(x.e.s)), counts, toks };
  }

  /* ---------- Chips ---------- */
  function renderChips(counts) {
    const all = [{ id: "todos", nome: "Todos" }, ...D.categorias.filter((c) => servicos.some((s) => s.categoria === c.id))];
    if (FISC) all.splice(1, 0, { id: FISC.id, nome: FISC.chipName(lang) });
    $("#chips").innerHTML = all.map((c) => `
      <button class="chip${c.id === FISC?.id ? " chip-fisc" : ""}" type="button" data-cat="${c.id}" aria-pressed="${state.cat === c.id}">
        ${esc(c.id === "todos" || c.id === FISC?.id ? c.nome : categoryName(c.id))}<span class="n">${counts[c.id] || 0}</span>
      </button>`).join("");
  }

  /* ---------- Cards ---------- */
  function renderGrid() {
    const { list, counts, toks } = results();
    if (FISC) counts[FISC.id] = FISC.count;
    renderChips(counts);
    if (FISC && state.cat === FISC.id) {
      $("#count").textContent = FISC.countText(lang);
      $("#empty").hidden = true;
      $("#grid").innerHTML = FISC.cards(lang);
      return;
    }
    const n = list.length;
    const caption = n === 1 ? t("serviço encontrado", "servicio encontrado") : t("serviços encontrados", "servicios encontrados");
    $("#count").textContent = n === 0 ? "" : `${n} ${caption}${state.q ? ` para “${state.q}”` : ""}`;
    const matches = $("#matches");
    matches.hidden = !state.q.trim();
    matches.innerHTML = matches.hidden ? "" : list.slice(0, 4).map((s) => `
      <button type="button" data-open="${s.id}" aria-haspopup="dialog">
        ${icon(s.icone)}<span>${highlight(s.nome, toks)}</span><b>${s.tel.length <= 3 ? s.tel : icon("arrow")}</b>
      </button>`).join("") || `<button type="button" data-sos>${t("Não encontrou? Abrir SOS", "¿No lo encuentras? Abrir SOS")}</button>`;
    $("#empty").hidden = n > 0;
    $("#grid").innerHTML = (FISC && !state.q && state.cat === "todos" ? FISC.banner(lang) : "") + list.map((s, i) => {
      const cat = categoryName(s.categoria);
      const num = telFmt(s);
      return `
      <article class="card" data-cat="${s.categoria}" style="animation-delay:${Math.min(i, 8) * 35}ms">
        <div class="card-top">
          <span class="card-ico">${icon(s.icone)}</span>
          <span class="card-tag">${esc(cat)}</span>
        </div>
        <div class="card-body">
          <h3>${highlight(s.nome, toks)}</h3>
          <p class="card-org">${esc(s.orgao)}</p>
          <p class="card-num ${num.length > 5 ? "long" : ""}">${esc(num)}</p>
          ${s.horario ? `<p class="card-hours">${icon("clock")}<span>${esc(s.horario)}</span></p>` : ""}
        </div>
        <div class="card-actions">
          ${s.canal === "whatsapp"
            ? `<a class="btn btn-call btn-call-whats" href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener">${icon("whats")}WhatsApp</a>`
            : `<a class="btn btn-call" href="tel:${s.tel}">${icon("phone")}${t("Ligar", "Llamar")}</a>
          ${s.whatsapp ? `<a class="btn btn-whats" href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon("whats")}</a>` : ""}`}
          <button class="btn btn-ghost" type="button" data-open="${s.id}">${t("Quando ligar", "Cuándo llamar")} ${icon("arrow")}</button>
        </div>
      </article>`;
    }).join("") + (!state.q && state.cat === "todos" ? `
      <article class="card card-cta" style="--span:${3 - (n % 3)}">
        <div class="card-body">
          <img src="assets/marca/barco.svg" alt="" aria-hidden="true" />
          <h3>${t("Não achou o que procura?", "¿No encontraste lo que buscabas?")}</h3>
          <p class="card-org">${t("Em perigo, ligue", "En peligro, llama al")} <a href="tel:190">190</a> ${t("ou", "o")} <a href="tel:193">193</a>. ${t("Outros assuntos", "Otros asuntos")} · <a href="#s=prefeitura" data-open="prefeitura">${t("Prefeitura e Ouvidoria", "Municipalidad y atención ciudadana")}</a>.</p>
        </div>
      </article>` : "");
  }

  /* =========================================================
     MODAL
     ========================================================= */
  const sheet = $("#sheet");
  const sheetContent = $("#sheetContent");
  let lastFocus = null;

  function openSheet(html, cat) {
    if (!sheet.open) lastFocus = document.activeElement;
    sheetContent.innerHTML = html;
    $(".sheet-card").className = "sheet-card card-like";
    $(".sheet-card").dataset.cat = cat || "";
    if (!sheet.open) sheet.showModal();
    $(".sheet-card").scrollTop = 0;
    $("#sheetClose").focus({ preventScroll: true });
  }
  function closeSheet() {
    sheet.close();
  }
  sheet.addEventListener("close", () => {
    if (location.hash.startsWith("#s=")) history.replaceState(null, "", location.pathname + location.search);
    lastFocus?.focus?.();
  });
  sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });
  $("#sheetClose").addEventListener("click", closeSheet);

  function openService(id) {
    const entry = servicos.find((x) => x.id === id);
    if (!entry) return;
    const s = service(entry);
    const cat = categoryName(s.categoria);
    history.replaceState(null, "", `#s=${s.id}`);
    openSheet(`
      <div style="${catStyle(s.categoria)}">
        <span class="card-ico">${icon(s.icone)}</span>
        <h2 id="sheetTitle">${esc(s.nome)}</h2>
        <p class="card-org">${esc(s.orgao)}</p>
        <div class="sheet-num"><span>${esc(telFmt(s))}</span><small>${esc(cat)}</small></div>
        ${s.horario ? `<p class="card-hours sheet-hours">${icon("clock")}<span>${esc(s.horario)}</span></p>` : ""}
        <div class="sheet-actions">
          ${s.canal === "whatsapp"
            ? `<a class="btn btn-call btn-call-whats" href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener">${icon("whats")}${t("Chamar no WhatsApp", "Abrir WhatsApp")}</a>`
            : `<a class="btn btn-call" href="tel:${s.tel}">${icon("phone")}${t("Ligar agora", "Llamar ahora")}</a>
          ${s.whatsapp ? `<a class="btn btn-whats" href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener">${icon("whats")}WhatsApp</a>` : ""}`}
          <button class="btn btn-ghost" type="button" data-copy="${esc(telFmt(s))}">${icon("copy")}Copiar número</button>
          <button class="btn btn-ghost" type="button" data-share="${s.id}">${icon("share")}${t("Compartilhar", "Compartir")}</button>
        </div>
        ${s.id === "crianca" ? childGuide() : ""}
        ${s.quando?.length ? `<h4>${t("Quando ligar", "Cuándo llamar")}</h4><ul>${s.quando.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}
        ${s.dica ? `<h4>${t("Na ligação", "Durante la llamada")}</h4><p class="sheet-tip">${icon("info")}<span>${esc(s.dica)}</span></p>` : ""}
        ${s.link ? `<a class="sheet-link" href="${esc(s.link.url)}" target="_blank" rel="noopener">${esc(s.linkTexto || s.link.texto)} ${icon("ext")}</a>` : ""}
      </div>`, s.categoria);
  }
  const CAT_COLOR = { agua: ["mar", "#fff"], areia: ["cultura", "#fff"], cidade: ["sol", "var(--ink)"], apoio: ["natureza", "#fff"] };
  function catStyle(cat) {
    const [c, on] = CAT_COLOR[cat] || CAT_COLOR.agua;
    return `--c:var(--${c});--on-c:${on}`;
  }
  function childGuide() {
    return `<div class="child-guide">
      <details open>
        <summary>${t("Perdi uma criança", "Perdí a un menor")}</summary>
        <p>${t("Avise o guarda-vidas imediatamente. Diga onde a criança foi vista por último, idade, roupa e características. Se houver risco de afogamento, ligue 193 agora.", "Avisa al guardavidas de inmediato. Indica dónde se vio al menor por última vez, su edad, ropa y características. Si hay riesgo de ahogamiento, llama al 193 ahora.")}</p>
      </details>
      <details>
        <summary>${t("Encontrei uma criança", "Encontré a un menor")}</summary>
        <p>${t("Fique com a criança em local seguro e avise o guarda-vidas. Evite divulgar fotos ou dados pessoais.", "Quédate con el menor en un lugar seguro y avisa al guardavidas. Evita compartir fotos o datos personales.")}</p>
      </details>
    </div>`;
  }
  function openSOS() {
    const colors = [["cultura", "#fff"], ["natureza", "#fff"], ["mar", "#fff"], ["pesca", "var(--ink)"]];
    openSheet(`
      <h2 id="sheetTitle">${t("Emergência", "Emergencia")}</h2>
      <p class="card-org">${t("Toque para ligar. As ligações são gratuitas.", "Toca para llamar. Las llamadas son gratuitas.")}</p>
      <div class="sos-list">
        ${emergencyNumbers().map((s, i) => `
          <a class="sos-item" href="tel:${s.tel}" style="--c:var(--${colors[i][0]});--on-c:${colors[i][1]}">
            <span class="card-ico">${icon(s.icone)}</span>
            <span><b>${esc(s.nome)}</b><small>${esc(s.sub)}</small></span>
            <span class="sos-num">${s.tel}</span>
          </a>`).join("")}
        <a class="sos-item" href="tel:199" style="--c:var(--sol);--on-c:var(--ink)">
          <span class="card-ico">${icon("storm")}</span>
          <span><b>${t("Defesa Civil", "Defensa Civil")}</b><small>${t("Alagamento, deslizamento, temporal", "Inundación, deslizamiento o tormenta")}</small></span>
          <span class="sos-num">199</span>
        </a>
      </div>
      <h4>${t("Emergências na praia", "Emergencias en la playa")}</h4>
      <div class="quick-grid">${beachButtons()}</div>`);
  }

  /* ---------- Copiar / compartilhar ---------- */
  const toastEl = $("#toast");
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast("Número copiado"); }
    catch { const ta = document.createElement("textarea"); ta.value = text; document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast("Número copiado"); }
  }
  async function share(id) {
    const entry = servicos.find((x) => x.id === id);
    if (!entry) return;
    const s = service(entry);
    const url = `${location.origin}${location.pathname}#s=${id}`;
    const data = { title: `${s.nome} · ${telFmt(s)}`, text: `${s.nome} ${t("em", "en")} Porto Belo · ${telFmt(s)} (${s.orgao})`, url };
    if (navigator.share) { try { await navigator.share(data); } catch {} }
    else { try { await navigator.clipboard.writeText(`${data.text} ${url}`); toast(t("Link copiado", "Enlace copiado")); } catch { toast(url); } }
  }

  /* =========================================================
     PRAIAS, EVENTOS, CONTAGEM
     ========================================================= */
  function renderBeaches() {
    $("#beaches").innerHTML = D.praias.map((p) => {
      const [summary, ...tags] = ES.praias[p.id] || [];
      const q = encodeURIComponent(p.busca || `${p.nome}, Porto Belo - SC`);
      return `
      <li class="beach">
        <div>
          <h3>${esc(p.nome)}</h3>
          <p>${esc(t(p.resumo, summary || p.resumo))}</p>
          <div class="beach-tags">${t(p.tags || [], tags.length ? tags : p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div>
        </div>
        <a class="beach-go" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener" aria-label="${t("Como chegar", "Cómo llegar")} ${esc(p.nome)}">${icon("nav")}${t("Como chegar", "Cómo llegar")}</a>
      </li>`;
    }).join("");
  }

  const MESES = {
    pt: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
    es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
  };
  function renderEvents() {
    const evs = [...(D.eventos || [])].sort((a, b) => a.data.localeCompare(b.data));
    $("#eventsEmpty").hidden = evs.length > 0;

    $("#events").innerHTML = evs.map((event) => {
      const e = lang === "es" && event.es ? { ...event, ...event.es } : event;
      const [, m, d] = e.data.split("-");
      return `
      <article class="event">
        <div class="event-date"><b>${+d}</b><small>${MESES[lang][+m - 1]}</small></div>
        <div>
          <h3>${esc(e.titulo)}</h3>
          <p>${[e.hora, e.local].filter(Boolean).map(esc).join(" · ")}</p>
          ${e.descricao ? `<p>${esc(e.descricao)}</p>` : ""}
          ${e.link ? `<a href="${esc(e.link)}" target="_blank" rel="noopener">${t("Ver programação ↗", "Ver programa ↗")}</a>` : ""}
        </div>
      </article>`;
    }).join("");
  }

  const cdTarget = new Date(D.contagem.alvo).getTime();

  function tickCountdown() {
    let diff = Math.max(0, Math.floor((cdTarget - Date.now()) / 1000));
    if (diff === 0) {
      $(".cd-units").innerHTML = `<div style="grid-column:1/-1"><span>${t("Feliz ano novo!", "¡Feliz Año Nuevo!")}</span></div>`;
      return false;
    }
    const d = Math.floor(diff / 86400); diff %= 86400;
    $("#cdD").textContent = d;
    $("#cdH").textContent = pad(Math.floor(diff / 3600));
    $("#cdM").textContent = pad(Math.floor((diff % 3600) / 60));
    $("#cdS").textContent = pad(diff % 60);
    return true;
  }

  /* =========================================================
     CLIMA E MAR (Open-Meteo, sem chave)
     ========================================================= */
  const WMO = {
    0: ["Céu limpo", "sun"], 1: ["Predomínio de sol", "cloud-sun"], 2: ["Parcialmente nublado", "cloud-sun"], 3: ["Nublado", "cloud"],
    45: ["Névoa", "fog"], 48: ["Névoa", "fog"],
    51: ["Garoa fraca", "rain"], 53: ["Garoa", "rain"], 55: ["Garoa forte", "rain"], 56: ["Garoa", "rain"], 57: ["Garoa", "rain"],
    61: ["Chuva fraca", "rain"], 63: ["Chuva", "rain"], 65: ["Chuva forte", "rain"], 66: ["Chuva", "rain"], 67: ["Chuva forte", "rain"],
    80: ["Pancadas de chuva", "rain"], 81: ["Pancadas de chuva", "rain"], 82: ["Pancadas fortes", "rain"],
    95: ["Trovoadas", "storm"], 96: ["Trovoadas com granizo", "storm"], 99: ["Trovoadas com granizo", "storm"],
  };
  const skyES = {
    0: "Despejado", 1: "Mayormente soleado", 2: "Parcialmente nublado", 3: "Nublado", 45: "Niebla", 48: "Niebla",
    51: "Llovizna ligera", 53: "Llovizna", 55: "Llovizna intensa", 56: "Llovizna", 57: "Llovizna",
    61: "Lluvia ligera", 63: "Lluvia", 65: "Lluvia intensa", 66: "Lluvia", 67: "Lluvia intensa",
    80: "Chubascos", 81: "Chubascos", 82: "Chubascos intensos", 95: "Tormentas", 96: "Tormentas con granizo", 99: "Tormentas con granizo",
  };
  function wxIcon(code, isDay) {
    const i = (WMO[code] || ["", "cloud"])[1];
    if (!isDay && (i === "sun" || i === "cloud-sun")) return "#i-moon";
    return "#i-" + i;
  }
  const DIRS = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"];
  const dir = (deg) => t(DIRS, ["N", "NE", "E", "SE", "S", "SO", "O", "NO"])[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
  function uvLevel(u) {
    if (u == null) return null;
    if (u < 3) return [t("Baixo", "Bajo"), "#00805f"];
    if (u < 6) return ["Moderado", "#8a6a00"];
    if (u < 8) return ["Alto", "#c9431c"];
    if (u < 11) return [t("Muito alto", "Muy alto"), "#b3261e"];
    return ["Extremo", "#6a1fb0"];
  }
  const num = (v, d = 0) => (v == null || Number.isNaN(v) ? null : Number(v).toFixed(d).replace(".", ","));

  async function getJSON(url) {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  async function loadWeather() {
    const { lat, lon } = D.coords;
    const sea = D.coordsMar;
    const wxURL = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day&hourly=uv_index&daily=sunrise,sunset,uv_index_max&timezone=${encodeURIComponent(TZ)}&forecast_days=2`;
    const seaURL = `https://marine-api.open-meteo.com/v1/marine?latitude=${sea.lat}&longitude=${sea.lon}&hourly=wave_height,wave_period,sea_surface_temperature&timezone=${encodeURIComponent(TZ)}&forecast_days=2`;

    // Mostra o último dado salvo enquanto atualiza
    try {
      const cached = JSON.parse(localStorage.getItem("pb_wx") || "null");
      if (cached && Date.now() - cached.t < 6 * 3600e3) applyWeather(cached.wx, cached.sea, cached.t);
    } catch {}

    const [wx, seaD] = await Promise.allSettled([getJSON(wxURL), getJSON(seaURL)]);
    const W = wx.status === "fulfilled" ? wx.value : null;
    const S = seaD.status === "fulfilled" ? seaD.value : null;
    if (W || S) {
      const t = Date.now();
      try { localStorage.setItem("pb_wx", JSON.stringify({ t, wx: W, sea: S })); } catch {}
      applyWeather(W, S, t);
    } else if (!state.weather) {
      state.weatherUnavailable = true;
      showUnavailable();
    }
  }
  function showUnavailable() {
    $("#nowDesc").textContent = t("Clima indisponível", "Clima no disponible");
    $("#nowFoot").textContent = t("Nascer e pôr do sol calculados localmente", "Amanecer y atardecer calculados en el dispositivo");
  }

  function hourVal(H, key) {
    if (!H?.hourly?.time) return null;
    const now = spNow();
    const i = H.hourly.time.indexOf(now.hourKey);
    return i >= 0 ? H.hourly[key]?.[i] : null;
  }

  function applyWeather(W, S, timestamp) {
    state.weather = [W, S, timestamp];
    const now = spNow();
    state.wx = W;
    if (!W) {
      showUnavailable();
      $("#nowTemp").textContent = $("#nowWind").textContent = $("#nowUv").textContent = "--";
      $("#sUv").textContent = "--";
      $("#sUvSub").textContent = "—";
    }
    if (!S) {
      state.wave = null;
      $("#nowSea").textContent = $("#nowWave").textContent = $("#sSea").textContent = $("#sWave").textContent = "--";
      $("#sWaveSub").textContent = "—";
    }
    if (W) {
      const c = W.current;
      $("#nowTemp").textContent = num(c.temperature_2m) ?? "--";
      $("#nowDesc").textContent = `${t(WMO[c.weather_code]?.[0], skyES[c.weather_code]) || "—"} · ${t("sensação", "sensación")} ${num(c.apparent_temperature)}°`;
      $("#nowWind").textContent = `${num(c.wind_speed_10m)} km/h ${dir(c.wind_direction_10m)}`;
      const uvNow = hourVal(W, "uv_index");
      const lvl = uvLevel(uvNow);
      $("#nowUv").innerHTML = uvNow == null ? "--" : `${num(uvNow)} <small style="font-size:12px;color:${lvl[1]}">${lvl[0]}</small>`;
      const di = W.daily.time.indexOf(now.dateKey);
      if (di >= 0) {
        const rise = W.daily.sunrise[di], set = W.daily.sunset[di];
        state.sun = { rise: isoToMins(rise), set: isoToMins(set) };
        const uvMax = W.daily.uv_index_max[di];
        const l2 = uvLevel(uvMax);
        $("#sUv").textContent = num(uvMax) ?? "--";
        if (l2) $("#sUvSub").innerHTML = `<span class="lvl">${l2[0]}</span>${uvMax >= 6 ? t(" · use protetor", " · usa protector") : ""}`;
      }
    }
    if (S) {
      const sst = hourVal(S, "sea_surface_temperature");
      const wh = hourVal(S, "wave_height");
      const wp = hourVal(S, "wave_period");
      state.wave = wh;
      $("#nowSea").textContent = sst == null ? "--" : `${num(sst)}°C`;
      $("#sSea").textContent = sst == null ? "--" : `${num(sst)}°`;
      $("#nowWave").textContent = wh == null ? "--" : `${num(wh, 1)} m`;
      $("#sWave").textContent = wh == null ? "--" : `${num(wh, 1)} m`;
      if (wh != null) $("#sWaveSub").textContent = `${wh < 0.5 ? t("Mar calmo", "Mar en calma") : wh < 1.2 ? "Mar moderado" : "Mar agitado"}${wp ? ` · período ${num(wp)} s` : ""}`;
    }
    const time = new Date(timestamp).toLocaleTimeString(t("pt-BR", "es-AR"), { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    $("#nowFoot").textContent = `Open-Meteo · ${t("consulta às", "consulta a las")} ${time}`;
    applySun();
    updateSky();
    buildAlerts();
  }

  function applySun() {
    const now = spNow();
    const sun = state.sun || sunTimes(now, D.coords.lat, D.coords.lon);
    $("#nowRise").textContent = minsToHHMM(sun.rise);
    $("#nowSet").textContent = minsToHHMM(sun.set);
    $("#sSet").textContent = minsToHHMM(sun.set);
    const left = sun.set - now.mins;
    $("#sSetSub").textContent = left > 0 ? `${t("em", "en")} ${Math.floor(left / 60)}h${pad(Math.floor(left % 60))}` : t("o sol já se pôs", "el sol ya se puso");
  }

  /* =========================================================
     ALERTAS CONTEXTUAIS
     ========================================================= */
  let alerts = [], alertIdx = 0, alertRot;
  function buildAlerts() {
    const now = spNow();
    const sun = state.sun || sunTimes(now, D.coords.lat, D.coords.lon);
    const c = state.wx?.current;
    const uv = state.wx ? hourVal(state.wx, "uv_index") : null;
    const list = [];
    if (c && c.weather_code >= 95) list.push({
      p: 10, c: "var(--cultura)", i: "storm", t: t("Trovoadas na região", "Tormentas en la zona"),
      x: t("Saia da água e da areia. Procure abrigo em local fechado.", "Sal del agua y de la playa. Busca refugio en un lugar cerrado."),
    });
    if (state.wave != null && state.wave >= 1.5) list.push({
      p: 9, c: "var(--cultura)", i: "wave-h", t: `${t("Mar agitado · ondas de", "Mar agitado · olas de")} ${num(state.wave, 1)} m`,
      x: t("Respeite as bandeiras e consulte o guarda-vidas antes de entrar no mar.", "Respeta las banderas y consulta al guardavidas antes de entrar al mar."),
    });
    if (now.mins > sun.set + 20 || now.mins < sun.rise) list.push({
      p: 8, c: "var(--mar)", i: "moon", t: t("À noite, fique fora do mar", "De noche, no entres al mar"),
      x: t("No escuro, é difícil perceber se alguém precisa de ajuda.", "En la oscuridad es difícil ver si alguien necesita ayuda."),
    });
    else if (now.mins >= 600 && now.mins < 960) list.push({
      p: 7, c: "var(--sol)", on: "var(--ink)", i: "uv",
      t: uv != null && uv >= 8 ? `Índice UV ${uvLevel(uv)[0].toLowerCase()} (${num(uv)})` : t("Proteja-se do sol", "Protégete del sol"),
      x: `${t("Procure sombra e reaplique o protetor. Tempo até as 16h", "Busca sombra y reaplica el protector. Tiempo hasta las 16 h")} · <b data-until="960">--:--:--</b>`,
    });
    else if (uv != null && uv >= 6) list.push({
      p: 6, c: "var(--sol)", on: "var(--ink)", i: "uv", t: `Índice UV ${uvLevel(uv)[0].toLowerCase()} (${num(uv)})`,
      x: t("Use protetor solar e chapéu e beba água mesmo sem sede.", "Usa protector solar y sombrero. Bebe agua aunque no tengas sed."),
    });
    const pmp = servicos.find((s) => s.id === "pmp");
    if (pmp) list.push({
      p: 2, c: "var(--natureza)", i: "turtle", t: t("Viu um animal marinho na areia?", "¿Viste un animal marino en la arena?"),
      x: `${t("Não toque e não devolva ao mar. Ligue", "No lo toques ni lo devuelvas al mar. Llama al")} <a href="tel:${pmp.tel}">${esc(telFmt(pmp))}</a>.`,
    });
    list.push({
      p: 1, c: "var(--pesca)", on: "var(--ink)", i: "child", t: t("Criança perdida?", "¿Menor perdido?"),
      x: `${t("Avise o guarda-vidas imediatamente. Emergência", "Avisa al guardavidas de inmediato. Emergencia")} · <a href="tel:193">193</a>.`,
    });
    alerts = list.sort((a, b) => b.p - a.p);
    if (alerts[0]?.p >= 9) alerts = alerts.slice(0, 1);
    alertIdx = 0;
    showAlert(false);
    clearInterval(alertRot);
    if (alerts.length > 1) alertRot = setInterval(() => { alertIdx = (alertIdx + 1) % alerts.length; showAlert(true); }, 8000);
  }
  function showAlert(anim) {
    const a = alerts[alertIdx];
    const el = $("#alert");
    if (!a) { el.hidden = true; return; }
    el.hidden = false;
    el.style.setProperty("--alert-c", a.c);
    $(".alert-ico", el).style.color = a.on || "#fff";
    $(".alert-ico", el).innerHTML = icon(a.i);
    $("#alertTitle").textContent = a.t;
    $("#alertText").innerHTML = a.x;
    const cnt = $("#alertCount");
    cnt.hidden = alerts.length < 2;
    cnt.innerHTML = alerts.map((_, i) => `<i class="${i === alertIdx ? "on" : ""}"></i>`).join("");
    if (anim) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }
    tickUntil();
  }
  function tickUntil() {
    const b = $("#alertText [data-until]");
    if (!b) return;
    const now = spNow();
    let left = Math.max(0, Math.round((+b.dataset.until - now.mins) * 60));
    b.textContent = `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
  }

  /* =========================================================
     VOZ
     ========================================================= */
  function setupVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const mic = $("#mic");
    if (!SR) return;
    mic.hidden = false;
    const label = $(".mic-label", mic);
    const hint = $("#searchHint");
    let rec = null, downAt = 0, listening = false;

    function start() {
      if (listening) return;
      rec = new SR();
      rec.lang = t("pt-BR", "es-AR");
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const txt = [...e.results].map((r) => r[0].transcript).join(" ");
        $("#q").value = txt;
        state.cat = "todos";
        state.q = txt;
        renderGrid();
      };
      rec.onend = () => { listening = false; mic.classList.remove("listening"); label.textContent = t("Segure para falar", "Mantén pulsado para hablar"); hint.textContent = ""; };
      rec.onerror = (e) => { if (e.error === "not-allowed") toast(t("Permita o microfone para buscar por voz", "Permite el acceso al micrófono para buscar por voz")); };
      try { rec.start(); } catch { return; }
      listening = true;
      mic.classList.add("listening");
      label.textContent = t("Ouvindo…", "Escuchando…");
      hint.textContent = t("Fale o que aconteceu. Solte o botão quando terminar.", "Cuenta qué pasó. Suelta el botón al terminar.");
    }
    mic.addEventListener("pointerdown", (e) => { e.preventDefault(); downAt = Date.now(); if (listening) { rec.stop(); return; } start(); });
    const release = () => { if (listening && Date.now() - downAt > 450) rec.stop(); };
    mic.addEventListener("pointerup", release);
    mic.addEventListener("pointerleave", release);
    mic.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); listening ? rec.stop() : start(); } });
  }

  /* =========================================================
     NAVEGAÇÃO
     ========================================================= */
  function setupNav() {
    const links = $$("[data-spy]");
    const bar = $(".nav-links");
    const spy = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) links.forEach((a) => {
        const on = a.dataset.spy === e.target.id;
        a.classList.toggle("active", on);
        // No celular o menu desliza: deixa a seção atual à vista.
        if (on && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2 });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["contatos", "praias", "eventos", "dicas"].forEach((id) => spy.observe(document.getElementById(id)));
    // Celular: o menu some ao descer (sobra mais tela) e volta ao subir.
    const nav = $(".nav");
    let last = window.scrollY;
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (y > 120 && Math.abs(y - last) < 8) return;
      nav.classList.toggle("recolhido", y > 120 && y > last);
      last = y;
    }, { passive: true });
  }

  /* =========================================================
     EVENTOS DE UI
     ========================================================= */
  $("#q").addEventListener("input", (e) => {
    state.q = e.target.value.trim();
    state.cat = "todos";
    renderGrid();
  });
  $("#q").addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.target.value = ""; state.q = ""; renderGrid(); }
    if (e.key === "Enter" && state.q) {
      e.preventDefault();
      if (generalHelp.test(norm(state.q).trim())) openSOS();
      else $("#matches button")?.click();
    }
  });
  $("#goSearch").addEventListener("click", () => {
    $("#q").focus();
    $("#q").select();
    $("#q").scrollIntoView({ block: "center" });
  });
  $(".all-link").addEventListener("click", () => {
    $("#q").value = state.q = "";
    state.cat = "todos";
    renderGrid();
  });
  document.addEventListener("click", (e) => {
    const control = e.target.closest("[data-cat].chip, [data-open], [data-copy], [data-share], [data-sos], #sosOpen, [data-lang]");
    if (!control) return;
    if (control.classList.contains("chip")) { state.cat = control.dataset.cat; renderGrid(); }
    else if (control.dataset.open) { e.preventDefault(); openService(control.dataset.open); }
    else if (control.dataset.copy) copy(control.dataset.copy);
    else if (control.dataset.share) share(control.dataset.share);
    else if (control.dataset.lang) {
      lang = control.dataset.lang;
      try { localStorage.setItem("pb_lang", lang); } catch {}
      renderLanguage();
    } else openSOS();
  });

  function openFromHash() {
    const m = location.hash.match(/^#s=([\w-]+)/);
    if (m) openService(m[1]);
  }
  window.addEventListener("hashchange", openFromHash);

  /* =========================================================
     INÍCIO
     ========================================================= */
  // Guarde o texto inicial para alternar sem recarregar a página ou perder a busca.
  const labels = $$("[data-es]").map((el) => [el, el.textContent]);
  const attributes = ["aria-label", "placeholder"].flatMap((attr) => {
    const key = "data-" + attr.replace("aria-", "") + "-es";
    return $$(`[${key}]`).map((el) => [el, attr, el.getAttribute(attr), el.getAttribute(key)]);
  });
  function renderLanguage() {
    document.documentElement.lang = t("pt-BR", "es");
    document.title = t("Painel Porto Belo · Para quem ligar na temporada", "Porto Belo · A quién llamar en temporada");
    for (const [el, pt] of labels) el.textContent = t(pt, el.dataset.es);
    for (const [el, attr, pt, es] of attributes) el.setAttribute(attr, t(pt, es));
    for (const button of $$("[data-lang]")) button.setAttribute("aria-pressed", button.dataset.lang === lang);
    $(".mic-label").textContent = t("Segure para falar", "Mantén pulsado para hablar");
    $("#heroSeason").textContent = $("#ftSeason").textContent = D.temporada;
    $("#cdTitle").textContent = t(D.contagem.titulo, D.contagem.tituloES || D.contagem.titulo);
    tickCountdown();
    renderSOS();
    renderGrid();
    renderBeaches();
    renderEvents();
    if (state.weather) applyWeather(...state.weather);
    else {
      if (state.weatherUnavailable) showUnavailable();
      applySun();
      updateSky();
      buildAlerts();
    }
    // Avisa os outros módulos (ex.: Fiscalização de Praias) que o idioma mudou.
    document.dispatchEvent(new CustomEvent("pb:lang", { detail: lang }));
  }
  $("#ftUpdated").textContent = D.atualizadoEm.split("-").reverse().join("/");
  renderLanguage();
  setupVoice();
  setupNav();
  openFromHash();

  const clock = () => {
    const n = spNow();
    $("#nowClock").textContent = `${pad(n.h)}:${pad(n.m)}`;
    tickUntil();
  };
  clock();
  let cdOn = tickCountdown();
  setInterval(() => { clock(); if (cdOn) cdOn = tickCountdown(); }, 1000);
  setInterval(() => { updateSky(); applySun(); }, 60000);

  loadWeather();
  setInterval(loadWeather, 15 * 60000);

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
