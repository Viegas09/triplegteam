/* =========================================================
   TripleG Team — navegação por abas e animações (GSAP 3.15)

   O site tem 5 páginas (Início, Equipe, Horários, Pódio, Contato),
   todas dentro do index.html. Cada uma é um <div class="vista">.
   O endereço muda para #equipe, #horarios etc., então dá para
   mandar o link de uma página direto e o botão "voltar" funciona.
   ========================================================= */

(function () {
  "use strict";

  var VISTAS = ["inicio", "equipe", "horarios", "galeria", "contato"];
  var temGsap = !!window.gsap;
  var vistaAtual = null;
  var primeiraVez = true;

  function reduzirMovimento() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function animar() { return temGsap && !reduzirMovimento(); }

  if (temGsap) gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ---------- modo revisão (ver dados.js) ---------- */
  if ((window.TRIPLEG && window.TRIPLEG.revisao) || /[?&]revisao/.test(location.search)) {
    document.documentElement.classList.add("revisao");
  }

  /* ---------- páginas ---------- */
  function vistaDoEndereco() {
    var nome = (location.hash || "").replace("#", "");
    return VISTAS.indexOf(nome) >= 0 ? nome : "inicio";
  }

  function elVista(nome) {
    return document.querySelector('.vista[data-vista="' + nome + '"]');
  }

  function marcarAbas(nome) {
    document.querySelectorAll("[data-aba]").forEach(function (a) {
      if (a.getAttribute("data-aba") === nome) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    moverIndicador(true);
  }

  /* traço vermelho que desliza até a aba ativa (computador) */
  var indicador = document.querySelector(".abas-indicador");
  function moverIndicador(comAnimacao) {
    if (!indicador) return;
    var ativa = document.querySelector('.abas-site a[aria-current="page"]');
    if (!ativa) return;
    var x = ativa.offsetLeft, w = ativa.offsetWidth;
    if (animar() && comAnimacao && !primeiraVez) {
      gsap.to(indicador, { x: x, width: w, duration: 0.45, ease: "power3.inOut" });
    } else if (temGsap) {
      gsap.set(indicador, { x: x, width: w });
    } else {
      indicador.style.transform = "translateX(" + x + "px)";
      indicador.style.width = w + "px";
    }
  }
  window.addEventListener("resize", function () { moverIndicador(false); });

  function mostrar(nome) {
    if (nome === vistaAtual) return;
    var nova = elVista(nome);
    var velha = vistaAtual ? elVista(vistaAtual) : null;
    vistaAtual = nome;
    marcarAbas(nome);
    document.title = nova.getAttribute("data-titulo") || document.title;

    function trocar() {
      document.querySelectorAll(".vista").forEach(function (v) { v.hidden = v !== nova; });
      window.scrollTo(0, 0);
      if (!primeiraVez) document.getElementById("conteudo").focus({ preventScroll: true });
      entrar(nova, nome);
      if (temGsap) ScrollTrigger.refresh();
      primeiraVez = false;
    }

    if (velha && animar()) {
      /* a cortina com os blocos do logo cruza a tela e a página troca por baixo dela */
      var partes = document.querySelectorAll(".cortina > *");
      gsap.timeline()
        .set(".cortina", { visibility: "visible" })
        .fromTo(partes, { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, duration: 0.26, stagger: 0.05, ease: "power3.in" })
        .add(trocar)
        .to(partes, { scaleX: 0, transformOrigin: "right center", duration: 0.3, stagger: 0.05, ease: "power3.out" }, "+=0.04")
        .set(".cortina", { visibility: "hidden" });
    } else {
      trocar();
    }
  }

  /* ---------- entrada de cada página ---------- */
  function entrar(vista, nome) {
    if (!animar()) return;

    if (nome === "inicio" && primeiraVez) {
      abertura();
      return;
    }

    var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    var titulo = vista.querySelector("h1");
    if (titulo) {
      var linhas = titulo.querySelectorAll(".linha");
      var alvo = linhas.length ? linhas : titulo;
      tl.from(alvo, { yPercent: 60, opacity: 0, duration: 0.6, stagger: 0.07 }, 0);
    }
    var bloco = vista.querySelector(".cabeca .bloco b");
    if (bloco) tl.from(bloco, { scaleX: 0, transformOrigin: "left center", duration: 0.5 }, 0.1);
    tl.from(vista.querySelectorAll(".secao-intro, .historia, .painel:not([hidden]), .abas, .galeria, .hero-lead, .hero-acoes, .contato p, .contato .botao, .contato-unidades"),
      { opacity: 0, y: 16, duration: 0.5, stagger: 0.06 }, 0.15);
    if (nome === "inicio") {
      tl.from(".cubo-hero .cubo-face", { opacity: 0, y: 20, duration: 0.6, stagger: 0.08 }, 0.1);
    }
  }

  /* o momento forte: na primeira visita, o bloco do logo revela a foto e o cubo se monta */
  function abertura() {
    var c = ".cubo-hero ";
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .set(".hero-cortina", { visibility: "visible" }, 0)
      .to(".hero-cortina > *", { scaleX: 0, transformOrigin: "right center", duration: 0.7, stagger: 0.08, ease: "power3.inOut" }, 0.2)
      .from(".hero-g img", { scale: 1.15, duration: 1.4, stagger: 0.12, ease: "power2.out" }, 0.2)
      .set(".hero-cortina", { visibility: "hidden" })
      .from(c + ".cubo-esq", { x: -40, y: 24, opacity: 0, duration: 0.7 }, 0.1)
      .from(c + ".cubo-dir", { x: 40, y: 24, opacity: 0, duration: 0.7 }, 0.2)
      .from(c + ".cubo-topo", { y: -48, opacity: 0, duration: 0.7 }, 0.3)
      .from(c + ".cubo-vermelho", { opacity: 0, duration: 0.3, stagger: 0.1, ease: "none" }, 0.8)
      .from(".hero-titulo .linha", { yPercent: 110, opacity: 0, duration: 0.8, stagger: 0.09 }, 0.35)
      .from([".hero-lead", ".hero-acoes"], { opacity: 0, y: 14, duration: 0.6, stagger: 0.1 }, 0.8)
      .from(".hero-g figcaption", { opacity: 0, y: 8, duration: 0.4, stagger: 0.12 }, 1.0);
  }

  /* ---------- faixa preta do Início: a frase acende e o cubo se monta com a rolagem ---------- */
  if (temGsap) {
    var mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", function () {
      var faixa = document.querySelector(".manifesto");
      var frase = document.querySelector(".manifesto-frase");
      if (!faixa || !frase) return;
      var split = SplitText.create(frase, { type: "words" });
      var c = ".cubo-manifesto ";

      var tl = gsap.timeline({
        scrollTrigger: { trigger: faixa, start: "top 75%", end: "center 40%", scrub: 0.6 }
      });
      tl.fromTo(split.words, { opacity: 0.18 }, { opacity: 1, stagger: 0.1, ease: "none", duration: 1.6 }, 0)
        /* as três faces começam afastadas e girando, e se encaixam */
        .from(c + ".cubo-esq", { x: -120, y: 70, rotation: -18, opacity: 0.15, transformOrigin: "50% 50%", ease: "power2.out", duration: 1.2 }, 0)
        .from(c + ".cubo-dir", { x: 120, y: 70, rotation: 18, opacity: 0.15, transformOrigin: "50% 50%", ease: "power2.out", duration: 1.2 }, 0.1)
        .from(c + ".cubo-topo", { y: -140, rotation: 12, opacity: 0.15, transformOrigin: "50% 50%", ease: "power2.out", duration: 1.2 }, 0.2)
        /* os blocos vermelhos acendem quando o cubo fecha */
        .from(c + ".cubo-vermelho", { opacity: 0, stagger: 0.08, duration: 0.3, ease: "none" }, 1.3);

      /* tríptico: cada foto sobe de baixo para cima, uma depois da outra */
      gsap.utils.toArray(".trip").forEach(function (fig, i) {
        var t = gsap.timeline({ scrollTrigger: { trigger: ".triptico", start: "top 78%", once: true } });
        t.fromTo(fig, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power3.inOut", delay: i * 0.14 }, 0)
         .from(fig.querySelector("img"), { scale: 1.2, duration: 1.3, ease: "power2.out", delay: i * 0.14 }, 0)
         .from(fig.querySelector("figcaption"), { yPercent: 60, opacity: 0, duration: 0.6, ease: "power3.out", delay: i * 0.14 }, 0.5);
      });

      return function () { split.revert(); };
    });
  }

  /* ---------- dados ---------- */
  var D = window.TRIPLEG || { unidades: [], dias: {} };
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function listaDias(dias) {
    var nomes = dias.map(function (d, i) { return i ? D.dias[d].toLowerCase() : D.dias[d]; });
    if (nomes.length <= 1) return nomes.join("");
    return nomes.slice(0, -1).join(", ") + " e " + nomes[nomes.length - 1];
  }
  function linkWhats(texto) {
    return D.whatsapp ? "https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(texto) : null;
  }

  /* ---------- horários: abas por academia, geradas a partir de dados.js ---------- */
  (function montarHorarios() {
    var alvo = document.getElementById("horarios-app");
    if (!alvo) return;
    var html = '<div class="abas" role="tablist" aria-label="Academias">';
    D.unidades.forEach(function (u, i) {
      html += '<button type="button" role="tab" id="aba-' + u.id + '" aria-controls="painel-' + u.id + '" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : "") + ">" +
        esc(u.nome) + (u.apelido ? " <small>" + esc(u.apelido) + "</small>" : "") + "</button>";
    });
    html += "</div>";
    D.unidades.forEach(function (u, i) {
      html += '<div class="painel" role="tabpanel" id="painel-' + u.id + '" aria-labelledby="aba-' + u.id + '"' + (i ? " hidden" : "") + ">";
      html += '<div class="painel-info"><p class="endereco">' + esc(u.endereco) +
        (u.enderecoPendente ? ' <span class="falta">[' + esc(u.enderecoPendente) + "]</span>" : "") + "</p>";
      html += u.modalidades ? '<p class="mods">' + esc(u.modalidades) + "</p>" : '<p class="mods falta">[modalidades desta academia]</p>';
      html += '<p class="links-unidade"><a href="' + u.mapa + '">Abrir no mapa</a><a href="https://www.instagram.com/' + u.instagram + '">@' + u.instagram + "</a></p></div>";
      html += '<div class="grade-rolagem"><table class="grade"><caption class="vh">Horários de ' + esc(u.nome) + '</caption><thead><tr><th scope="col">Turma</th><th scope="col">Dias</th><th scope="col">Horário</th></tr></thead><tbody>';
      u.aulas.forEach(function (a) {
        if (a.pendente) {
          html += '<tr class="linha-pendente"><th scope="row">' + esc(a.turma) + '</th><td colspan="2"><span class="so-publico">Horários a combinar pelo WhatsApp</span><span class="falta">[dias e horário]</span></td></tr>';
        } else {
          html += '<tr><th scope="row">' + esc(a.turma) + "</th><td>" + listaDias(a.dias) + "</td><td>" + a.horarios.join("<br>") + "</td></tr>";
        }
      });
      html += "</tbody></table></div></div>";
    });
    alvo.innerHTML = html;
  })();

  /* ---------- links de WhatsApp (botão flutuante e contato) ---------- */
  document.querySelectorAll(".js-whats").forEach(function (a) {
    var link = linkWhats("Olá! Vim pelo site da TripleG e queria saber mais sobre as aulas.");
    if (link) { a.href = link; a.target = "_blank"; a.rel = "noopener"; var f = a.querySelector(".falta"); if (f) f.remove(); }
  });

  /* ---------- agendamento da semana grátis ---------- */
  (function agenda() {
    var form = document.getElementById("agenda");
    if (!form) return;
    var passos = form.querySelectorAll(".passo");
    var opUnidade = document.getElementById("op-unidade");
    var opDia = document.getElementById("op-dia");
    var opAula = document.getElementById("op-aula");
    var fim = document.getElementById("agenda-fim");
    var resumo = document.getElementById("agenda-resumo");
    var enviar = document.getElementById("agenda-enviar");
    var copiar = document.getElementById("agenda-copiar");
    var msgArea = document.getElementById("agenda-msg");
    var estado = { unidade: null, quem: null, dia: null, aula: null, pendente: false };

    function opcao(nome, valor, rotulo, detalhe) {
      return '<label class="opcao"><input type="radio" name="' + nome + '" value="' + esc(valor) + '"><span>' + esc(rotulo) +
        (detalhe ? "<small>" + esc(detalhe) + "</small>" : "") + "</span></label>";
    }

    opUnidade.innerHTML = D.unidades.map(function (u) { return opcao("unidade", u.id, u.nome, u.apelido || ""); }).join("");

    function liberar(n) {
      passos.forEach(function (p) {
        var num = +p.getAttribute("data-passo");
        var antes = p.disabled;
        p.disabled = num > n;
        if (antes && !p.disabled && animar()) gsap.from(p, { opacity: 0.35, y: 10, duration: 0.35, ease: "power2.out" });
      });
    }

    function unidadeAtual() { return D.unidades.filter(function (u) { return u.id === estado.unidade; })[0]; }
    function aulasDoPublico() {
      var u = unidadeAtual(); if (!u) return [];
      return u.aulas.filter(function (a) { return a.publico === estado.quem; });
    }

    function montarDias() {
      var aulas = aulasDoPublico();
      var confirmadas = aulas.filter(function (a) { return !a.pendente; });
      opAula.innerHTML = "";
      estado.dia = null; estado.aula = null; estado.pendente = false;
      if (!confirmadas.length) {
        estado.pendente = true;
        opDia.innerHTML = '<p class="aviso-pendente">Os horários dessa turma em ' + esc(unidadeAtual().nome) + " ainda não estão no site. Siga para o próximo passo e a gente combina o melhor horário com você.</p>";
        liberar(4); atualizarFim(); return;
      }
      var dias = Object.keys(D.dias).filter(function (d) { return confirmadas.some(function (a) { return a.dias.indexOf(d) >= 0; }); });
      opDia.innerHTML = dias.map(function (d) { return opcao("dia", d, D.dias[d]); }).join("");
      liberar(3); atualizarFim();
    }

    function montarAulas() {
      var lista = [];
      aulasDoPublico().forEach(function (a) {
        if (a.pendente || a.dias.indexOf(estado.dia) < 0) return;
        a.horarios.forEach(function (h) { lista.push({ turma: a.turma, horario: h, dica: a.dica }); });
      });
      lista.sort(function (x, y) { return x.horario < y.horario ? -1 : 1; });
      opAula.innerHTML = lista.map(function (x, i) { return opcao("aula", i, x.turma, x.horario + (x.dica ? ". " + x.dica : "")); }).join("");
      opAula._lista = lista;
      estado.aula = null; liberar(3); atualizarFim();
    }

    function mensagem() {
      var u = unidadeAtual();
      var nome = form.nome.value.trim();
      var turma = estado.pendente ? "horário a combinar" : estado.aula.turma + ", " + D.dias[estado.dia].toLowerCase() + ", " + estado.aula.horario;
      if (estado.quem === "crianca") {
        var c = form.crianca.value.trim(), idade = form.idade.value.trim();
        return "Olá! Quero agendar a semana grátis para " + (c || "meu filho/minha filha") + (idade ? ", de " + idade + " anos," : "") +
          " na TripleG " + u.nome + ". Turma: " + turma + ". Meu nome é " + nome + ".";
      }
      return "Olá! Quero agendar minha semana grátis na TripleG " + u.nome + ". Turma: " + turma + ". Meu nome é " + nome + ".";
    }

    function atualizarFim() {
      var pronto = estado.unidade && estado.quem && (estado.pendente || estado.aula) && form.nome.value.trim() &&
        (estado.quem !== "crianca" || form.crianca.value.trim());
      if (!pronto) { fim.hidden = true; return; }
      var u = unidadeAtual();
      resumo.textContent = estado.pendente
        ? "Semana grátis em " + u.nome + ", com horário a combinar."
        : "Semana grátis em " + u.nome + ": " + estado.aula.turma + ", " + D.dias[estado.dia].toLowerCase() + ", " + estado.aula.horario + ".";
      var texto = mensagem();
      var link = linkWhats(texto);
      if (link) { enviar.href = link; enviar.hidden = false; copiar.hidden = true; }
      else { enviar.hidden = true; copiar.hidden = false; msgArea.value = texto; }
      var abriu = fim.hidden;
      fim.hidden = false;
      if (abriu && animar()) gsap.from(fim, { opacity: 0, y: 12, duration: 0.35, ease: "power2.out" });
    }

    form.addEventListener("change", function (e) {
      var t = e.target;
      if (t.name === "unidade") { estado.unidade = t.value; liberar(Math.max(2, estado.quem ? 3 : 2)); if (estado.quem) montarDias(); }
      if (t.name === "quem") { estado.quem = t.value; form.classList.toggle("para-crianca", t.value === "crianca"); montarDias(); }
      if (t.name === "dia") { estado.dia = t.value; montarAulas(); }
      if (t.name === "aula") { estado.aula = opAula._lista[+t.value]; liberar(4); atualizarFim(); }
    });
    form.addEventListener("input", atualizarFim);
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    document.getElementById("agenda-copiar-botao").addEventListener("click", function () {
      var b = this;
      function ok() { b.textContent = "Mensagem copiada"; setTimeout(function () { b.textContent = "Copiar mensagem"; }, 2500); }
      try {
        navigator.clipboard.writeText(msgArea.value).then(ok, function () { msgArea.select(); });
      } catch (err) { msgArea.select(); }
    });
  })();

  /* ---------- abas das academias (página Horários) ---------- */
  var abas = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function mostrarAba(aba, focar) {
    abas.forEach(function (a) {
      var ativa = a === aba;
      a.setAttribute("aria-selected", ativa ? "true" : "false");
      a.tabIndex = ativa ? 0 : -1;
      var painel = document.getElementById(a.getAttribute("aria-controls"));
      if (painel) painel.hidden = !ativa;
    });
    if (focar) aba.focus();
    var painelAtivo = document.getElementById(aba.getAttribute("aria-controls"));
    if (animar() && painelAtivo) {
      gsap.fromTo(painelAtivo.querySelectorAll("tbody tr"),
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.3, stagger: 0.03, ease: "power2.out" });
    }
  }
  abas.forEach(function (aba, i) {
    aba.addEventListener("click", function () { mostrarAba(aba, false); });
    aba.addEventListener("keydown", function (e) {
      var alvo = null;
      if (e.key === "ArrowRight") alvo = abas[(i + 1) % abas.length];
      if (e.key === "ArrowLeft") alvo = abas[(i - 1 + abas.length) % abas.length];
      if (e.key === "Home") alvo = abas[0];
      if (e.key === "End") alvo = abas[abas.length - 1];
      if (alvo) { e.preventDefault(); mostrarAba(alvo, true); }
    });
  });

  /* ---------- galeria: tocar na foto amplia ---------- */
  (function visor() {
    var dlg = document.getElementById("visor");
    if (!dlg || !dlg.showModal) return;
    var img = document.getElementById("visor-img");
    var leg = document.getElementById("visor-legenda");
    var botoes = Array.prototype.slice.call(document.querySelectorAll(".galeria-abrir"));
    var atual = 0, origem = null;
    function abrir(i) {
      atual = (i + botoes.length) % botoes.length;
      var f = botoes[atual].querySelector("img");
      var cap = botoes[atual].parentNode.querySelector("figcaption");
      img.src = f.getAttribute("src"); img.alt = f.alt;
      leg.textContent = cap ? cap.textContent : "";
      if (!dlg.open) { dlg.showModal(); }
      if (animar()) gsap.fromTo(img, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" });
    }
    botoes.forEach(function (b, i) {
      b.addEventListener("click", function () { origem = b; abrir(i); });
    });
    document.getElementById("visor-fechar").addEventListener("click", function () { dlg.close(); });
    document.getElementById("visor-ant").addEventListener("click", function () { abrir(atual - 1); });
    document.getElementById("visor-prox").addEventListener("click", function () { abrir(atual + 1); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") abrir(atual - 1);
      if (e.key === "ArrowRight") abrir(atual + 1);
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { if (origem) origem.focus(); });
  })();

  /* ---------- iniciar ---------- */
  window.addEventListener("hashchange", function () {
    var nome = (location.hash || "").replace("#", "");
    if (nome && VISTAS.indexOf(nome) < 0) return; /* ex.: link "pular para o conteúdo" */
    mostrar(vistaDoEndereco());
  });
  /* tocar na aba em que já está leva de volta ao topo */
  document.querySelectorAll("[data-aba]").forEach(function (a) {
    a.addEventListener("click", function () {
      if (a.getAttribute("data-aba") === vistaAtual) window.scrollTo({ top: 0, behavior: reduzirMovimento() ? "auto" : "smooth" });
    });
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { moverIndicador(false); });
  }
  mostrar(vistaDoEndereco());
})();
