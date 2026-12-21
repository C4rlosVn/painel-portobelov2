# Fiscalização de Praias — planejamento

Branch: `fiscalizacao-praias` (nada vai para a `main` sem PR aprovado).

## Escopo da versão 1 (WhatsApp)

O cidadão monta, no próprio celular, uma mensagem organizada para a fiscalização e envia pelo WhatsApp. Nada é gravado em servidor. Por isso o painel **nunca** diz que o chamado foi registrado e não gera protocolo.

Experiência inspirada no Painel Itapema, com a identidade visual da Prefeitura de Porto Belo (cores, IBM Plex Sans e ilustrações do manual de marca). Nenhuma lei, telefone, horário ou informação administrativa de Itapema foi usada.

### Fluxo

1. Filtro **Fiscalização** nos contatos, botão **ABRIR CHAMADO** na página inicial ou aba **Fiscalização de Praias** no menu.
2. "O que está acontecendo?": 9 cards (ilustração, título, órgão, contato, **Ver opções**) e aviso de que chamado não é emergência, com o SOS.
3. **Ver opções** abre a janela "Comunicar possível irregularidade" (de baixo para cima no celular), sem sair da página.
4. Tipo de ocorrência em botões grandes; ao escolher, aparece a orientação legal resumida e **Consultar legislação**.
5. Formulário: praia, local, rua ou referência, observações, data e hora (preenchidas), fotos (câmera ou galeria), localização (GPS só ao tocar; mapa para ajustar; preenchimento manual se recusar).
6. **PREPARAR MENSAGEM**: prévia editável, **Abrir WhatsApp com mensagem** (`wa.me` com texto codificado), **Copiar**, **Editar informações** e **Ligar** (só com telefone cadastrado). Aviso de que as fotos vão manualmente.

Links diretos: `#fiscalizacao` abre os cards; `#f=som`, `#f=fogo`, `#f=comercio`, `#f=ambiente`, `#f=veiculos`, `#f=nautica`, `#f=pesca`, `#f=animais`, `#f=outros` abrem a janela do card.

## Onde editar

| Arquivo | O quê |
|---|---|
| `js/fiscalizacao-contatos.js` | Setores, WhatsApp, telefone, horário, `ativo`, data da confirmação e o setor `padrao`. |
| `js/fiscalizacao-regras.js` | Cards, opções, setor de cada card, orientações legais, tipos de regra, normas (links), penalidades e praias com coordenadas. |

### Encaminhamento

Para cada ocorrência: setor da opção → setor do card → setor `padrao`. Usa o primeiro que estiver `ativo: true` com número. Sem nenhum ativo, o WhatsApp abre sem destinatário e o botão de ligar fica desativado com o aviso "Telefone ainda não cadastrado".

Hoje só **Fiscalização de Praias** está ativa, com WhatsApp (47) 98818-3001, então todos os cards vão para ela. Os setores sugeridos por card (a validar):

| Card | Setor sugerido |
|---|---|
| Som e perturbação do sossego | Fiscalização de Posturas |
| Churrasco, fogueira e acampamento | Fiscalização de Praias |
| Comércio e ocupação da areia | Fundação Municipal de Turismo |
| Meio ambiente e limpeza | FAMAP |
| Veículos na praia | Guarda Municipal |
| Atividades náuticas | Autoridade marítima |
| Pesca e atividades esportivas | Fiscalização de Praias |
| Animais na praia | Fiscalização de Posturas |
| Outras ocorrências | Fiscalização de Praias |

### Regras

Fonte: guia "O que pode na praia?" (Porto Belo, verão 2026/2027) e as normas que ele cita: Lei 1.815/2010, Lei 2.709/2018, LC 35/2011, Decretos 1.988/2018, 2.313/2019 e 4.355/2026, Edital FUMTUR 002/2024, Plano de Manejo da APA Ponta do Araçá e Lei Estadual 19.764/2026.

Cada regra tem um tipo, mostrado com cor própria: proibição legal, restrição de horário, permitido com condições, depende de licença, recomendação e orientação. Multas só aparecem onde a norma as prevê (Lei 1.815/2010). Não são tratados como infração automática: caixa de som por si só, animais na praia, esportes sem norma específica, vidro quando só há recomendação e tendas dentro das condições permitidas.

## Arquitetura para o futuro (não implementado)

`chamado()` em `js/fiscalizacao.js` devolve os dados estruturados (categoria, ocorrência, setor sugerido, praia, local, referência, observações, data e hora, coordenadas e origem, número de fotos, idioma), separados do texto da mensagem. As fotos ficam como arquivos na memória da página. Para evoluir:

- **Supabase**: gravar `chamado()` numa tabela com RLS (inserção anônima, leitura só para fiscais) e as fotos no Storage; só então mostrar "chamado registrado" com protocolo gerado no servidor.
- **Protocolo**: sequência no banco (ex. `PB-PRAIA-AAAA-NNNNNN`), nunca no navegador.
- **Painel administrativo e app do fiscal**: autenticação, fila por setor, mapa em tempo real com as coordenadas, mudança de status.
- **BBgove e relatórios**: exportar a partir do banco, com o mesmo esquema de `chamado()`.

Nenhuma chave administrativa pode ir para o código do site.

## Testes

```
npm install --no-save --no-package-lock playwright
node --test tests/painel.test.cjs tests/fiscalizacao.test.cjs
```

`tests/fiscalizacao.test.cjs` cobre: configuração consistente, filtro e botão, as 9 janelas, orientação legal, validação, GPS e mapa, fotos, texto e codificação da mensagem, edição, ausência de "registrado"/"protocolo", espanhol (mensagem segue em português), ocorrência urgente com SOS, larguras de 320 a 1366 px e o caso sem WhatsApp confirmado e com GPS recusado.
