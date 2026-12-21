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

  function render() {
    const r = route();
    if (!r) return;
    body.innerHTML = r === "inicio" || !OPTIONS.some((o) => o.id === r) ? renderHome() : renderPending(r);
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
  document.addEventListener("pb:lang", (e) => {
    lang = e.detail === "es" ? "es" : "pt";
    if (current !== null) render();
  });
  show();
})();
