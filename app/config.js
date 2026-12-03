/* =========================================================
   CONFIGURAÇÃO DO APP TRIPLEG
   Enquanto as duas chaves abaixo estiverem vazias, o app roda em
   MODO DEMONSTRAÇÃO: tudo fica guardado só no próprio celular,
   com alunos de exemplo, para testar e apresentar.

   Para ligar de verdade (login, presença e chamada compartilhados):
   crie um projeto grátis em supabase.com, rode o arquivo
   supabase.sql e cole aqui a "Project URL" e a "anon public key"
   (Project Settings > API). O passo a passo está no LEIA-ME.md.
   ========================================================= */

window.TRIPLEG_APP = {
  supabaseUrl: "https://lwzdkfbcvxmikwjfizoz.supabase.co",
  supabaseKey: "sb_publishable_famn34g9UPVFLIssALRGVg_QrehEHvq",

  /* Check-in liberado de quantos minutos antes do início da aula
     até quantos minutos depois do fim. */
  checkinAntes: 60,
  checkinDepois: 30,

  /* Pix da academia para o botão "Pagar com Pix" da mensalidade.
     Com a chave vazia, o app mostra "pague na recepção". O nome e a
     cidade aparecem no app do banco de quem paga (sem acentos). */
  pix: {
    chave: "",
    nome: "TRIPLEG TEAM",
    cidade: "ITAPECERICA"
  }
};
