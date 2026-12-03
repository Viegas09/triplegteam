# Site TripleG Team

Site estático (HTML, CSS e JavaScript). Não precisa de build.

## Publicar na Vercel
1. Crie uma conta em vercel.com.
2. Clique em "Add New" > "Project" e arraste esta pasta (ou importe de um repositório do GitHub).
3. Framework: "Other". Não precisa configurar build.
4. Deixe o nome do projeto como `triplegteam` (o padrão, igual ao repositório). O site fica em https://triplegteam.vercel.app
   - Se usar outro nome ou um domínio próprio, troque o endereço nas 3 linhas
     de "prévia do link" no topo do index.html (canonical, og:url e og:image).

## Editar
- Horários, endereços e WhatsApp: `js/dados.js`. A tabela de horários e o
  agendamento leem tudo de lá.
- WhatsApp: preencha `whatsapp: "55119XXXXXXXX"` (só números, com 55 e DDD).
- Modo revisão: em `js/dados.js`, `revisao: true` mostra em amarelo o que
  ainda falta preencher. Ou abra o site com `?revisao` no fim do endereço.
  Com `revisao: false`, esses pontos ficam escondidos do público.
- Textos: `index.html`. Cores e espaçamentos: `css/style.css`.
