/* =========================================================
   BIBLIOTECA DE POSIÇÕES (por enquanto, EXEMPLOS)
   Estes vídeos são só para mostrar como a biblioteca vai funcionar.
   Na fase 3 do roadmap, os professores sobem os vídeos de verdade
   pelo próprio app e esta lista passa a vir do banco de dados.
   ========================================================= */

window.TRIPLEG_POSICOES = {
  exemplo: true,

  categorias: ["Guarda", "Passagem", "Raspagem", "Finalização", "Defesa"],

  videos: [
    { id: "guarda-fechada-base", titulo: "Guarda fechada: postura e quebra", cat: "Guarda", faixa: "branca", prof: "Giba", dur: "6 min", foto: "../img/triptico-disciplina.jpg", novo: true,
      desc: "Como manter a guarda fechada, controlar a postura de quem está por cima e criar o ângulo para atacar." },
    { id: "armlock-guarda", titulo: "Armlock da guarda fechada", cat: "Finalização", faixa: "branca", prof: "Giba", dur: "5 min", foto: "../img/tatame-3.jpg",
      desc: "O armlock clássico saindo da guarda fechada: controle do braço, giro do quadril e ajuste final." },
    { id: "raspagem-tesoura", titulo: "Raspagem de tesoura", cat: "Raspagem", faixa: "branca", prof: "Guilherme", dur: "4 min", foto: "../img/tatame-2.jpg",
      desc: "Pegadas, posição das pernas e o tempo certo para virar quem está por cima." },
    { id: "fuga-montada", titulo: "Fuga da montada", cat: "Defesa", faixa: "branca", prof: "Giba", dur: "3 min", foto: "../img/tatame-1.jpg",
      desc: "Ponte e cotovelo-joelho: as duas saídas que todo faixa branca precisa ter." },
    { id: "mata-leao", titulo: "Mata-leão pelas costas", cat: "Finalização", faixa: "branca", prof: "Guilherme", dur: "4 min", foto: "../img/triptico-respeito.jpg",
      desc: "Controle das costas com os ganchos e o encaixe do mata-leão sem dar espaço." },
    { id: "passagem-toreando", titulo: "Passagem toreando", cat: "Passagem", faixa: "azul", prof: "Gustavo", dur: "6 min", foto: "../img/tatame-10.jpg", novo: true,
      desc: "Controle das calças, deslocamento lateral e estabilização no cem-quilos." },
    { id: "leg-drag", titulo: "Leg drag", cat: "Passagem", faixa: "azul", prof: "Gustavo", dur: "7 min", foto: "../img/triptico-confianca.jpg",
      desc: "Arrastar a perna para o lado, colar o quadril e passar para as costas ou para o cem-quilos." },
    { id: "meia-guarda", titulo: "Meia-guarda: underhook e raspagem", cat: "Guarda", faixa: "azul", prof: "Guilherme", dur: "5 min", foto: "../img/tatame-9.jpg",
      desc: "Ganhar o underhook por baixo e usar a meia-guarda para raspar ou pegar as costas." },
    { id: "berimbolo", titulo: "Berimbolo de entrada", cat: "Raspagem", faixa: "roxa", prof: "Gustavo", dur: "8 min", foto: "../img/hero-gustavo.jpg",
      desc: "Da De La Riva para as costas: a rotação, o controle do quadril e os erros mais comuns." },
    { id: "defesa-triangulo", titulo: "Defesa do triângulo", cat: "Defesa", faixa: "azul", prof: "Giba", dur: "4 min", foto: "../img/hero-giba.jpg",
      desc: "Postura, mão no quadril e a saída antes de o triângulo fechar." }
  ]
};
