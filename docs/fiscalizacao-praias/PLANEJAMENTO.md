# Fiscalização de Praias — planejamento

Branch: `fiscalizacao-praias` (criada a partir da `main` em 21/12/2026). Nada vai direto para a `main` nem para produção.

## O que existe hoje (análise do repositório)

- Site estático, sem build: `index.html` (uma página com seções), `css/styles.css`, `js/data.js` (dados em PT), `js/es.js` (traduções por ID), `js/app.js` (lógica num único IIFE), `sw.js` (offline, cache `pb-v5`), `manifest.webmanifest`.
- Idiomas: textos fixos com `data-es` no HTML; textos gerados em JS com `t(pt, es)`; idioma salvo em `localStorage.pb_lang`. A troca de idioma não recarrega a página.
- SOS: botão `#sosOpen`, barra fixa `.dock` (193/192/190/185), linha `#sosRow` e atalhos `#beachSOS`. **Não será alterado.**
- Identidade visual: paleta Sol, Cultura, Areia, Natureza, Mar, Pesca; IBM Plex Sans; ilustrações em `assets/marca/`; ícones como `<symbol id="i-…">` no fim do `index.html`.
- Praias cadastradas em `js/data.js`: Perequê, Centro, Ilha de Porto Belo, Caixa d'Aço e Araçá (sem coordenadas).
- Testes de interface com Playwright em `tests/painel.test.cjs` (larguras de 320 a 1366, PT/ES, links do SOS).
- Contato de "Fiscalização" existe em `data.js` com `ativo: false` (sem número oficial).

## Decisões de arquitetura

- **Cidadão**: o módulo fica dentro do `index.html` como uma "vista" aberta por endereço (`#fiscalizacao`, `#fiscalizacao/abrir`, `#fiscalizacao/acompanhar`, `#fiscalizacao/regras`). Assim o menu, o seletor de idioma, o SOS e a barra de emergência continuam os mesmos, sem duplicar código.
- Código novo em arquivos próprios: `js/fiscalizacao-dados.js` (ocorrências, regras e textos PT/ES), `js/fiscalizacao.js` (telas e formulário), `css/fiscalizacao.css`.
- Única mudança em `app.js`: avisar os outros scripts quando o idioma muda (um evento `pb:lang`). O resto do arquivo fica como está.
- **Administração**: página separada `admin.html`, fora do menu e sem indexação, com login.
- **Mapa**: Leaflet + OpenStreetMap, com os arquivos do Leaflet guardados no próprio repositório (funciona no modo offline e não depende de CDN).
- **Backend**: Supabase.
  - O cidadão **não grava direto nas tabelas**. O envio passa por uma Edge Function (`abrir-chamado`) que valida os dados, aplica limite de envios, gera o protocolo e o código de acesso e devolve só depois de gravar.
  - O acompanhamento passa por outra função (`consultar-chamado`), que exige protocolo + código de acesso e devolve só status e linha do tempo pública. Nada de dados pessoais, fotos ou anotações internas.
  - Anexos em bucket **privado**, com upload por URL assinada e validação de tipo e tamanho.
  - Servidores entram com Supabase Auth; perfis (administrador, gestor, fiscal, setor) controlados por RLS.
  - No front só vai a chave pública (publishable). A chave de serviço fica apenas nas Edge Functions.
- **Protocolo**: `PB-PRAIA-AAAA-NNNNNN`, sequência por ano no Postgres. Nunca é gerado no aparelho.
- **Sem conexão**: o rascunho fica salvo no aparelho e o envio só é feito com internet. O site não mostra protocolo nem "enviado" sem a confirmação do servidor.

## Referência legal

PDF "O que pode na praia?" (guia informativo independente, consulta em 21/12/2026). Fontes citadas: Lei federal 7.661/1988; Decreto 1.988/2018; Decreto 2.313/2019; Lei municipal 1.815/2010 (e Lei 2.709/2018); LC 35/2011 (Código de Posturas), arts. 57, 62 e 63; Edital FUMTUR 002/2024; Decreto 4.355/2026; Plano de Manejo da APA da Ponta do Araçá; Lei estadual 19.764/2026; Lei federal 11.126/2005.

Cada orientação será marcada como **Proibido**, **Permitido com restrição/condição** ou **Recomendação/orientação**, só com o que o PDF sustenta. Onde o PDF diz que não há artigo localizado (ex.: horário dos jogos na areia; pets na areia), o texto fala em orientação, nunca em infração ou multa.

## Ordem de execução

A ordem abaixo deixa o que não depende do banco primeiro. Cada task é concluída e testada antes da próxima.

| # | Task | Depende de |
|---|---|---|
| 01 | Nova aba no menu, destaque na página inicial e página com as 3 opções | — |
| 11 | Aviso de que chamado não é emergência, com o SOS em destaque | 01 |
| 09 | "O que pode e o que não pode na praia?" (verde/amarelo/vermelho) | 01 |
| 02 | Tipos de ocorrência em cards, com orientação e classificação legal | 09 |
| 03 | Formulário em 5 etapas (Leaflet, GPS, alfinete, fotos, vídeo) — ainda sem envio real | 02 |
| 08 | Supabase: tabelas, migrations, RLS, bucket privado, Edge Functions, auditoria e limite de envios | decisões abaixo |
| 04 | Envio real, protocolo e acompanhamento com código de acesso | 03, 08 |
| 07 | Encaminhamento por tipo de ocorrência, configurável | 08 |
| 05 | Painel administrativo (indicadores, tabela, filtros, ficha do chamado, histórico) | 08, 07 |
| 06 | Mapa administrativo com alfinetes por status/prioridade e mapa de calor | 05 |
| 10 | Acabamento visual (contraste ao sol, animações, progresso) — aplicado ao longo das tasks | — |
| 12 | Testes completos (desktop/celular, PT/ES, GPS, anexos, protocolo, permissões, offline, regressão) | todas |

## Decisões pendentes (Prefeitura / equipe)

1. Conta e projeto Supabase: qual conta e qual organização serão usadas.
2. Chamado anônimo: liberado ou não. Até haver decisão, fica desligado por configuração.
3. Setor padrão de cada tipo de ocorrência (Task 07): a sugestão inicial precisa ser validada pela Prefeitura.
4. Coordenadas e limites das praias: o projeto só tem nomes. As posições iniciais serão aproximadas e precisam ser conferidas.
5. Proteção contra robôs: limite por aparelho/IP já entra; um captcha (Cloudflare Turnstile ou hCaptcha) precisa de conta própria.
6. Prazo de guarda dos dados pessoais e texto de privacidade (LGPD).
