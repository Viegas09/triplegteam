# App TripleG Team

App de aluno e professor, instalado pela tela de início do celular (sem Google Play nem App Store por enquanto).
Fica em `https://triplegteam.vercel.app/app/`, no mesmo projeto do site. Os horários vêm do `js/dados.js` do site: mudou lá, muda no app.

## O que já faz
- **Abertura** com o cubo se montando.
- **Login com e-mail e senha.** A senha só é pedida na primeira vez. Depois o app entra sozinho naquele celular.
- **Criar conta:** o aluno informa nome, WhatsApp, academia, faixa e grau. A conta fica "aguardando" até um professor liberar.
- **Esqueci a senha:** chega um link por e-mail para criar outra.
- **Aluno:** início com faixa e próxima aula, check-in, agenda das 3 academias, evolução (aulas, semanas seguidas, calendário do mês) e conta.
- **Professor:** chamada da aula em tempo real (atualiza a cada 20 s), marcar quem esqueceu o check-in, tirar presença errada, liberar cadastros, graduar e gerar o QR code do tatame para imprimir.
- **Check-in só pelo QR do tatame:** o aluno escaneia o QR com o leitor de dentro do app (Check-in → Escanear QR) e a presença é confirmada na hora. Sem o QR, vira um pedido que o professor aprova ou recusa na chamada. Cada academia tem um código secreto; o professor pode trocar se o QR impresso vazar. Metas e ranking contam só presença confirmada.
- **Check-in** abre 60 min antes da aula e fecha 30 min depois do fim (dá para mudar em `config.js`).
- **Metas de graduação:** o professor define a meta padrão de aulas por faixa e grau (tela Metas) e pode dar uma meta própria a cada aluno (tela Alunos). O aluno vê quantas faltam e a porcentagem.
- **Ranking** de check-ins do mês e do ano, geral ou por academia.
- **Cronômetro** de rola com rounds, descanso e apito.
- **Agenda:** o aluno agenda a aula e vê quem mais vai treinar naquele horário (nome e faixa); o professor vê na chamada quem agendou e ainda não chegou.
- **Mensalidades:** o professor gera as do mês, dá baixa e cobra pelo WhatsApp; o aluno vê e paga por Pix copia e cola (preencha a chave Pix em `config.js`).
- **Avisos** para todas as academias ou só uma, com contador de novos no início.
- **Posições:** biblioteca de vídeos (por enquanto com exemplos).

## Modo demonstração
Enquanto `config.js` estiver sem as chaves, o app roda só no celular, com alunos de exemplo:
- aluno: `lucas@tripleg.demo`, senha `tripleg`
- professor: `giba@tripleg.demo`, senha `tripleg`

Serve para testar e apresentar. Nada sai do aparelho.

## Ligar de verdade (uns 15 minutos, grátis)
1. Crie uma conta em **supabase.com** e um projeto novo (região: São Paulo).
2. No projeto, abra **SQL Editor**, cole o arquivo `supabase.sql` inteiro e clique em **Run**.
3. Em **Authentication > Sign In / Providers > Email**, desligue **Confirm email**. Assim o aluno entra logo depois de criar a conta (quem libera é o professor, no app).
4. Em **Authentication > URL Configuration**, coloque em **Site URL**: `https://triplegteam.vercel.app/app/`.
5. Em **Project Settings > API**, copie a **Project URL** e a **anon public key** para o `config.js`.
6. O Giba cria a conta dele no app. Depois, no SQL Editor, rode a linha do passo 7 do `supabase.sql` com o e-mail dele. Pronto: ele vira administrador e libera os outros.

A chave "anon" pode ficar no código: quem protege os dados são as regras do `supabase.sql` (cada aluno só vê o que é dele; só professor libera, gradua e vê a chamada).

## Instalar no celular
- **iPhone:** abrir no Safari > Compartilhar > Adicionar à Tela de Início.
- **Android:** Chrome > menu ⋮ > Instalar app.

O login feito dentro do app instalado fica guardado nele. No iPhone, o app instalado é separado do Safari, então a pessoa entra uma vez já pelo ícone.

## Atualizar
Mudou algo no app? Aumente `VERSAO` no `sw.js` para os celulares baixarem a versão nova.

## Próximas fases
Vídeos de verdade enviados pelos professores, baixa automática do Pix (Asaas), loja, histórico de graduações e notificações no celular.
