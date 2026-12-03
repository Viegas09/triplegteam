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
  supabaseUrl: "",
  supabaseKey: "",

  /* Check-in liberado de quantos minutos antes do início da aula
     até quantos minutos depois do fim. */
  checkinAntes: 60,
  checkinDepois: 30
};
