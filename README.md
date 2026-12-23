# Painel Porto Belo

Guia de utilidade pública para a temporada de verão em Porto Belo/SC: para quem ligar em cada situação, condições do mar em tempo real, praias, eventos e dicas de segurança.

Site estático, sem framework e sem build: HTML, CSS e JavaScript puros. Abre direto no navegador e pode ser hospedado de graça (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## O que tem

- **Português e espanhol** na barra superior. O idioma fica salvo no aparelho. A busca reconhece os dois idiomas e o microfone usa o idioma selecionado.
- **Emergências na praia** no início e dentro do SOS fixo. Os atalhos incluem afogamento, criança perdida ou encontrada, água-viva, insolação, embarcação em perigo e animal marinho.
- **Identidade visual oficial de Porto Belo**: logotipo, paleta (Sol, Cultura, Areia, Natureza, Mar, Pesca), tipografia IBM Plex Sans, tagline "Belo de ver. Melhor de viver." e as ilustrações do manual (tucano, onda, feira, camarão, igreja, boi, barco e ondas).
- **Topo que muda com o dia**: amanhecer (Pesca), dia (Sol), pôr do sol (Cultura) e noite (Mar) seguem o horário real de Porto Belo, e o logo troca de cor junto.
- **"Agora na orla"**: temperatura, sensação térmica, água do mar, ondas, índice UV, vento, nascer e pôr do sol. Os dados vêm da Open-Meteo, que é grátis e não pede chave. Sem internet, o nascer e o pôr do sol são calculados no próprio aparelho.
- **Alertas que mudam sozinhos**: trovoada, mar agitado, sol forte (com contagem até as 16h), noite e animal marinho.
- **Discagem rápida** com 193, 192, 190 e 185. A barra do celular fica visível desde a abertura. O SOS também oferece acesso à Defesa Civil.
- **Contatos por situação de praia e temporada**: Na água (afogamento, água-viva, embarcação, animal marinho), Na areia e na orla (criança perdida, insolação, furto, Guarda Municipal), Cidade e estrada (golpe do aluguel, água, luz, comida estragada, temporal, BR-101, Prefeitura) e Apoio e denúncia.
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
js/data.js            telefones, serviços, praias e eventos em português
js/es.js              textos dos serviços e praias em espanhol, por ID
js/app.js             lógica
js/fiscalizacao.js            Fiscalização de Praias: cards, janela, formulário e mensagem
js/fiscalizacao-regras.js     ocorrências, orientações legais, normas e praias (editável)
js/fiscalizacao-contatos.js   destinos por setor: WhatsApp, telefone, ativo (editável)
css/fiscalizacao.css          visual da Fiscalização de Praias
vendor/leaflet/               mapa (Leaflet 1.9.4), carregado só ao marcar o local
docs/fiscalizacao-praias/     planejamento do módulo
sw.js                 modo offline
deploy/compose.yml    publicação em servidor com Docker (docs/PUBLICACAO.md)
manifest.webmanifest  instalação como app
assets/icon.svg       ícone (sol da marca)
assets/fonts/         IBM Plex Sans servida pelo próprio site (licença SIL OFL)
assets/marca/         ilustrações vetoriais extraídas do manual de identidade visual
```

## Identidade visual

| Cor | Hex | Uso no site |
|---|---|---|
| Sol | `#FFCB04` | topo de dia, serviços, UV |
| Cultura | `#F15A30` | logo, emergências, eventos, rodapé |
| Areia | `#FFF0D9` | fundos de seção |
| Natureza | `#00A77E` | saúde, balneabilidade |
| Mar | `#0072BC` | segurança, dicas, topo à noite |
| Pesca | `#00BFD7` | mar e animais, topo ao amanhecer |

O logotipo está embutido no `index.html` como símbolo SVG (`#pb-logo`) e herda a cor via CSS (`color`).

> **Uso da marca:** logotipo, tagline e ilustrações são da Prefeitura de Porto Belo. Antes de publicar, garanta autorização formal da Prefeitura (ou que o site seja publicado por ela).

## Rodar localmente

```bash
python3 -m http.server 8000
```

Depois abra http://localhost:8000.

## Manter os dois idiomas

- Use o mesmo ID em `js/data.js` e `js/es.js`. A descrição em português é usada se faltar uma tradução. Os botões de ligação e os destinos do WhatsApp usam os dados de `js/data.js`. Confira também os horários e números citados nos textos traduzidos.
- Os nomes próprios das praias e os endereços de mapas ficam em português. Em eventos, o objeto opcional `es` permite traduzir `titulo`, `descricao` e `local`.
- As traduções dos textos fixos estão em `data-es` no HTML e as das mensagens geradas em JavaScript usam `t(pt, es)`.
- O idioma fica em `localStorage` com a chave `pb_lang`. O site abre em português na primeira visita. Voz, mapas, condições atualizadas e links externos podem depender de conexão. As chamadas precisam de rede telefônica.

## Testes de interface

Com Node.js 20 ou posterior, instale o Playwright para desenvolvimento e execute os testes. O painel continua funcionando sem instalação.

```bash
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node --test tests/painel.test.cjs tests/fiscalizacao.test.cjs
```

Para usar um Chromium já instalado, defina `CHROMIUM_PATH` com o caminho do executável. Os testes conferem os destinos dos botões sem discar e simulam o reconhecimento de voz.

## Checklist antes de publicar

Os contatos nacionais e estaduais também devem ser **confirmados em canal oficial** antes de divulgar:

- [ ] 0800 642 3341: Projeto de Monitoramento de Praias (UNIVALI). Confirmar que cobre Porto Belo.
- [ ] 0800 048 0196: Celesc, falta de energia.
- [ ] 181: Disque Denúncia SC.
- [ ] Link da Delegacia Virtual SC: `delegaciavirtual.sc.gov.br`.
- [ ] 40199: SMS de alertas da Defesa Civil.

**Contatos locais ativados** (fontes: site da Prefeitura de Porto Belo e, para o SAMAE, notícias de out/nov 2026). Confirme por telefone antes de divulgar:

- [ ] Guarda Municipal: WhatsApp (47) 99209-2034, das 8h às 22h. Fonte: notícia da Prefeitura.
- [ ] Vigilância Sanitária: (47) 3369-9048 e WhatsApp de plantão (47) 98828-0495. Fonte: página "Locais e Endereços" da Prefeitura. **Confirmar se o WhatsApp é mesmo da Vigilância** ou da fiscalização em geral.
- [ ] SAMAE (água e esgoto): 0800 123 0477, WhatsApp (47) 98431-0515, fixo (47) 3514-0097. Fonte: notícias de imprensa local, não página oficial.
- [ ] Prefeitura (central): (47) 3369-4111, seg. a sex., 8h–12h e 13h–17h. Ouvidoria: WhatsApp (47) 98869-2817, das 8h às 14h.

**Ainda desativados** (`ativo: false` em `js/data.js`), sem número oficial encontrado. Até lá, a busca leva para "Prefeitura e Ouvidoria":

- [ ] Fiscalização (ambulantes, som, faixa de areia)
- [ ] Assistência Social / abordagem social (CRAS/CREAS)
- [ ] Bem-estar animal (cães e gatos)

**Fiscalização de Praias** (`js/fiscalizacao-contatos.js`): cada setor só recebe chamados com `ativo: true` e número preenchido. Sem destino ativo, o WhatsApp abre para o cidadão escolher o contato.

- [x] Fiscalização de Praias: WhatsApp (47) 8818-3001 (destino padrão de todos os cards).
- [ ] Fiscalização de Praias: telefone para ligar (o botão "Ligar" fica desativado até preencher).
- [ ] Fiscalização de Posturas, Guarda Municipal, FAMAP, Fundação Municipal de Turismo, Vigilância Sanitária, Autoridade marítima e Ouvidoria: WhatsApp e telefone de cada um, se forem receber chamados direto.
- [ ] Conferir qual setor responde por cada card (`setor` em `js/fiscalizacao-regras.js`).

**Outros pontos:**

- [ ] Eventos de Natal e Réveillon: preencher `eventos` em `js/data.js` quando a Prefeitura divulgar.
- [ ] Praias: conferir os textos e acrescentar outras (Baixio, Estaleiro etc.) se quiser.
- [ ] Ao publicar uma atualização, trocar `VERSION` em `sw.js` (ex.: `pb-v2`) para os celulares baixarem a versão nova.
- [ ] Atualizar `atualizadoEm` em `js/data.js`.
