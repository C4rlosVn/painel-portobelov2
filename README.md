# Painel Porto Belo

Guia de utilidade pública para a temporada de verão em Porto Belo/SC: para quem ligar em cada situação, condições do mar em tempo real, praias, eventos e dicas de segurança.

Site estático, sem framework e sem build: HTML, CSS e JavaScript puros. Abre direto no navegador e pode ser hospedado de graça (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## O que tem

- **Céu dinâmico no topo**: amanhecer, dia, pôr do sol e noite seguem o horário real de Porto Belo, e o sol (ou a lua) se move no céu.
- **"Agora na orla"**: temperatura, sensação térmica, água do mar, ondas, índice UV, vento, nascer e pôr do sol. Os dados vêm da Open-Meteo, que é grátis e não pede chave. Sem internet, o nascer e o pôr do sol são calculados no próprio aparelho.
- **Alertas que mudam sozinhos**: trovoada, mar agitado, sol forte (com contagem até as 16h), noite e animal marinho.
- **Discagem rápida**: 193, 192, 190 e 185 no topo, botão SOS e barra fixa no celular.
- **Busca inteligente por texto ou voz**: entende "afogando", "som alto", "sem luz", "criança perdida", sem precisar de acento.
- **Ficha de cada contato**: quando ligar, o que dizer na ligação, ligar, copiar número e compartilhar link direto (ex.: `/#s=pmp`).
- **Praias**: mapa e botão "Como chegar" para cada praia, mais o link para a balneabilidade do IMA/SC.
- **Eventos**: contagem regressiva para o Réveillon e lista de eventos editável.
- **Funciona offline** depois da primeira visita (service worker) e pode ser instalado como app no celular.
- **Sem rastreadores** e sem coleta de dados.

## Estrutura

```
index.html            página
css/styles.css        visual
js/data.js            TODOS os dados (telefones, praias, eventos), o único arquivo que você precisa editar no dia a dia
js/app.js             lógica
sw.js                 modo offline
manifest.webmanifest  instalação como app
assets/icon.svg       ícone
```

## Rodar localmente

```bash
python3 -m http.server 8000
```

Depois abra http://localhost:8000.

## Checklist antes de publicar

Os 14 contatos ativos são números nacionais ou estaduais. Mesmo assim, **confirme cada um em canal oficial** antes de divulgar:

- [ ] 0800 642 3341: Projeto de Monitoramento de Praias (UNIVALI). Confirmar que cobre Porto Belo.
- [ ] 0800 048 0196: Celesc, falta de energia.
- [ ] 181: Disque Denúncia SC.
- [ ] Link da Delegacia Virtual SC: `delegaciavirtual.sc.gov.br`.
- [ ] 40199: SMS de alertas da Defesa Civil.

**Contatos locais da Prefeitura**: já estão em `js/data.js`, mas desativados (`ativo: false`) porque não confirmei os números. Para ativar, preencha `tel` e troque para `ativo: true`:

- [ ] Guarda Municipal
- [ ] Fiscalização (ambulantes, som, faixa de areia)
- [ ] Vigilância Sanitária
- [ ] Assistência Social / abordagem social
- [ ] Bem-estar animal (cães e gatos)
- [ ] Água e esgoto

**Outros pontos:**

- [ ] Eventos de Natal e Réveillon: preencher `eventos` em `js/data.js` quando a Prefeitura divulgar.
- [ ] Praias: conferir os textos e acrescentar outras (Baixio, Estaleiro etc.) se quiser.
- [ ] Ao publicar uma atualização, trocar `VERSION` em `sw.js` (ex.: `pb-v2`) para os celulares baixarem a versão nova.
- [ ] Atualizar `atualizadoEm` em `js/data.js`.
