/* =========================================================
   Fiscalização de Praias — CONTATOS DE ENCAMINHAMENTO
   ---------------------------------------------------------
   Arquivo único para cadastrar os destinos dos chamados.

   Como ativar um destino depois de confirmar o número em canal oficial:
     1. Preencha `telefone` (só números, com DDD: "4733690000")
        e/ou `whatsapp` (só números, com 55 + DDD: "5547990000000").
     2. Troque `ativo: false` por `ativo: true`.
     3. Atualize `confirmadoEm` com a data da confirmação.

   Regra de ouro: destino com `ativo: false` NUNCA é usado. Sem destino
   ativo, o WhatsApp abre para o cidadão escolher o contato e o botão
   de ligar fica desativado.

   `sugestao` guarda números que já aparecem em outras partes do painel
   (js/data.js). Eles NÃO são usados aqui até alguém confirmar que esse
   canal atende ocorrências de praia e copiá-los para telefone/whatsapp.
   ========================================================= */

window.PB_FISC_CONTATOS = {
  // Destino usado quando o setor sugerido para a ocorrência não estiver ativo.
  padrao: "fiscalizacaoPraias",

  setores: {
    fiscalizacaoPraias: {
      nome: "Fiscalização de Praias",
      nomeES: "Fiscalización de Playas",
      telefone: "",
      whatsapp: "554788183001", // (47) 8818-3001, informado pelo responsável; sem o 9 na frente, conferido em 22/12/2026
      horario: "",
      ativo: true,
      confirmadoEm: "2026-12-22",
    },
    posturas: {
      nome: "Fiscalização de Posturas",
      nomeES: "Fiscalización de Posturas",
      telefone: "",
      whatsapp: "",
      horario: "",
      ativo: false,
      confirmadoEm: "",
    },
    guarda: {
      nome: "Guarda Municipal",
      nomeES: "Guardia Municipal",
      telefone: "",
      whatsapp: "",
      horario: "",
      ativo: false,
      confirmadoEm: "",
      sugestao: "WhatsApp (47) 99209-2034, das 8h às 22h, já publicado no painel. Confirmar se atende ocorrências de praia.",
    },
    famap: {
      nome: "FAMAP",
      nomeES: "FAMAP",
      telefone: "",
      whatsapp: "",
      horario: "",
      ativo: false,
      confirmadoEm: "",
    },
    fumtur: {
      nome: "Fundação Municipal de Turismo",
      nomeES: "Fundación Municipal de Turismo",
      telefone: "",
      whatsapp: "",
      horario: "",
      ativo: false,
      confirmadoEm: "",
    },
    vigilancia: {
      nome: "Vigilância Sanitária",
      nomeES: "Vigilancia Sanitaria",
      telefone: "",
      whatsapp: "",
      horario: "",
      ativo: false,
      confirmadoEm: "",
      sugestao: "Telefone (47) 3369-9048 e WhatsApp de plantão (47) 98828-0495, já publicados no painel. Confirmar se o WhatsApp é da Vigilância.",
    },
    maritima: {
      nome: "Autoridade Marítima (Capitania dos Portos)",
      nomeES: "Autoridad Marítima (Capitanía de Puertos)",
      telefone: "",
      whatsapp: "",
      horario: "",
      ativo: false,
      confirmadoEm: "",
    },
    ouvidoria: {
      nome: "Ouvidoria Municipal",
      nomeES: "Ouvidoria Municipal (atención al ciudadano)",
      telefone: "",
      whatsapp: "",
      horario: "",
      ativo: false,
      confirmadoEm: "",
      sugestao: "WhatsApp da Ouvidoria (47) 98869-2817, das 8h às 14h, e central (47) 3369-4111, já publicados no painel.",
    },
  },
};
