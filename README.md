# Painel Porto Belo

Guia de utilidade pública para a temporada de verão em Porto Belo/SC: para quem ligar em cada situação, condições do mar em tempo real, praias, eventos e dicas de segurança.

Site estático, sem framework e sem build: HTML, CSS e JavaScript puros. Abre direto no navegador e pode ser hospedado de graça (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## O que tem

- **Identidade visual oficial de Porto Belo**: logotipo, paleta (Sol, Cultura, Areia, Natureza, Mar, Pesca), tipografia IBM Plex Sans, tagline "Belo de ver. Melhor de viver." e as ilustrações do manual (tucano, onda, feira, camarão, igreja, boi, barco e ondas).
- **Topo que muda com o dia**: amanhecer (Pesca), dia (Sol), pôr do sol (Cultura) e noite (Mar) seguem o horário real de Porto Belo, e o logo troca de cor junto.
- **"Agora na orla"**: temperatura, sensação térmica, água do mar, ondas, índice UV, vento, nascer e pôr do sol. Os dados vêm da Open-Meteo, que é grátis e não pede chave. Sem internet, o nascer e o pôr do sol são calculados no próprio aparelho.
- **Alertas que mudam sozinhos**: trovoada, mar agitado, sol forte (com contagem até as 16h), noite e animal marinho.
- **Discagem rápida**: 193, 192, 190 e 185 no topo, botão SOS e barra fixa no celular.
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
js/data.js            TODOS os dados (telefones, praias, eventos), o único arquivo que você precisa editar no dia a dia
js/app.js             lógica
sw.js                 modo offline
manifest.webmanifest  instalação como app
assets/icon.svg       ícone (sol da marca)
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

**Outros pontos:**

- [ ] Eventos de Natal e Réveillon: preencher `eventos` em `js/data.js` quando a Prefeitura divulgar.
- [ ] Praias: conferir os textos e acrescentar outras (Baixio, Estaleiro etc.) se quiser.
- [ ] Ao publicar uma atualização, trocar `VERSION` em `sw.js` (ex.: `pb-v2`) para os celulares baixarem a versão nova.
- [ ] Atualizar `atualizadoEm` em `js/data.js`.
