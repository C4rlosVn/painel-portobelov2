/* Painel Porto Belo — lógica da página (sem dependências) */
(() => {
  "use strict";
  const D = window.PB;
  const TZ = "America/Sao_Paulo";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const icon = (id, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const pad = (n) => String(n).padStart(2, "0");

  const servicos = D.servicos.filter((s) => s.ativo && s.tel);
  const catById = Object.fromEntries(D.categorias.map((c) => [c.id, c]));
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
  function renderSOS() {
    $("#sosRow").innerHTML = D.sos.map((s) => `
      <a class="sos-card" role="listitem" href="tel:${s.tel}" aria-label="Ligar ${s.tel}, ${esc(s.nome)}">
        <span class="sos-badge">${icon(s.icone)}</span>
        <span class="sos-num">${s.tel}</span>
        <span class="sos-name">${esc(s.nome)}</span>
      </a>`).join("");
  }

  /* =========================================================
     BUSCA
     ========================================================= */
  const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, " ");
  const STOP = new Set("a o e as os de da do das dos na no nas nos em um uma uns umas com para pra pro que meu minha tem ta esta estou aqui ai la por favor tipo quero preciso precisa ligar numero telefone contato sem".split(" "));
  const index = servicos.map((s) => ({
    s,
    title: norm(s.nome),
    org: norm(s.orgao),
    kw: norm(s.keywords + " " + (s.quando || []).join(" ")),
    cat: norm(catById[s.categoria]?.nome || ""),
    tel: s.tel,
  }));

  function tokens(q) {
    return norm(q).split(/\s+/).filter((t) => t && (t.length > 1 || /\d/.test(t)) && !STOP.has(t));
  }
  function hit(hay, tok) {
    const words = hay.split(/\s+/);
    if (words.some((w) => w === tok)) return 1;
    if (words.some((w) => w.startsWith(tok))) return 0.85;
    if (tok.length >= 5) {
      const stem = tok.slice(0, Math.max(4, tok.length - 3));
      if (words.some((w) => w.startsWith(stem))) return 0.6;
    }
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
    const counts = { todos: list.length };
    for (const x of list) counts[x.e.s.categoria] = (counts[x.e.s.categoria] || 0) + 1;
    if (state.cat !== "todos") list = list.filter((x) => x.e.s.categoria === state.cat);
    return { list: list.map((x) => x.e.s), counts, toks };
  }

  /* ---------- Chips ---------- */
  function renderChips(counts) {
    const all = [{ id: "todos", nome: "Todos" }, ...D.categorias.filter((c) => servicos.some((s) => s.categoria === c.id))];
    $("#chips").innerHTML = all.map((c) => `
      <button class="chip" role="tab" type="button" data-cat="${c.id}" aria-selected="${state.cat === c.id}">
        ${esc(c.nome)}<span class="n">${counts[c.id] || 0}</span>
      </button>`).join("");
  }

  /* ---------- Cards ---------- */
  function renderGrid() {
    const { list, counts, toks } = results();
    renderChips(counts);
    const n = list.length;
    $("#count").textContent = n === 0 ? "" : `${n} ${n === 1 ? "serviço encontrado" : "serviços encontrados"}${state.q ? ` para “${state.q}”` : ""}`;
    $("#empty").hidden = n > 0;
    $("#grid").innerHTML = list.map((s, i) => {
      const cat = catById[s.categoria];
      const num = telFmt(s);
      return `
      <article class="card" data-cat="${s.categoria}" style="animation-delay:${Math.min(i, 8) * 35}ms">
        <div class="card-top">
          <span class="card-ico">${icon(s.icone)}</span>
          <span class="card-tag">${esc(cat?.nome || "")}</span>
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
            : `<a class="btn btn-call" href="tel:${s.tel}">${icon("phone")}Ligar</a>
          ${s.whatsapp ? `<a class="btn btn-whats" href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon("whats")}</a>` : ""}`}
          <button class="btn btn-ghost" type="button" data-open="${s.id}">Quando ligar ${icon("arrow")}</button>
        </div>
      </article>`;
    }).join("") + (!state.q && state.cat === "todos" ? `
      <article class="card card-cta" style="--span:${3 - (n % 3)}">
        <div class="card-body">
          <img src="assets/marca/barco.svg" alt="" aria-hidden="true" />
          <h3>Não achou o que procura?</h3>
          <p class="card-org">Em perigo, não espere: ligue <a href="tel:190">190</a> ou <a href="tel:193">193</a>. Sem saber qual setor procurar? Fale com a <a href="#s=prefeitura" data-open="prefeitura">Prefeitura e Ouvidoria</a>.</p>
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
    lastFocus = document.activeElement;
    sheetContent.innerHTML = html;
    $(".sheet-card").className = "sheet-card card-like";
    $(".sheet-card").dataset.cat = cat || "";
    sheet.showModal();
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
    const s = servicos.find((x) => x.id === id);
    if (!s) return;
    const cat = catById[s.categoria];
    history.replaceState(null, "", `#s=${s.id}`);
    openSheet(`
      <div style="${catStyle(s.categoria)}">
        <span class="card-ico">${icon(s.icone)}</span>
        <h2 id="sheetTitle">${esc(s.nome)}</h2>
        <p class="card-org">${esc(s.orgao)}</p>
        <div class="sheet-num"><span>${esc(telFmt(s))}</span><small>${esc(cat?.nome || "")}</small></div>
        ${s.horario ? `<p class="card-hours sheet-hours">${icon("clock")}<span>${esc(s.horario)}</span></p>` : ""}
        <div class="sheet-actions">
          ${s.canal === "whatsapp"
            ? `<a class="btn btn-call btn-call-whats" href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener">${icon("whats")}Chamar no WhatsApp</a>`
            : `<a class="btn btn-call" href="tel:${s.tel}">${icon("phone")}Ligar agora</a>
          ${s.whatsapp ? `<a class="btn btn-whats" href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener">${icon("whats")}WhatsApp</a>` : ""}`}
          <button class="btn btn-ghost" type="button" data-copy="${esc(telFmt(s))}">${icon("copy")}Copiar número</button>
          <button class="btn btn-ghost" type="button" data-share="${s.id}">${icon("share")}Compartilhar</button>
        </div>
        ${s.quando?.length ? `<h4>Quando ligar</h4><ul>${s.quando.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}
        ${s.dica ? `<h4>Na ligação</h4><p class="sheet-tip">${icon("info")}<span>${esc(s.dica)}</span></p>` : ""}
        ${s.link ? `<a class="sheet-link" href="${esc(s.link.url)}" target="_blank" rel="noopener">${esc(s.link.texto)} ${icon("ext")}</a>` : ""}
      </div>`, s.categoria);
  }
  const CAT_COLOR = { emergencias: ["cultura", "#fff"], seguranca: ["mar", "#fff"], mar: ["pesca", "var(--ink)"], saude: ["natureza", "#fff"], servicos: ["sol", "var(--ink)"] };
  function catStyle(cat) {
    const [c, on] = CAT_COLOR[cat] || CAT_COLOR.seguranca;
    return `--c:var(--${c});--on-c:${on}`;
  }
  function openSOS() {
    const colors = [["cultura", "#fff"], ["natureza", "#fff"], ["mar", "#fff"], ["pesca", "var(--ink)"]];
    openSheet(`
      <h2 id="sheetTitle">Emergência</h2>
      <p class="card-org">Toque para ligar. As ligações são gratuitas.</p>
      <div class="sos-list">
        ${D.sos.map((s, i) => `
          <a class="sos-item" href="tel:${s.tel}" style="--c:var(--${colors[i][0]});--on-c:${colors[i][1]}">
            <span class="card-ico">${icon(s.icone)}</span>
            <span><b>${esc(s.nome)}</b><small>${esc(s.sub)}</small></span>
            <span class="sos-num">${s.tel}</span>
          </a>`).join("")}
        <a class="sos-item" href="tel:199" style="--c:var(--sol);--on-c:var(--ink)">
          <span class="card-ico">${icon("storm")}</span>
          <span><b>Defesa Civil</b><small>Alagamento, deslizamento, temporal</small></span>
          <span class="sos-num">199</span>
        </a>
      </div>`);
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
    const s = servicos.find((x) => x.id === id);
    const url = `${location.origin}${location.pathname}#s=${id}`;
    const data = { title: `${s.nome} · ${telFmt(s)}`, text: `${s.nome} em Porto Belo: ${telFmt(s)} (${s.orgao})`, url };
    if (navigator.share) { try { await navigator.share(data); } catch {} }
    else { try { await navigator.clipboard.writeText(`${data.text} ${url}`); toast("Link copiado"); } catch { toast(url); } }
  }

  /* =========================================================
     PRAIAS, EVENTOS, CONTAGEM
     ========================================================= */
  function renderBeaches() {
    $("#beaches").innerHTML = D.praias.map((p) => {
      const q = encodeURIComponent(p.busca || `${p.nome}, Porto Belo - SC`);
      return `
      <li class="beach">
        <div>
          <h3>${esc(p.nome)}</h3>
          <p>${esc(p.resumo)}</p>
          <div class="beach-tags">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div>
        </div>
        <a class="beach-go" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener" aria-label="Como chegar: ${esc(p.nome)}">${icon("nav")}Como chegar</a>
      </li>`;
    }).join("");
  }

  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  function renderEvents() {
    const evs = [...(D.eventos || [])].sort((a, b) => a.data.localeCompare(b.data));
    $("#eventsEmpty").hidden = evs.length > 0;
    if (!evs.length) $("#eventsEmpty").innerHTML = `${icon("calendar")}<span>${$("#eventsEmpty").textContent.trim()}</span>`;
    $("#events").innerHTML = evs.map((e) => {
      const [, m, d] = e.data.split("-");
      return `
      <article class="event">
        <div class="event-date"><b>${+d}</b><small>${MESES[+m - 1]}</small></div>
        <div>
          <h3>${esc(e.titulo)}</h3>
          <p>${[e.hora, e.local].filter(Boolean).map(esc).join(" · ")}</p>
          ${e.descricao ? `<p>${esc(e.descricao)}</p>` : ""}
          ${e.link ? `<a href="${esc(e.link)}" target="_blank" rel="noopener">Ver programação ↗</a>` : ""}
        </div>
      </article>`;
    }).join("");
  }

  const cdTarget = new Date(D.contagem.alvo).getTime();
  $("#cdTitle").textContent = D.contagem.titulo;
  function tickCountdown() {
    let diff = Math.max(0, Math.floor((cdTarget - Date.now()) / 1000));
    if (diff === 0) {
      $(".cd-units").innerHTML = `<div style="grid-column:1/-1"><span>Feliz ano novo!</span></div>`;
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
  function wxIcon(code, isDay) {
    const i = (WMO[code] || ["", "cloud"])[1];
    if (!isDay && (i === "sun" || i === "cloud-sun")) return "#i-moon";
    return "#i-" + i;
  }
  const DIRS = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"];
  const dir = (deg) => DIRS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
  function uvLevel(u) {
    if (u == null) return null;
    if (u < 3) return ["Baixo", "#00805f"];
    if (u < 6) return ["Moderado", "#8a6a00"];
    if (u < 8) return ["Alto", "#c9431c"];
    if (u < 11) return ["Muito alto", "#b3261e"];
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
    } else if (!state.wx) {
      $("#nowDesc").textContent = "Sem conexão com o serviço de clima";
      $("#nowFoot").textContent = "Nascer e pôr do sol calculados localmente";
    }
  }

  function hourVal(H, key) {
    if (!H?.hourly?.time) return null;
    const now = spNow();
    const i = H.hourly.time.indexOf(now.hourKey);
    return i >= 0 ? H.hourly[key]?.[i] : null;
  }

  function applyWeather(W, S, t) {
    const now = spNow();
    if (W) {
      state.wx = W;
      const c = W.current;
      $("#nowTemp").textContent = num(c.temperature_2m) ?? "--";
      $("#nowDesc").textContent = `${(WMO[c.weather_code] || ["—"])[0]} · sensação ${num(c.apparent_temperature)}°`;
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
        if (l2) $("#sUvSub").innerHTML = `<span class="lvl">${l2[0]}</span>${uvMax >= 6 ? " · use protetor" : ""}`;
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
      if (wh != null) $("#sWaveSub").textContent = `${wh < 0.5 ? "Mar calmo" : wh < 1.2 ? "Mar moderado" : "Mar agitado"}${wp ? ` · período ${num(wp)} s` : ""}`;
    }
    const mins = Math.round((Date.now() - t) / 60000);
    $("#nowFoot").textContent = `Dados: Open-Meteo · atualizado ${mins < 1 ? "agora" : `há ${mins} min`}`;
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
    $("#sSetSub").textContent = left > 0 ? `em ${Math.floor(left / 60)}h${pad(Math.floor(left % 60))}` : "o sol já se pôs";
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
    if (c && c.weather_code >= 95) list.push({ p: 10, c: "var(--cultura)", i: "storm", t: "Trovoadas na região", x: "Saia da água e da faixa de areia e procure abrigo coberto. Raios atingem o ponto mais alto, e na praia esse ponto é você." });
    if (state.wave != null && state.wave >= 1.5) list.push({ p: 9, c: "var(--cultura)", i: "wave-h", t: `Mar agitado: ondas de ${num(state.wave, 1)} m`, x: "Entre na água só em frente a um posto de guarda-vidas e fique onde dá pé." });
    if (now.mins > sun.set + 20 || now.mins < sun.rise) list.push({ p: 8, c: "var(--mar)", i: "moon", t: "À noite, fique fora do mar", x: "Guarda-vidas trabalham durante o dia. Sem luz, ninguém consegue te ver se você precisar de ajuda." });
    else if (now.mins >= 600 && now.mins < 960) list.push({ p: 7, c: "var(--sol)", on: "var(--ink)", i: "uv", t: uv != null && uv >= 8 ? `Índice UV ${uvLevel(uv)[0].toLowerCase()} agora (${num(uv)})` : "Sol forte até as 16h", x: `Procure sombra e reaplique o protetor. Faltam <b data-until="960">--:--:--</b> para o sol ficar mais fraco.` });
    else if (uv != null && uv >= 6) list.push({ p: 6, c: "var(--sol)", on: "var(--ink)", i: "uv", t: `Índice UV ${uvLevel(uv)[0].toLowerCase()} (${num(uv)})`, x: "Use protetor solar e chapéu, e beba água mesmo sem sede." });
    list.push({ p: 2, c: "var(--natureza)", i: "turtle", t: "Viu um animal marinho na areia?", x: `Não toque e não devolva ao mar. Ligue <a href="tel:08006423341">0800 642 3341</a> (Monitoramento de Praias).` });
    list.push({ p: 1, c: "var(--pesca)", on: "var(--ink)", i: "child", t: "Criança perdida? Vá ao guarda-vidas", x: `Combine um ponto de encontro e coloque pulseira com telefone. Emergência: <a href="tel:193">193</a>.` });
    alerts = list.sort((a, b) => b.p - a.p);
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
    const hintHTML = hint.innerHTML;
    let rec = null, downAt = 0, listening = false;

    function start() {
      if (listening) return;
      rec = new SR();
      rec.lang = "pt-BR";
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const txt = [...e.results].map((r) => r[0].transcript).join(" ");
        $("#q").value = txt;
        state.q = txt;
        renderGrid();
      };
      rec.onend = () => { listening = false; mic.classList.remove("listening"); label.textContent = "Segure para falar"; hint.innerHTML = hintHTML; };
      rec.onerror = (e) => { if (e.error === "not-allowed") toast("Permita o microfone para buscar por voz"); };
      try { rec.start(); } catch { return; }
      listening = true;
      mic.classList.add("listening");
      label.textContent = "Ouvindo…";
      hint.textContent = "Fale o que aconteceu. Solte o botão quando terminar.";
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
    const nav = $(".nav");
    const dock = $(".dock");
    const io = new IntersectionObserver(([e]) => {
      nav.classList.toggle("stuck", !e.isIntersecting);
      dock.classList.toggle("show", !e.isIntersecting);
    }, { rootMargin: "-80px 0px 0px 0px" });
    io.observe($(".hero-inner"));

    const links = $$("[data-spy]");
    const spy = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.dataset.spy === e.target.id));
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["contatos", "praias", "eventos", "dicas"].forEach((id) => spy.observe(document.getElementById(id)));
  }

  /* =========================================================
     EVENTOS DE UI
     ========================================================= */
  let qT;
  $("#q").addEventListener("input", (e) => {
    clearTimeout(qT);
    qT = setTimeout(() => { state.q = e.target.value; renderGrid(); }, 80);
  });
  $("#q").addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.target.value = ""; state.q = ""; renderGrid(); }
    if (e.key === "Enter") { const first = $("#grid [data-open]"); if (first && state.q) openService(first.dataset.open); }
  });
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-cat].chip, [data-open], [data-copy], [data-share], .hint-chip, #sosOpen, #sosOpen2");
    if (!t) return;
    if (t.classList.contains("chip")) { state.cat = t.dataset.cat; renderGrid(); }
    else if (t.dataset.open) { e.preventDefault(); openService(t.dataset.open); }
    else if (t.dataset.copy) copy(t.dataset.copy);
    else if (t.dataset.share) share(t.dataset.share);
    else if (t.classList.contains("hint-chip")) { $("#q").value = t.textContent; state.q = t.textContent; state.cat = "todos"; renderGrid(); $("#q").focus(); }
    else if (t.id === "sosOpen" || t.id === "sosOpen2") openSOS();
  });

  function openFromHash() {
    const m = location.hash.match(/^#s=([\w-]+)/);
    if (m) openService(m[1]);
  }
  window.addEventListener("hashchange", openFromHash);

  /* =========================================================
     INÍCIO
     ========================================================= */
  $("#ftSeason").textContent = D.temporada;
  $("#heroSeason").textContent = D.temporada;
  const [ay, am, ad] = D.atualizadoEm.split("-");
  $("#ftUpdated").textContent = `${ad}/${am}/${ay}`;

  renderSOS();
  renderGrid();
  renderBeaches();
  renderEvents();
  applySun();
  updateSky();
  buildAlerts();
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
