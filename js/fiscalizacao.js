/* Painel Porto Belo — Fiscalização de Praias (vista do cidadão)
   Abre por endereço: #fiscalizacao, #fiscalizacao/abrir, #fiscalizacao/acompanhar, #fiscalizacao/regras.
   Não altera o SOS nem a barra de emergência: eles continuam visíveis nesta vista. */
(() => {
  "use strict";
  let lang = "pt";
  try { if (localStorage.getItem("pb_lang") === "es") lang = "es"; } catch {}
  const t = (pt, es) => (lang === "es" ? es : pt);
  const $ = (s, el = document) => el.querySelector(s);
  const icon = (id, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;

  const view = $("#fiscalizacao");
  const body = $("#fiscView");
  const home = [$(".hero"), $("main:not(.fisc)")];
  const navLink = $('[data-route-link="fiscalizacao"]');
  let current = null;

  /* ---------- Rotas ---------- */
  function route() {
    const m = location.hash.match(/^#fiscalizacao(?:\/([\w-]+))?/);
    return m ? (m[1] || "inicio") : null;
  }

  const OPTIONS = [
    {
      id: "abrir", ico: "megaphone", c: "cultura",
      title: ["Abrir chamado", "Abrir solicitud"],
      text: ["Som alto, lixo, churrasqueira, ocupação irregular da areia e outras situações. Leva poucos minutos.",
        "Ruido fuerte, basura, parrillas, ocupación irregular de la arena y otras situaciones. Toma pocos minutos."],
    },
    {
      id: "acompanhar", ico: "track", c: "mar",
      title: ["Acompanhar chamado", "Seguir solicitud"],
      text: ["Consulte a situação com o número do protocolo e o código de acesso.",
        "Consulta el estado con el número de protocolo y el código de acceso."],
    },
    {
      id: "regras", ico: "rules", c: "natureza",
      title: ["O que pode e o que não pode na praia", "Qué se puede y qué no en la playa"],
      text: ["Regras para a areia, o comércio e o mar, com a base legal de cada uma.",
        "Reglas para la arena, el comercio y el mar, con la base legal de cada una."],
    },
  ];
  const L = (pair) => t(pair[0], pair[1]);

  function renderHome() {
    return `
      <ul class="fisc-options" role="list">
        ${OPTIONS.map((o, i) => `
          <li style="animation-delay:${i * 60}ms">
            <a class="fisc-option" href="#fiscalizacao/${o.id}" style="--c:var(--${o.c})">
              <span class="fisc-option-ico">${icon(o.ico)}</span>
              <span class="fisc-option-body">
                <strong>${L(o.title)}</strong>
                <span>${L(o.text)}</span>
              </span>
              <span class="fisc-option-go">${icon("arrow")}</span>
            </a>
          </li>`).join("")}
      </ul>`;
  }

  // Telas das próximas etapas (Tasks 02, 04 e 09). Ficam como aviso até serem construídas.
  function renderPending(id) {
    const o = OPTIONS.find((x) => x.id === id);
    return `
      <div class="fisc-panel" style="--c:var(--${o.c})">
        <span class="fisc-option-ico">${icon(o.ico)}</span>
        <h2 tabindex="-1">${L(o.title)}</h2>
        <p>${t("Esta parte está em construção.", "Esta sección está en construcción.")}</p>
        <a class="btn btn-ghost" href="#fiscalizacao">${icon("arrow", "ico ico-back")}${t("Voltar às opções", "Volver a las opciones")}</a>
      </div>`;
  }

  // Task 11: chamado administrativo não substitui emergência. O botão abre o mesmo SOS do painel ([data-sos]).
  function emergencyNotice() {
    const nums = [["193", t("Bombeiros", "Bomberos")], ["190", t("Polícia", "Policía")], ["192", "SAMU"], ["185", t("No mar", "En el mar")]];
    return `
      <aside class="fisc-sos" role="note" aria-labelledby="fiscSosTitle">
        <span class="fisc-sos-ico" aria-hidden="true">${icon("lifebuoy")}</span>
        <div class="fisc-sos-body">
          <strong id="fiscSosTitle">${t("Chamado não é emergência", "Una solicitud no es una emergencia")}</strong>
          <p>${t("A fiscalização não atende na hora. Perigo agora (afogamento, briga, pessoa ferida, fogo, barco em risco)? Use o SOS.",
            "La fiscalización no atiende al instante. ¿Peligro ahora (ahogamiento, pelea, persona herida, fuego, barco en riesgo)? Usa el SOS.")}</p>
          <p class="fisc-sos-nums">${nums.map(([n, l]) => `<a href="tel:${n}" aria-label="${t("Ligar", "Llamar al")} ${n}, ${l}"><b>${n}</b> ${l}</a>`).join("")}</p>
        </div>
        <button type="button" class="fisc-sos-btn" data-sos><span class="pulse-dot" aria-hidden="true"></span>${t("Abrir SOS", "Abrir SOS")}</button>
      </aside>`;
  }

  function render() {
    const r = route();
    if (!r) return;
    const page = r === "inicio" || !OPTIONS.some((o) => o.id === r) ? renderHome() : renderPending(r);
    body.innerHTML = emergencyNotice() + page;
    document.title = `${t("Fiscalização de Praias", "Fiscalización de Playas")} · Porto Belo`;
  }

  function show() {
    const r = route();
    const inFisc = r !== null;
    view.hidden = !inFisc;
    home.forEach((el) => { if (el) el.hidden = inFisc; });
    navLink?.classList.toggle("active", inFisc);
    if (inFisc) navLink?.setAttribute("aria-current", "page");
    else navLink?.removeAttribute("aria-current");

    if (inFisc) {
      const changed = r !== current;
      current = r;
      render();
      if (changed) {
        window.scrollTo(0, 0);
        const target = r === "inicio" ? $("#fiscTitle") : $("h2", body);
        target?.focus({ preventScroll: true });
      }
      return;
    }
    if (current !== null) {
      // Saindo da fiscalização: volta o título e leva até a seção pedida (ex.: #contatos).
      current = null;
      document.title = t("Painel Porto Belo · Para quem ligar na temporada", "Porto Belo · A quién llamar en temporada");
      const id = location.hash.slice(1);
      const el = id && !id.startsWith("s=") ? document.getElementById(id) : null;
      if (el && el !== document.body) el.scrollIntoView();
      else window.scrollTo(0, 0);
    }
  }

  window.addEventListener("hashchange", show);
  // Ao abrir um contato pelo SOS, o painel troca o endereço para #s=… e o limpa ao fechar.
  // Dentro da fiscalização, devolve o endereço da tela atual (sem mexer no SOS).
  $("#sheet")?.addEventListener("close", () => {
    if (current === null || location.hash.startsWith("#fiscalizacao")) return;
    if (location.hash && !location.hash.startsWith("#s=")) return;
    history.replaceState(null, "", `${location.pathname}${location.search}#fiscalizacao${current === "inicio" ? "" : "/" + current}`);
  });
  document.addEventListener("pb:lang", (e) => {
    lang = e.detail === "es" ? "es" : "pt";
    if (current !== null) render();
  });
  show();
})();
