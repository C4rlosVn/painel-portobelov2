/* =========================================================
   Fiscalização de Praias — OCORRÊNCIAS E REGRAS
   ---------------------------------------------------------
   Fonte: guia "O que pode na praia?" (Porto Belo, verão 2026/2027,
   consulta em 21/12/2026) e as normas que ele cita. Nada aqui vem de
   outro município.

   Ao editar:
   - Não acrescente lei, artigo ou multa sem conferir no texto oficial.
   - Cada regra tem um `tipo` que diferencia:
       proibicao     proibição prevista em norma
       horario       restrição de horário
       restricao     permitido, com condições
       licenca       depende de licença, autorização ou credenciamento
       recomendacao  orientação ou recomendação, sem infração definida
       orientacao    sem norma específica no guia; a fiscalização avalia
   - `urgente: true` mostra o aviso para usar o SOS em caso de risco imediato.
   - Textos em pares [português, espanhol].
   ========================================================= */

window.PB_FISC_REGRAS = {
  fonte: {
    titulo: "Guia “O que pode na praia?” — Porto Belo, verão 2026/2027 (consulta em 21/12/2026)",
    tituloES: "Guía “¿Qué se puede en la playa?” — Porto Belo, verano 2026/2027 (consulta del 21/12/2026)",
  },

  tipos: {
    proibicao: ["Proibição legal", "Prohibición legal"],
    horario: ["Restrição de horário", "Restricción de horario"],
    restricao: ["Permitido com condições", "Permitido con condiciones"],
    licenca: ["Depende de licença ou autorização", "Requiere licencia o autorización"],
    recomendacao: ["Recomendação", "Recomendación"],
    orientacao: ["Orientação", "Orientación"],
  },

  normas: {
    lei7661: { nome: "Lei federal nº 7.661/1988", url: "https://www.planalto.gov.br/ccivil_03/leis/l7661.htm" },
    lei1815: { nome: "Lei Municipal nº 1.815/2010", url: "https://leis.org/municipais/sc/porto-belo/lei/lei-ordinaria/2010/1815/lei-ordinaria-n-1815-2010-regulamenta-a-pratica-de-atividades-em-areas-publicas-e-na-zona-costeira-do-municipio-de-porto" },
    lc35: { nome: "Lei Complementar nº 35/2011 (Código de Posturas)", nomeES: "Ley Complementaria nº 35/2011 (Código de Posturas)", url: "https://leis.org/municipais/sc/porto-belo/lei/lei-complementar/2011/35/lei-complementar-n-35-2011-dispoe-sobre-o-codigo-de-posturas-do-municipio-de-porto-belo-e-da-outras" },
    dec1988: { nome: "Decreto Municipal nº 1.988/2018", url: "https://www.gov.br/gestao/pt-br/assuntos/patrimonio-da-uniao/destinacao-de-imoveis/arquivos/2019/21-decreto-1988-2018-porto-belo-sc-gestao-de-praias.pdf#page=3" },
    dec2313: { nome: "Decreto Municipal nº 2.313/2019", url: "https://leis.org/vxapb" },
    dec4355: { nome: "Decreto Municipal nº 4.355/2026", url: "https://leis.org/municipais/sc/porto-belo/lei/decreto/2026/4355/decreto-n-4355-2026-determina-os-espacos-destinados-a-pratica-de-atividades-recreativas-com-moto-aquatica-inclusive-aquelas-relacionadas-a-locacao-no-ambito-do-municipio-de-porto-belo-e-da-outras-providencias" },
    edital: { nome: "Edital FUMTUR nº 002/2024", url: "https://portobelo.sc.gov.br/uploads/sites/375/2024/11/Credenciamento-002-2024-FUMTUR-Comercio-de-Praia.pdf#page=13" },
    apa: { nome: "Plano de Manejo da APA da Ponta do Araçá", nomeES: "Plan de Manejo del APA de Ponta do Araçá", url: "https://portobelo.sc.gov.br/uploads/sites/375/2021/11/868284_PLANO_DE_MANEJO___04_Zoneamento_e_Normas___Uso_e_Ocupacao_do_Solo.pdf#page=12" },
    lei19764: { nome: "Lei Estadual nº 19.764/2026", nomeES: "Ley Estadual nº 19.764/2026", url: "https://portalelegis.alesc.sc.gov.br/documentos/PY6E0/download#page=5" },
    lei11126: { nome: "Lei federal nº 11.126/2005", nomeES: "Ley federal nº 11.126/2005", url: "https://planalto.gov.br/ccivil_03/_ato2004-2006/2005/lei/l11126.htm" },
    capitania: { nome: "Capitania dos Portos de Santa Catarina", nomeES: "Capitanía de Puertos de Santa Catarina", url: "https://www.marinha.mil.br/cpsc/moto-aquatica" },
    reportagem: { nome: "Orientação de verão divulgada pela Prefeitura (reportagem de 19/12/2026)", nomeES: "Orientación de verano de la Municipalidad (reportaje del 19/12/2026)", url: "https://destaquejornal.com.br/churrasco-na-areia-e-cachorro-na-praia-veja-o-que-pode-e-o-que-e-proibido-no-litoral-de-sc-neste-verao/" },
  },

  // Multas citadas no guia (Lei 1.815/2010). Use só onde o guia as relaciona.
  penalidades: {
    leve: ["A Lei Municipal nº 1.815/2010 prevê multa de 30 UFRM e apreensão dos bens usados.",
      "La Ley Municipal nº 1.815/2010 prevé una multa de 30 UFRM y la incautación de los bienes utilizados."],
    grave: ["A Lei Municipal nº 1.815/2010 prevê multa de 300 UFRM e apreensão dos bens usados.",
      "La Ley Municipal nº 1.815/2010 prevé una multa de 300 UFRM y la incautación de los bienes utilizados."],
  },

  regras: {
    somExcessivo: {
      tipo: "restricao",
      texto: ["O Código de Posturas proíbe perturbar o sossego com som excessivo ou incômodo, inclusive durante o dia. Ter ou levar uma caixa de som, por si só, não é infração.",
        "El Código de Posturas prohíbe perturbar la tranquilidad con sonido excesivo o molesto, incluso de día. Tener o llevar un parlante, por sí solo, no es una infracción."],
      normas: [["lc35", "art. 63"]],
    },
    sossego: {
      tipo: "proibicao",
      texto: ["O Código de Posturas proíbe perturbar o sossego com som excessivo ou incômodo, inclusive durante o dia. A fiscalização avalia o volume e o incômodo no local.",
        "El Código de Posturas prohíbe perturbar la tranquilidad con sonido excesivo o molesto, incluso de día. La fiscalización evalúa el volumen y la molestia en el lugar."],
      normas: [["lc35", "art. 63"]],
    },
    fogos: {
      tipo: "proibicao",
      texto: ["Em Santa Catarina, é proibido vender, queimar ou soltar fogos de estampido com efeito de tiro. Fogos apenas visuais, sem estampido, são exceção, mas continuam dependendo das autorizações aplicáveis.",
        "En Santa Catarina está prohibido vender, quemar o lanzar fuegos artificiales de estruendo con efecto de disparo. Los fuegos solo visuales, sin estruendo, son la excepción, pero siguen necesitando las autorizaciones aplicables."],
      normas: [["lei19764", "arts. 1º e 2º"]],
    },
    churrasqueira: {
      tipo: "proibicao",
      texto: ["A Lei Municipal nº 1.815/2010 proíbe usar churrasqueira, mesmo portátil, ou equipamento semelhante nas praias e costões.",
        "La Ley Municipal nº 1.815/2010 prohíbe usar parrillas, incluso portátiles, o equipos similares en las playas y costas rocosas."],
      normas: [["lei1815", "art. 1º, II e V"]],
      penalidade: "leve",
    },
    fogueira: {
      tipo: "proibicao",
      texto: ["A Lei Municipal nº 1.815/2010 proíbe acender fogueira nas praias e costões.",
        "La Ley Municipal nº 1.815/2010 prohíbe encender fogatas en las playas y costas rocosas."],
      normas: [["lei1815", "art. 1º, II e V"]],
      penalidade: "leve",
    },
    acampamento: {
      tipo: "proibicao",
      texto: ["É permitido ficar na praia à noite, mas não acampar.",
        "Se puede permanecer en la playa de noche, pero no acampar."],
      normas: [["lei1815", "art. 1º, I"], ["dec1988", "art. 4º, § 5º"]],
      penalidade: "grave",
    },
    tenda: {
      tipo: "horario",
      texto: ["Para lazer particular, tendas e gazebos podem ser montados no dia de uso, sem pedir permissão, e devem ser retirados até as 19h do mesmo dia. Dentro dessas condições, não há irregularidade.",
        "Para uso recreativo particular, las carpas y gazebos pueden montarse el día de uso, sin pedir permiso, y deben retirarse hasta las 19 h del mismo día. Dentro de esas condiciones no hay irregularidad."],
      normas: [["dec1988", "art. 4º, § 5º"], ["lei1815", "art. 1º, I"]],
    },
    ambulante: {
      tipo: "licenca",
      texto: ["O comércio ambulante e a prestação de serviços na praia dependem de autorização municipal, e o licenciado deve respeitar o ponto e os produtos autorizados. Na APA da Ponta do Araçá, o comércio ambulante exige autorização da Prefeitura, ouvido o conselho gestor.",
        "La venta ambulante y la prestación de servicios en la playa requieren autorización municipal, y el autorizado debe respetar el lugar y los productos permitidos. En el APA de Ponta do Araçá, la venta ambulante requiere autorización de la Municipalidad, consultado el consejo gestor."],
      normas: [["edital", "itens 11.2, 11.3 e 11.13"], ["apa", "pp. 11 e 12"]],
    },
    reserva: {
      tipo: "proibicao",
      texto: ["Bares e restaurantes não podem reservar a areia com mesas e cadeiras vazias. Só podem montá-las a pedido do cliente e devem retirá-las após o uso.",
        "Bares y restaurantes no pueden reservar la arena con mesas y sillas vacías. Solo pueden montarlas a pedido del cliente y deben retirarlas después del uso."],
      normas: [["dec1988", "art. 4º, § 6º"], ["dec2313", "arts. 1º e 2º"]],
    },
    cobranca: {
      tipo: "proibicao",
      texto: ["A praia é de uso público: qualquer pessoa pode ficar com a própria cadeira e o próprio guarda-sol, inclusive em frente a um bar, sem consumir. O comerciante licenciado pode cobrar pelo aluguel regular de cadeiras e guarda-sóis, mas não pelo uso da areia.",
        "La playa es de uso público: cualquier persona puede quedarse con su propia silla y sombrilla, incluso frente a un bar, sin consumir. El comerciante autorizado puede cobrar el alquiler de sillas y sombrillas, pero no el uso de la arena."],
      normas: [["lei7661", "art. 10"], ["dec1988", "art. 4º, §§ 1º e 6º"], ["edital", "itens 11.2, 11.3 e 11.13"]],
    },
    acesso: {
      tipo: "proibicao",
      texto: ["A praia é bem de uso público e os acessos devem ficar livres. Mesmo eventos autorizados precisam manter livre o acesso ao mar.",
        "La playa es un bien de uso público y los accesos deben quedar libres. Incluso los eventos autorizados deben mantener libre el acceso al mar."],
      normas: [["lei7661", "art. 10"], ["dec1988", "art. 4º, §§ 1º e 6º"]],
    },
    ocupacao: {
      tipo: "restricao",
      texto: ["Estabelecimentos só podem montar mesas e cadeiras na areia a pedido do cliente e devem retirá-las após o uso. Os garçons só podem atender na área em frente ao próprio estabelecimento.",
        "Los establecimientos solo pueden montar mesas y sillas en la arena a pedido del cliente y deben retirarlas después del uso. Los mozos solo pueden atender en el área frente al propio establecimiento."],
      normas: [["dec1988", "art. 4º, § 6º"], ["dec2313", "arts. 1º e 2º"]],
    },
    vidro: {
      tipo: "licenca",
      texto: ["O edital proíbe que comerciantes credenciados vendam produtos em embalagens de vidro ou usem utensílios de vidro. Para o banhista, evitar garrafas e copos de vidro é apenas uma recomendação de segurança.",
        "El edicto prohíbe que los comerciantes acreditados vendan productos en envases de vidrio o usen utensilios de vidrio. Para el bañista, evitar botellas y vasos de vidrio es solo una recomendación de seguridad."],
      normas: [["edital", "item 10.15.4"]],
    },
    locacao: {
      tipo: "licenca",
      texto: ["A locação de equipamentos na praia depende de autorização municipal, e o licenciado deve respeitar o ponto e os produtos autorizados. O aluguel regular de cadeiras e guarda-sóis por quem é licenciado é permitido.",
        "El alquiler de equipos en la playa requiere autorización municipal, y el autorizado debe respetar el lugar y los productos permitidos. El alquiler de sillas y sombrillas por parte de un autorizado está permitido."],
      normas: [["edital", "itens 11.2, 11.3 e 11.13"]],
    },
    evento: {
      tipo: "licenca",
      texto: ["Eventos que ocupem a praia com estruturas precisam de permissão da Gestão de Praias, pedida com 30 dias de antecedência, com prazo e croqui da área. Mesmo com permissão, o acesso ao mar deve ficar livre.",
        "Los eventos que ocupen la playa con estructuras necesitan permiso de la Gestión de Playas, pedido con 30 días de anticipación, con plazo y croquis del área. Incluso con permiso, el acceso al mar debe quedar libre."],
      normas: [["dec1988", "arts. 1º a 7º"]],
    },
    lixo: {
      tipo: "proibicao",
      texto: ["A Lei Municipal nº 1.815/2010 proíbe deixar lixo na praia. Recolha todo o lixo que levar.",
        "La Ley Municipal nº 1.815/2010 prohíbe dejar basura en la playa. Llévate toda la basura."],
      normas: [["lei1815", "art. 1º, III e VI"]],
      penalidade: "leve",
    },
    vegetacao: {
      tipo: "proibicao",
      texto: ["A Lei Municipal nº 1.815/2010 proíbe danificar a vegetação nativa da restinga: não é permitido pisotear nem arrancar plantas. Use os caminhos de acesso à areia e mantenha equipamentos fora da restinga.",
        "La Ley Municipal nº 1.815/2010 prohíbe dañar la vegetación nativa de la restinga: no se puede pisotear ni arrancar plantas. Usa los caminos de acceso a la arena y mantén los equipos fuera de la restinga."],
      normas: [["lei1815", "art. 1º, III e VI"]],
      penalidade: "leve",
    },
    areiaRochas: {
      tipo: "proibicao",
      texto: ["Na Área de Proteção Ambiental da Ponta do Araçá, é proibido retirar areia ou rochas, salvo para pesquisa autorizada.",
        "En el Área de Protección Ambiental de Ponta do Araçá está prohibido retirar arena o rocas, salvo para investigación autorizada."],
      normas: [["apa", "pp. 11 e 12"]],
    },
    poluicao: {
      tipo: "orientacao",
      texto: ["O guia consultado não traz uma norma específica para este caso. Descreva o que você viu (cor, cheiro, origem aparente) e a fiscalização avaliará.",
        "La guía consultada no trae una norma específica para este caso. Describe lo que viste (color, olor, origen aparente) y la fiscalización lo evaluará."],
      normas: [],
    },
    veiculos: {
      tipo: "proibicao",
      texto: ["A Lei Municipal nº 1.815/2010 proíbe circular ou estacionar carros, motos e motorhomes nas áreas delimitadas da praia. Na APA da Ponta do Araçá, o plano de manejo proíbe o trânsito de veículos na faixa de praia.",
        "La Ley Municipal nº 1.815/2010 prohíbe circular o estacionar autos, motos y motorhomes en las áreas delimitadas de la playa. En el APA de Ponta do Araçá, el plan de manejo prohíbe el tránsito de vehículos en la franja de playa."],
      normas: [["lei1815", "art. 1º, IV"], ["apa", "p. 12"]],
      penalidade: "grave",
    },
    jetBanhistas: {
      tipo: "restricao",
      urgente: true,
      texto: ["Motos aquáticas só podem sair dos locais definidos em decreto e devem respeitar os corredores e a área de banho.",
        "Las motos de agua solo pueden salir de los lugares definidos por decreto y deben respetar los corredores y el área de baño."],
      normas: [["dec4355", "arts. 1º a 4º"], ["capitania", ""]],
    },
    jetLocal: {
      tipo: "restricao",
      texto: ["Use apenas marinas licenciadas, as rampas públicas dos rios Rebelo e Perequê, o ponto autorizado e sinalizado na Praia do Centro ou a Praia do Jet, na Enseada Encantada.",
        "Solo se pueden usar marinas habilitadas, las rampas públicas de los ríos Rebelo y Perequê, el punto autorizado y señalizado en la Praia do Centro o la Praia do Jet, en la Enseada Encantada."],
      normas: [["dec4355", "arts. 1º a 4º"]],
    },
    embarcacao: {
      tipo: "orientacao",
      urgente: true,
      texto: ["As regras de navegação são da Autoridade Marítima (Capitania dos Portos de Santa Catarina). Descreva a embarcação (cor, nome, tipo) e o local.",
        "Las reglas de navegación son de la Autoridad Marítima (Capitanía de Puertos de Santa Catarina). Describe la embarcación (color, nombre, tipo) y el lugar."],
      normas: [["capitania", ""]],
    },
    corredores: {
      tipo: "restricao",
      texto: ["Respeite os corredores náuticos e a área de banho. As regras de uso das motos aquáticas estão no Decreto nº 4.355/2026 e nas normas da Capitania dos Portos.",
        "Respeta los corredores náuticos y el área de baño. Las reglas de uso de las motos de agua están en el Decreto nº 4.355/2026 y en las normas de la Capitanía de Puertos."],
      normas: [["dec4355", "arts. 1º a 4º"], ["capitania", ""]],
    },
    jetLocacao: {
      tipo: "licenca",
      texto: ["A locação de motos aquáticas exige autorização da Marinha e do Município.",
        "El alquiler de motos de agua requiere autorización de la Marina y de la Municipalidad."],
      normas: [["dec4355", "arts. 1º a 4º"], ["capitania", ""]],
    },
    pescaHorario: {
      tipo: "horario",
      texto: ["Na temporada de verão, a pesca esportiva é proibida nas praias das 7h às 20h. Fora desse horário, confira as regras do local, os períodos de defeso e as restrições da espécie. A lei não fixa multa específica para este caso.",
        "En la temporada de verano, la pesca deportiva está prohibida en las playas de 7 a 20 h. Fuera de ese horario, consulta las reglas del lugar, las vedas y las restricciones de la especie. La ley no fija una multa específica para este caso."],
      normas: [["lei1815", "art. 1º-A, incluído pela Lei nº 2.709/2018"]],
    },
    pescaApa: {
      tipo: "restricao",
      texto: ["A APA da Ponta do Araçá tem normas próprias para a pesca amadora.",
        "El APA de Ponta do Araçá tiene normas propias para la pesca recreativa."],
      normas: [["apa", "pp. 11 e 12"]],
    },
    esporteRisco: {
      tipo: "orientacao",
      texto: ["Não foi localizado artigo específico sobre a prática de esportes na areia. Descreva a situação de risco; a fiscalização pode orientar no local.",
        "No se encontró un artículo específico sobre la práctica de deportes en la arena. Describe la situación de riesgo; la fiscalización puede orientar en el lugar."],
      normas: [],
    },
    jogos: {
      tipo: "recomendacao",
      texto: ["Para jogos como futebol e vôlei, a orientação divulgada para o verão é jogar até as 9h ou depois das 18h. Não foi localizado artigo que fundamente multa por horário.",
        "Para juegos como fútbol y vóley, la orientación de verano es jugar hasta las 9 h o después de las 18 h. No se encontró un artículo que fundamente una multa por horario."],
      normas: [["reportagem", ""]],
    },
    animais: {
      tipo: "recomendacao",
      texto: ["A orientação prudente é evitar a permanência com pets na areia. O Código de Posturas proíbe animais em vias e logradouros públicos, mas não cita a praia expressamente: a presença do animal, por si só, não é infração confirmada. A pessoa com deficiência visual tem direito de acesso com cão-guia.",
        "Lo prudente es evitar permanecer con mascotas en la arena. El Código de Posturas prohíbe animales en vías y espacios públicos, pero no menciona la playa expresamente: la presencia del animal, por sí sola, no es una infracción confirmada. La persona con discapacidad visual tiene derecho a entrar con perro guía."],
      normas: [["lc35", "arts. 57 e 62"], ["lei11126", "art. 1º"]],
    },
    animalRisco: {
      tipo: "recomendacao",
      urgente: true,
      texto: ["A orientação prudente é evitar a permanência com pets na areia. A presença do animal, por si só, não é infração confirmada; descreva o risco que você observou.",
        "Lo prudente es evitar permanecer con mascotas en la arena. La presencia del animal, por sí sola, no es una infracción confirmada; describe el riesgo que observaste."],
      normas: [["lc35", "arts. 57 e 62"]],
    },
    maustratos: {
      tipo: "orientacao",
      texto: ["O guia consultado não trata de maus-tratos. Descreva a situação com o máximo de detalhes; a fiscalização avaliará e poderá encaminhar ao setor competente.",
        "La guía consultada no trata sobre maltrato animal. Describe la situación con el mayor detalle posible; la fiscalización la evaluará y podrá derivarla al sector competente."],
      normas: [],
    },
    outra: {
      tipo: "orientacao",
      texto: ["Descreva a situação com o máximo de detalhes. A fiscalização avaliará se há irregularidade.",
        "Describe la situación con el mayor detalle posible. La fiscalización evaluará si hay una irregularidad."],
      normas: [],
    },
    orientacaoFisc: {
      tipo: "orientacao",
      texto: ["Use esta opção para tirar dúvidas sobre as regras da praia. Escreva a sua dúvida nas observações.",
        "Usa esta opción para consultar las reglas de la playa. Escribe tu duda en las observaciones."],
      normas: [],
    },
  },

  /* Cards "O que está acontecendo?".
     `setor` é a sugestão de encaminhamento (ver js/fiscalizacao-contatos.js) e precisa
     ser validada pela Prefeitura. Uma opção pode ter `setor` próprio. */
  categorias: [
    {
      id: "som", icone: "speaker", cor: "mar", setor: "posturas",
      titulo: ["Som e perturbação do sossego", "Ruido y perturbación de la tranquilidad"],
      opcoes: [
        { id: "caixa-som", nome: ["Caixa de som com volume excessivo", "Parlante con volumen excesivo"], regra: "somExcessivo" },
        { id: "musica", nome: ["Música causando incômodo", "Música que causa molestias"], regra: "somExcessivo" },
        { id: "sossego", nome: ["Perturbação do sossego", "Perturbación de la tranquilidad"], regra: "sossego" },
        { id: "fogos", nome: ["Fogos de artifício com estampido", "Fuegos artificiales con estruendo"], regra: "fogos" },
        { id: "outra", nome: ["Outra ocorrência", "Otra situación"], regra: "outra" },
      ],
    },
    {
      id: "fogo", icone: "flame", cor: "cultura", arte: "sol", setor: "fiscalizacaoPraias",
      titulo: ["Churrasco, fogueira e acampamento", "Parrilla, fogata y acampada"],
      opcoes: [
        { id: "churrasqueira", nome: ["Utilização de churrasqueira", "Uso de parrilla"], regra: "churrasqueira" },
        { id: "churrasqueira-portatil", nome: ["Churrasqueira portátil", "Parrilla portátil"], regra: "churrasqueira" },
        { id: "fogueira", nome: ["Fogueira na praia", "Fogata en la playa"], regra: "fogueira" },
        { id: "acampamento", nome: ["Acampamento irregular", "Acampada irregular"], regra: "acampamento" },
        { id: "tenda", nome: ["Tendas ou gazebos permanecendo após as 19h", "Carpas o gazebos después de las 19 h"], regra: "tenda" },
        { id: "outra", nome: ["Outra ocorrência", "Otra situación"], regra: "outra" },
      ],
    },
    {
      id: "comercio", icone: "store", cor: "sol", arte: "feira", setor: "fumtur",
      titulo: ["Comércio e ocupação da areia", "Comercio y ocupación de la arena"],
      opcoes: [
        { id: "ambulante", nome: ["Comércio ambulante possivelmente irregular", "Venta ambulante posiblemente irregular"], regra: "ambulante" },
        { id: "reserva", nome: ["Reserva de espaço com mesas e cadeiras vazias", "Reserva de espacio con mesas y sillas vacías"], regra: "reserva" },
        { id: "cobranca", nome: ["Cobrança pelo uso da faixa de areia", "Cobro por el uso de la arena"], regra: "cobranca" },
        { id: "acesso", nome: ["Bloqueio de acesso à praia", "Bloqueo del acceso a la playa"], regra: "acesso" },
        { id: "ocupacao", nome: ["Ocupação irregular por estabelecimento comercial", "Ocupación irregular por un establecimiento comercial"], regra: "ocupacao" },
        { id: "vidro", nome: ["Comercialização de produtos em vidro por credenciados", "Venta de productos en vidrio por comerciantes acreditados"], regra: "vidro" },
        { id: "locacao", nome: ["Locação de equipamentos possivelmente irregular", "Alquiler de equipos posiblemente irregular"], regra: "locacao" },
        { id: "evento", nome: ["Evento ou estrutura sem autorização aparente", "Evento o estructura sin autorización aparente"], regra: "evento" },
        { id: "outra", nome: ["Outra ocorrência", "Otra situación"], regra: "outra" },
      ],
    },
    {
      id: "ambiente", icone: "leaf", cor: "natureza", arte: "tucano", setor: "famap",
      titulo: ["Meio ambiente e limpeza", "Medio ambiente y limpieza"],
      opcoes: [
        { id: "lixo", nome: ["Descarte irregular de lixo", "Basura tirada de forma irregular"], regra: "lixo" },
        { id: "restinga", nome: ["Danos à vegetação de restinga", "Daños a la vegetación de restinga"], regra: "vegetacao" },
        { id: "retirada-vegetacao", nome: ["Retirada de vegetação nativa", "Extracción de vegetación nativa"], regra: "vegetacao" },
        { id: "pisoteio", nome: ["Pisoteio de vegetação protegida", "Pisoteo de vegetación protegida"], regra: "vegetacao" },
        { id: "areia-rochas", nome: ["Retirada de areia ou rochas em área protegida", "Extracción de arena o rocas en área protegida"], regra: "areiaRochas" },
        { id: "poluicao", nome: ["Possível poluição ambiental", "Posible contaminación ambiental"], regra: "poluicao" },
        { id: "outra", nome: ["Outra ocorrência", "Otra situación"], regra: "outra" },
      ],
    },
    {
      id: "veiculos", icone: "car", cor: "cultura", setor: "guarda",
      titulo: ["Veículos na praia", "Vehículos en la playa"],
      opcoes: [
        { id: "carro", nome: ["Carro circulando em área proibida", "Auto circulando en área prohibida"], regra: "veiculos" },
        { id: "moto", nome: ["Motocicleta circulando em área proibida", "Moto circulando en área prohibida"], regra: "veiculos" },
        { id: "estacionado", nome: ["Veículo estacionado irregularmente", "Vehículo estacionado de forma irregular"], regra: "veiculos" },
        { id: "motorhome", nome: ["Motorhome em área proibida", "Motorhome en área prohibida"], regra: "veiculos" },
        { id: "outra", nome: ["Outra ocorrência", "Otra situación"], regra: "outra" },
      ],
    },
    {
      id: "nautica", icone: "boat", cor: "pesca", arte: "barco", setor: "maritima",
      titulo: ["Atividades náuticas", "Actividades náuticas"],
      opcoes: [
        { id: "jet-banhistas", nome: ["Jet ski próximo aos banhistas", "Moto de agua cerca de los bañistas"], regra: "jetBanhistas" },
        { id: "jet-local", nome: ["Moto aquática fora dos locais permitidos", "Moto de agua fuera de los lugares permitidos"], regra: "jetLocal" },
        { id: "embarcacao", nome: ["Embarcação colocando banhistas em risco", "Embarcación que pone en riesgo a los bañistas"], regra: "embarcacao" },
        { id: "corredores", nome: ["Desrespeito aos corredores náuticos", "Incumplimiento de los corredores náuticos"], regra: "corredores" },
        { id: "jet-locacao", nome: ["Locação possivelmente irregular de moto aquática", "Alquiler posiblemente irregular de motos de agua"], regra: "jetLocacao" },
        { id: "outra", nome: ["Outra ocorrência", "Otra situación"], regra: "outra" },
      ],
    },
    {
      id: "pesca", icone: "fish", cor: "mar", arte: "camarao", setor: "fiscalizacaoPraias",
      titulo: ["Pesca e atividades esportivas", "Pesca y actividades deportivas"],
      opcoes: [
        { id: "pesca-horario", nome: ["Pesca esportiva em horário restrito", "Pesca deportiva en horario restringido"], regra: "pescaHorario" },
        { id: "pesca-apa", nome: ["Pesca em área protegida", "Pesca en área protegida"], regra: "pescaApa" },
        { id: "esporte-risco", nome: ["Atividade esportiva colocando banhistas em risco", "Actividad deportiva que pone en riesgo a los bañistas"], regra: "esporteRisco" },
        { id: "jogos", nome: ["Solicitação de orientação sobre jogos na areia", "Consulta sobre juegos en la arena"], regra: "jogos" },
        { id: "outra", nome: ["Outra ocorrência", "Otra situación"], regra: "outra" },
      ],
    },
    {
      id: "animais", icone: "paw", cor: "natureza", setor: "posturas",
      titulo: ["Animais na praia", "Animales en la playa"],
      opcoes: [
        { id: "animal-risco", nome: ["Animal causando risco aos banhistas", "Animal que pone en riesgo a los bañistas"], regra: "animalRisco" },
        { id: "animal-solto", nome: ["Animal solto causando incômodo", "Animal suelto que causa molestias"], regra: "animais" },
        { id: "maus-tratos", nome: ["Possíveis maus-tratos", "Posible maltrato animal"], regra: "maustratos" },
        { id: "orientacao-animais", nome: ["Solicitação de orientação sobre animais na areia", "Consulta sobre animales en la arena"], regra: "animais" },
        { id: "outra", nome: ["Outra ocorrência", "Otra situación"], regra: "outra" },
      ],
    },
    {
      id: "outros", icone: "help", cor: "sol", arte: "esfera", setor: "fiscalizacaoPraias",
      titulo: ["Outras ocorrências", "Otras situaciones"],
      opcoes: [
        { id: "outra-irregularidade", nome: ["Comunicar outra possível irregularidade", "Comunicar otra posible irregularidad"], regra: "outra" },
        { id: "orientacao", nome: ["Solicitar orientação da fiscalização", "Pedir orientación a la fiscalización"], regra: "orientacaoFisc" },
      ],
    },
  ],

  /* Praias para o formulário e o mapa. Coordenadas do OpenStreetMap
     (consulta em 21/12/2026), usadas só para centralizar o mapa. */
  praias: [
    { id: "pereque", nome: "Praia do Perequê", lat: -27.1503, lon: -48.5759 },
    { id: "centro", nome: "Praia do Centro", lat: -27.1547, lon: -48.5449 },
    { id: "ilha", nome: "Ilha de Porto Belo", lat: -27.1434, lon: -48.5446 },
    { id: "caixa", nome: "Praia do Caixa d'Aço", lat: -27.1264, lon: -48.5251 },
    { id: "araca", nome: "Praia do Araçá", lat: -27.1350, lon: -48.5302 },
    { id: "baixio", nome: "Praia do Baixio", lat: -27.1509, lon: -48.5391 },
    { id: "fagundes", nome: "Praia do Fagundes", lat: -27.1553, lon: -48.5633 },
    { id: "araujo", nome: "Praia do Araújo", lat: -27.1429, lon: -48.5370 },
    { id: "estaleiro", nome: "Praia do Estaleiro", lat: -27.1211, lon: -48.5194 },
    { id: "ponta-grande", nome: "Praia da Ponta Grande", lat: -27.2098, lon: -48.5791 },
    { id: "maria-amelia", nome: "Praia Maria Amélia", lat: -27.2173, lon: -48.5950 },
  ],
};
