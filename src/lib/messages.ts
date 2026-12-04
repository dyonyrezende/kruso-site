/** Mensagens mostradas a partir de ?erro=... e ?ok=... na URL. */
export const ERRORS: Record<string, string> = {
  cancelado: "A conexão foi cancelada.",
  estado_invalido: "A conexão expirou ou foi aberta em outra aba. Tente de novo.",
  nao_configurado: "Essa plataforma ainda não foi configurada no site.",
  conta_em_uso: "Essa conta já está conectada a outro perfil do site.",
  plataforma_ja_conectada: "Você já tem outra conta dessa plataforma conectada. Desconecte a atual primeiro.",
  ultima_conta: "Você precisa manter pelo menos uma conta conectada para conseguir entrar.",
  precisa_entrar: "Entre no site primeiro.",
  sem_permissao: "Só a streamer pode fazer isso.",
  extensao_invalida: "Esse pedido de conexão não veio da extensão oficial.",
  falha: "Algo deu errado. Tente de novo em instantes.",
};

export const OKS: Record<string, string> = {
  conectado: "Conta conectada! 💗",
  desconectado: "Conta desconectada.",
  canal_conectado: "Canal conectado ao site.",
  canal_desconectado: "Canal desconectado.",
  extensao_removida: "A extensão foi desconectada da sua conta.",
  salvo: "Salvo! ✨",
  nick_salvo: "Nick salvo! A streamer vai entregar as Rubini Coins nesse char.",
  boost_ativado: "Boost ativado! A partir de agora, cada minuto de live assistida vale Kruso Points em dobro. ⚡",
};
