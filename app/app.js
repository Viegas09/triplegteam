/* App TripleG Team: aluno e professor.
   Sem build: um arquivo só. Os horários vêm de ../js/dados.js (os mesmos do site). */
(function () {
  "use strict";

  var D = window.TRIPLEG || { unidades: [], dias: {} };
  var C = window.TRIPLEG_APP || {};
  var SERVIDOR = !!(C.supabaseUrl && C.supabaseKey && window.supabase);
  var ANTES = C.checkinAntes == null ? 60 : C.checkinAntes;
  var DEPOIS = C.checkinDepois == null ? 30 : C.checkinDepois;
  var $app = document.getElementById("app");

  /* ================= utilidades ================= */
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dataISO(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function deISO(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  var DK = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
  var DIAS_LONGOS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function minutos(h) { var p = h.split(":"); return +p[0] * 60 + +p[1]; }
  function agoraMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function hojeTexto() { var d = new Date(); return DIAS_LONGOS[d.getDay()] + ", " + d.getDate() + " de " + MESES[d.getMonth()]; }
  function dataCurta(iso) { if (!iso) return ""; var d = deISO(iso.slice(0, 10)); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear(); }
  function horaDe(ts) { if (!ts) return ""; var d = new Date(ts); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function primeiroNome(n) { return (n || "").trim().split(/\s+/)[0] || "aluno"; }
  function segunda(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; }
  function standalone() { return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true; }
  function iphone() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }

  function unidade(id) { for (var i = 0; i < D.unidades.length; i++) if (D.unidades[i].id === id) return D.unidades[i]; return D.unidades[0]; }
  function nomeCurto(id) { var u = unidade(id); return u.id === "itapecerica" ? "Itapecerica" : u.id === "embu" ? "Embu" : u.nome; }

  /* aulas de uma academia num dia ("seg"...), ordenadas pelo horário */
  function aulasDoDia(unidadeId, dk) {
    var out = [];
    unidade(unidadeId).aulas.forEach(function (a) {
      if (a.pendente || a.dias.indexOf(dk) < 0) return;
      a.horarios.forEach(function (h) {
        var p = h.split(/\s*às\s*/);
        out.push({ turma: a.turma, hora: p[0], fim: p[1] || p[0], publico: a.publico, unidade: unidadeId });
      });
    });
    return out.sort(function (x, y) { return minutos(x.hora) - minutos(y.hora); });
  }
  function janelaAberta(a) {
    var m = agoraMin();
    return m >= minutos(a.hora) - ANTES && m <= minutos(a.fim) + DEPOIS;
  }
  function chaveAula(a) { return a.turma + "|" + a.hora; }

  var FAIXAS = [
    ["branca", "Branca", "#FFFFFF"], ["cinza", "Cinza", "#8A8A8A"], ["amarela", "Amarela", "#F2C200"],
    ["laranja", "Laranja", "#F07A1A"], ["verde", "Verde", "#2E8B3A"], ["azul", "Azul", "#1F4FC1"],
    ["roxa", "Roxa", "#6B2FA3"], ["marrom", "Marrom", "#6B3F1F"], ["preta", "Preta", "#111111"]
  ];
  var ADULTO = ["branca", "azul", "roxa", "marrom", "preta"];
  function corFaixa(f) { for (var i = 0; i < FAIXAS.length; i++) if (FAIXAS[i][0] === f) return FAIXAS[i][2]; return "#FFFFFF"; }
  function nomeFaixa(f) { for (var i = 0; i < FAIXAS.length; i++) if (FAIXAS[i][0] === f) return FAIXAS[i][1]; return f; }
  function faixaTexto(p) { return "Faixa " + nomeFaixa(p.faixa).toLowerCase() + (p.grau ? " · " + p.grau + "º grau" : ""); }
  function chip(f) { return '<span class="chip ' + esc(f) + '" style="background:' + corFaixa(f) + '" aria-hidden="true"></span>'; }
  function faixaVisual(p) {
    var s = "";
    for (var i = 0; i < 4; i++) s += '<span class="' + (i < (p.grau || 0) ? "on" : "") + '"></span>';
    return '<div class="faixa ' + esc(p.faixa) + '" style="background:' + corFaixa(p.faixa) + '" aria-hidden="true"><div class="ponta">' + s + "</div></div>";
  }
  function bloco() { return '<span class="bloco" aria-hidden="true"><i></i><b></b><i></i></span>'; }

  var ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
    cal: '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    up: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    play: '<rect x="3" y="4" width="18" height="16"/><path d="M10 9l5 3-5 3z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    tri: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 15.5c2.5.5 4 2.5 4 5.5"/>'
  };
  function ico(n, size, cor) {
    return '<svg aria-hidden="true" width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="none" stroke="' + (cor || "currentColor") + '" stroke-width="2" stroke-linecap="square">' + ICON[n] + "</svg>";
  }

  var toastTimer;
  function toast(msg) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2800);
  }

  function traduz(e) {
    var m = (e && (e.message || e.error_description || e)) + "";
    if (/invalid login/i.test(m)) return "E-mail ou senha incorretos.";
    if (/already registered|already been registered/i.test(m)) return "Este e-mail já tem conta. Toque em Entrar.";
    if (/email not confirmed/i.test(m)) return "Confirme seu e-mail pelo link que enviamos e tente de novo.";
    if (/password should be at least|weak password/i.test(m)) return "A senha precisa ter pelo menos 6 caracteres.";
    if (/rate limit|too many/i.test(m)) return "Muitas tentativas. Espere um minuto e tente de novo.";
    if (/failed to fetch|network/i.test(m)) return "Sem internet. Confira a conexão e tente de novo.";
    if (/duplicad|duplicate|23505/i.test(m)) return "Você já marcou presença nesta aula.";
    return m || "Algo deu errado. Tente de novo.";
  }

  /* ================= dados: servidor (Supabase) ================= */
  var API;
  if (SERVIDOR) {
    var sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "tg_auth" }
    });
    var ok = function (r) { if (r.error) throw r.error; return r.data; };
    API = {
      sessao: function () { return sb.auth.getSession().then(function (r) { return r.data.session ? { uid: r.data.session.user.id, email: r.data.session.user.email } : null; }); },
      aoMudar: function (cb) { sb.auth.onAuthStateChange(function (ev) { cb(ev); }); },
      entrar: function (email, senha) { return sb.auth.signInWithPassword({ email: email, password: senha }).then(ok); },
      criarConta: function (d) {
        return sb.auth.signUp({ email: d.email, password: d.senha, options: { emailRedirectTo: location.origin + location.pathname,
          data: { nome: d.nome, telefone: d.telefone, academia: d.academia, faixa: d.faixa, grau: d.grau } } }).then(ok);
      },
      sair: function () { return sb.auth.signOut(); },
      esqueci: function (email) { return sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }).then(ok); },
      novaSenha: function (senha) { return sb.auth.updateUser({ password: senha }).then(ok); },
      perfil: function (uid) { return sb.from("profiles").select("*").eq("id", uid).single().then(ok); },
      meusDados: function (uid, d) { return sb.from("profiles").update({ nome: d.nome, telefone: d.telefone }).eq("id", uid).then(ok); },
      presencas: function (uid) { return sb.from("presencas").select("*").eq("aluno_id", uid).order("data", { ascending: false }).limit(2000).then(ok); },
      marcar: function (uid, a, data) {
        return sb.from("presencas").insert({ aluno_id: uid, academia: a.unidade, turma: a.turma, hora: a.hora, data: data }).then(ok);
      },
      marcarPor: function (alunoId, a, data, profId) {
        return sb.from("presencas").insert({ aluno_id: alunoId, academia: a.unidade, turma: a.turma, hora: a.hora, data: data, marcado_por: profId }).then(ok);
      },
      chamada: function (a, data) {
        return sb.from("presencas").select("id, created_at, marcado_por, aluno_id, aluno:profiles!presencas_aluno_id_fkey(nome, faixa, grau)")
          .eq("academia", a.unidade).eq("data", data).eq("turma", a.turma).eq("hora", a.hora).order("created_at").then(ok)
          .then(function (rows) { return rows.map(function (r) { return { id: r.id, aluno_id: r.aluno_id, nome: r.aluno ? r.aluno.nome : "", faixa: r.aluno ? r.aluno.faixa : "branca", grau: r.aluno ? r.aluno.grau : 0, created_at: r.created_at, marcado_por: r.marcado_por }; }); });
      },
      remover: function (id) { return sb.from("presencas").delete().eq("id", id).then(ok); },
      alunos: function () { return sb.from("profiles").select("*").order("nome").then(ok); },
      liberar: function (id, status) { return sb.rpc("definir_status", { aluno: id, novo_status: status }).then(ok); },
      graduar: function (id, faixa, grau) { return sb.rpc("graduar_aluno", { aluno: id, nova_faixa: faixa, novo_grau: grau }).then(ok); },
      contagemDesde: function (ids, desde) { return Promise.resolve({}); }
    };
  } else {
    /* ================= dados: modo demonstração (só neste celular) ================= */
    var CHAVE = "tg_demo_v1";
    var carregar = function () {
      try { var db = JSON.parse(localStorage.getItem(CHAVE)); if (db && db.profiles) return db; } catch (e) {}
      return semente();
    };
    var guardar = function (db) { try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch (e) {} };
    var semente = function () {
      var hoje = new Date(), db = { profiles: [], presencas: [], seq: 1 };
      var gente = [
        ["prof-giba", "Giba Silva", "giba@tripleg.demo", "admin", "preta", 0, "itapecerica"],
        ["aluno-lucas", "Lucas Andrade", "lucas@tripleg.demo", "aluno", "azul", 2, "itapecerica"],
        ["a3", "Rafael Moura", "rafael@tripleg.demo", "aluno", "azul", 3, "itapecerica"],
        ["a4", "Bruno Teixeira", "bruno@tripleg.demo", "aluno", "roxa", 1, "itapecerica"],
        ["a5", "Ana Paula Reis", "ana@tripleg.demo", "aluno", "branca", 4, "itapecerica"],
        ["a6", "Felipe Costa", "felipe@tripleg.demo", "aluno", "marrom", 1, "juquitiba"],
        ["a7", "Marcos Lima", "marcos@tripleg.demo", "aluno", "branca", 1, "juquitiba"],
        ["a8", "Juliana Prado", "juliana@tripleg.demo", "aluno", "azul", 1, "embu"]
      ];
      gente.forEach(function (g) {
        var desde = new Date(hoje); desde.setMonth(desde.getMonth() - 3);
        db.profiles.push({ id: g[0], nome: g[1], email: g[2], senha: "tripleg", papel: g[3], status: "ativo", faixa: g[4], grau: g[5], academia: g[6], telefone: "", grau_desde: dataISO(desde), created_at: desde.toISOString() });
      });
      db.profiles.push({ id: "a9", nome: "Diego Santos", email: "diego@tripleg.demo", senha: "tripleg", papel: "aluno", status: "pendente", faixa: "branca", grau: 0, academia: "itapecerica", telefone: "(11) 90000-0000", grau_desde: null, created_at: hoje.toISOString() });
      /* histórico: ~3 treinos por semana nos últimos 4 meses */
      db.profiles.forEach(function (p, k) {
        if (p.status !== "ativo" || p.papel !== "aluno") return;
        for (var d = 120; d >= 1; d--) {
          var dia = new Date(hoje); dia.setDate(dia.getDate() - d);
          var aulas = aulasDoDia(p.academia, DK[dia.getDay()]);
          if (!aulas.length || (d + k) % 7 > 3) continue;
          var a = aulas[aulas.length - 1];
          db.presencas.push({ id: db.seq++, aluno_id: p.id, academia: p.academia, turma: a.turma, hora: a.hora, data: dataISO(dia), created_at: dia.toISOString(), marcado_por: null });
        }
      });
      /* hoje: alguns alunos já marcaram a primeira aula do dia na matriz */
      var hojeAulas = aulasDoDia("itapecerica", DK[hoje.getDay()]);
      if (hojeAulas.length) {
        var a0 = hojeAulas[hojeAulas.length - 1];
        ["a3", "a4", "a5"].forEach(function (id) { db.presencas.push({ id: db.seq++, aluno_id: id, academia: "itapecerica", turma: a0.turma, hora: a0.hora, data: dataISO(hoje), created_at: hoje.toISOString(), marcado_por: null }); });
      }
      guardar(db);
      return db;
    };
    var acha = function (db, id) { for (var i = 0; i < db.profiles.length; i++) if (db.profiles[i].id === id) return db.profiles[i]; return null; };
    var publico = function (p) { var c = {}; for (var k in p) if (k !== "senha") c[k] = p[k]; return c; };
    var espera = function (v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 120); }); };
    var falha = function (m) { return new Promise(function (_, rej) { setTimeout(function () { rej(new Error(m)); }, 120); }); };
    var ouvintes = [];
    API = {
      sessao: function () { var db = carregar(); var id = localStorage.getItem("tg_demo_sessao"); var p = id && acha(db, id); return espera(p ? { uid: p.id, email: p.email } : null); },
      aoMudar: function (cb) { ouvintes.push(cb); },
      entrar: function (email, senha) {
        var db = carregar(); email = (email || "").trim().toLowerCase();
        for (var i = 0; i < db.profiles.length; i++) {
          var p = db.profiles[i];
          if (p.email === email && p.senha === senha) { localStorage.setItem("tg_demo_sessao", p.id); return espera(true); }
        }
        return falha("Invalid login credentials");
      },
      criarConta: function (d) {
        var db = carregar(), email = d.email.trim().toLowerCase();
        if (db.profiles.some(function (p) { return p.email === email; })) return falha("User already registered");
        if ((d.senha || "").length < 6) return falha("Password should be at least 6 characters");
        var id = "u" + Date.now();
        db.profiles.push({ id: id, nome: d.nome, email: email, senha: d.senha, telefone: d.telefone, academia: d.academia, faixa: d.faixa, grau: +d.grau || 0, papel: "aluno", status: "pendente", grau_desde: null, created_at: new Date().toISOString() });
        guardar(db); localStorage.setItem("tg_demo_sessao", id);
        return espera(true);
      },
      sair: function () { localStorage.removeItem("tg_demo_sessao"); return espera(true); },
      esqueci: function () { return espera(true); },
      novaSenha: function () { return espera(true); },
      perfil: function (uid) { var p = acha(carregar(), uid); return p ? espera(publico(p)) : falha("Perfil não encontrado"); },
      meusDados: function (uid, d) { var db = carregar(), p = acha(db, uid); p.nome = d.nome; p.telefone = d.telefone; guardar(db); return espera(true); },
      presencas: function (uid) { return espera(carregar().presencas.filter(function (x) { return x.aluno_id === uid; }).sort(function (a, b) { return a.data < b.data ? 1 : -1; })); },
      marcar: function (uid, a, data, por) {
        var db = carregar();
        var dup = db.presencas.some(function (x) { return x.aluno_id === uid && x.data === data && x.turma === a.turma && x.hora === a.hora; });
        if (dup) return falha("duplicate 23505");
        db.presencas.push({ id: db.seq++, aluno_id: uid, academia: a.unidade, turma: a.turma, hora: a.hora, data: data, created_at: new Date().toISOString(), marcado_por: por || null });
        guardar(db); return espera(true);
      },
      marcarPor: function (alunoId, a, data, profId) { return API.marcar(alunoId, a, data, profId); },
      chamada: function (a, data) {
        var db = carregar();
        return espera(db.presencas.filter(function (x) { return x.academia === a.unidade && x.data === data && x.turma === a.turma && x.hora === a.hora; })
          .map(function (x) { var p = acha(db, x.aluno_id) || {}; return { id: x.id, aluno_id: x.aluno_id, nome: p.nome, faixa: p.faixa, grau: p.grau, created_at: x.created_at, marcado_por: x.marcado_por }; }));
      },
      remover: function (id) { var db = carregar(); db.presencas = db.presencas.filter(function (x) { return x.id !== id; }); guardar(db); return espera(true); },
      alunos: function () { return espera(carregar().profiles.map(publico).sort(function (a, b) { return a.nome.localeCompare(b.nome); })); },
      liberar: function (id, status) { var db = carregar(), p = acha(db, id); p.status = status; if (status === "ativo" && !p.grau_desde) p.grau_desde = dataISO(); guardar(db); return espera(true); },
      graduar: function (id, faixa, grau) { var db = carregar(), p = acha(db, id); p.faixa = faixa; p.grau = grau; p.grau_desde = dataISO(); guardar(db); return espera(true); },
      trocarPapel: function (uid) { var db = carregar(), p = acha(db, uid); p.papel = p.papel === "aluno" ? "admin" : "aluno"; guardar(db); return espera(true); },
      zerar: function () { localStorage.removeItem(CHAVE); localStorage.removeItem("tg_demo_sessao"); return espera(true); }
    };
  }

  /* ================= estado ================= */
  var S = { sessao: null, perfil: null, presencas: [], recuperando: false, ui: {}, depoisDoLogin: null };
  function staff() { return S.perfil && (S.perfil.papel === "professor" || S.perfil.papel === "admin") && S.perfil.status === "ativo"; }

  function carregarUsuario() {
    return API.sessao().then(function (s) {
      S.sessao = s;
      if (!s) { S.perfil = null; S.presencas = []; return; }
      return Promise.all([API.perfil(s.uid), API.presencas(s.uid)]).then(function (r) { S.perfil = r[0]; S.presencas = r[1] || []; });
    });
  }

  /* ================= rotas ================= */
  function rota() {
    var h = location.hash.replace(/^#\/?/, "");
    if (/access_token|error_description|type=recovery/.test(h)) return { nome: "espera", arg: "" };
    var p = h.split("/");
    return { nome: p[0] || "", arg: decodeURIComponent(p[1] || "") };
  }
  function ir(r) { if (location.hash === "#" + r) render(); else location.hash = r; }

  /* ================= telas ================= */
  var FOTO_ACADEMIA = { itapecerica: "/img/hero-guilherme.jpg", juquitiba: "/img/hero-gustavo.jpg", embu: "/img/hero-giba.jpg" };
  function topo(tag, titulo, foto) {
    return '<header class="topo' + (foto ? " com-foto" : "") + '">' + (foto ? '<img class="topo-foto" src="' + esc(foto) + '" alt="">' : "") +
      '<div class="max topo-dentro"><div class="topo-linha"><img src="/img/logo-branco.svg" alt="TripleG Team"><span class="tag">' + esc(tag) + "</span></div>" +
      '<div class="titulo">' + (foto ? "" : bloco()) + '<h1 class="h">' + titulo + "</h1></div></div></header>";
  }
  function secao(titulo, corpo) {
    return '<section class="secao max"><div class="secao-titulo">' + bloco() + '<h2 class="h">' + titulo + "</h2></div>" + corpo + "</section>";
  }
  function menu(atual) {
    var itens = staff()
      ? [["inicio", "Início", "home"], ["chamada", "Chamada", "check"], ["alunos", "Alunos", "users"], ["posicoes", "Posições", "play"], ["conta", "Conta", "user"]]
      : [["inicio", "Início", "home"], ["posicoes", "Posições", "play"], ["checkin", "Check-in", "qr"], ["evolucao", "Evolução", "up"], ["conta", "Conta", "user"]];
    return '<nav class="menu" aria-label="Menu principal">' + itens.map(function (i) {
      return '<a href="#' + i[0] + '"' + (i[0] === atual ? ' aria-current="page"' : "") + ">" + ico(i[2]) + i[1] + "</a>";
    }).join("") + "</nav>";
  }
  function avisoDemo() {
    return SERVIDOR ? "" : '<div class="aviso-demo">Modo demonstração: os dados ficam só neste celular.</div>';
  }
  function pagina(atual, html) {
    $app.innerHTML = avisoDemo() + '<div class="conteudo">' + html + "</div>" + menu(atual);
    window.scrollTo(0, 0);
  }

  /* ---------- números do aluno ---------- */
  function resumo(pres, perfil) {
    var hoje = new Date(), seg = segunda(hoje), dias = {}, desde = perfil.grau_desde || "0000";
    pres.forEach(function (p) { dias[p.data] = true; });
    var semana = [];
    for (var i = 0; i < 7; i++) { var d = new Date(seg); d.setDate(seg.getDate() + i); semana.push({ on: !!dias[dataISO(d)], hoje: dataISO(d) === dataISO(hoje), l: "STQQSSD"[i] }); }
    var nesta = semana.filter(function (x) { return x.on; }).length;
    var seq = 0, w = new Date(seg);
    if (!nesta) w.setDate(w.getDate() - 7);
    for (var k = 0; k < 260; k++) {
      var tem = false;
      for (var j = 0; j < 7; j++) { var x = new Date(w); x.setDate(w.getDate() + j); if (dias[dataISO(x)]) { tem = true; break; } }
      if (!tem) break; seq++; w.setDate(w.getDate() - 7);
    }
    var mesPref = dataISO(hoje).slice(0, 7);
    return {
      total: pres.length,
      desdeGrau: pres.filter(function (p) { return p.data >= desde; }).length,
      noMes: pres.filter(function (p) { return p.data.slice(0, 7) === mesPref; }).length,
      semana: semana, nestaSemana: nesta, sequencia: seq, dias: dias,
      hoje: pres.filter(function (p) { return p.data === dataISO(hoje); })
    };
  }

  var KIDS = ["cinza", "amarela", "laranja", "verde"];
  function praMim(lista) {
    var kid = S.perfil && KIDS.indexOf(S.perfil.faixa) >= 0;
    var f = lista.filter(function (a) { return kid ? a.publico === "crianca" : a.publico !== "crianca"; });
    return f.length ? f : lista;
  }
  function proximaAula(unidadeId) {
    var hoje = new Date(), m = agoraMin();
    var hojeLista = praMim(aulasDoDia(unidadeId, DK[hoje.getDay()]));
    for (var i = 0; i < hojeLista.length; i++) if (minutos(hojeLista[i].fim) >= m) return { aula: hojeLista[i], quando: "hoje", hoje: true };
    for (var d = 1; d <= 7; d++) {
      var x = new Date(hoje); x.setDate(hoje.getDate() + d);
      var l = praMim(aulasDoDia(unidadeId, DK[x.getDay()]));
      if (l.length) return { aula: l[0], quando: d === 1 ? "amanhã" : DIAS_LONGOS[x.getDay()].toLowerCase(), hoje: false };
    }
    return null;
  }

  function telaInicio() {
    var p = S.perfil, r = resumo(S.presencas, p), prox = proximaAula(p.academia), feitoHoje = r.hoje.length > 0;
    var d = new Date(), tag = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][d.getDay()] + " " + pad(d.getDate()) + "." + pad(d.getMonth() + 1);
    var html = topo(tag, "Oss,<br>" + esc(primeiroNome(p.nome)), staff() ? "/img/familia-paulista-2026.jpg" : FOTO_ACADEMIA[p.academia]);
    if (prox) {
      var acao = prox.hoje
        ? '<a class="bloco-aula-ci" href="#checkin">' + ico(feitoHoje ? "check" : "qr", 30, "#FFFFFF") + (feitoHoje ? "Outra aula" : "Check-in") + "</a>"
        : '<a class="bloco-aula-ci" href="#agenda">' + ico("cal", 30, "#FFFFFF") + "Agenda</a>";
      html += '<section class="max" style="padding:0 20px"><div class="bloco-aula' + (feitoHoje ? " feito" : "") + '"><div class="bloco-aula-info">' +
        '<span class="kicker">' + esc(prox.quando) + " · " + esc(nomeCurto(p.academia)) + "</span>" +
        '<span class="h">' + esc(prox.aula.hora) + '</span><span class="t">' + esc(prox.aula.turma) + "</span>" +
        (feitoHoje ? '<span style="font-size:13px;font-weight:700">' + ico("check", 14, "#FFFFFF") + " Presença de hoje: " + esc(r.hoje[0].turma) + " " + esc(r.hoje[0].hora) + "</span>" : "") +
        "</div>" + acao + "</div></section>";
    }
    html += '<section class="max" style="margin-top:18px"><div class="dupla"><div><span class="h">' + r.desdeGrau + '</span><span>aulas desde o último grau</span></div>' +
      '<div><span class="h">' + pad(r.sequencia) + "</span><span>" + (r.sequencia === 1 ? "semana seguida" : "semanas seguidas") + "</span></div></div>" +
      '<div style="padding:0 20px;display:flex;flex-direction:column;gap:8px">' + faixaVisual(p) +
      '<div style="display:flex;justify-content:space-between;align-items:center"><strong style="font-size:14px">' + esc(faixaTexto(p)) + '</strong><a class="link" href="#evolucao" style="min-height:36px;font-size:14px">Evolução →</a></div></div></section>';
    var est = estudeHoje();
    if (est) {
      html += '<section class="secao max"><a class="estude" href="#video/' + esc(est.id) + '"><div class="pos-img"><img src="' + esc(est.foto) + '" alt=""><span class="play">' + ico("tri", 12, "#FFFFFF") + "</span></div>" +
        '<div style="display:flex;flex-direction:column;gap:3px"><span class="kicker alerta">Estude hoje · ' + esc(est.dur) + '</span><strong style="font-size:17px">' + esc(est.titulo) + '</strong><span class="suave" style="font-size:13px">Prof. ' + esc(est.prof) + " · faixa " + esc(est.faixa) + "</span></div></a></section>";
    }
    html += secao("Sua semana",
      '<div class="semana">' + r.semana.map(function (x) { return "<div><span class=\"" + (x.on ? "on " : "") + (x.hoje ? "hoje" : "") + '"></span>' + x.l + "</div>"; }).join("") + "</div>" +
      '<p style="margin:0"><strong>' + r.nestaSemana + (r.nestaSemana === 1 ? " treino" : " treinos") + "</strong> esta semana</p>" +
      '<a class="link" href="#agenda">Agenda da semana →</a>');
    if (staff()) {
      html += secao("Professor", '<div class="lista"><a class="item" href="#chamada"><div><span class="t">Chamada de hoje</span><span class="s">Quem marcou presença em cada aula</span></div><span aria-hidden="true">→</span></a>' +
        '<a class="item" href="#alunos"><div><span class="t">Alunos</span><span class="s">Liberar cadastros e graduar</span></div><span aria-hidden="true">→</span></a></div>');
    }
    html += '<div style="height:12px"></div>';
    pagina("inicio", html);
  }

  /* ---------- posições (biblioteca) ---------- */
  var BIB = window.TRIPLEG_POSICOES || { categorias: [], videos: [] };
  function estudados() { try { return JSON.parse(localStorage.getItem("tg_estudados") || "[]"); } catch (e) { return []; } }
  function marcaEstudado(id) {
    var l = estudados(), i = l.indexOf(id);
    if (i >= 0) l.splice(i, 1); else l.push(id);
    try { localStorage.setItem("tg_estudados", JSON.stringify(l)); } catch (e) {}
    return i < 0;
  }
  function bibliotecaAberta() { return !(SERVIDOR && BIB.exemplo); }
  function estudeHoje() {
    if (!bibliotecaAberta()) return null;
    var feitos = estudados(), f = S.perfil.faixa;
    var meus = BIB.videos.filter(function (v) { return v.faixa === f && feitos.indexOf(v.id) < 0; });
    var resto = BIB.videos.filter(function (v) { return feitos.indexOf(v.id) < 0; });
    return meus[0] || resto[0] || null;
  }
  function video(id) { for (var i = 0; i < BIB.videos.length; i++) if (BIB.videos[i].id === id) return BIB.videos[i]; return null; }
  function linhaPos(v, n, feitos) {
    return '<a class="pos" href="#video/' + esc(v.id) + '"><span class="h n">' + pad(n) + '</span><div class="pos-img"><img src="' + esc(v.foto) + '" alt="" loading="lazy"></div>' +
      '<div style="display:flex;flex-direction:column;gap:2px"><span class="tt">' + esc(v.titulo) + (v.novo ? ' <span class="selo">NOVO</span>' : "") + '</span><span class="ss">Prof. ' + esc(v.prof) + " · faixa " + esc(v.faixa) + "</span></div>" +
      '<span class="dd' + (feitos.indexOf(v.id) >= 0 ? " feito" : "") + '">' + (feitos.indexOf(v.id) >= 0 ? "✓" : esc(v.dur)) + "</span></a>";
  }
  function listaPos() {
    var ui = S.ui, cat = ui.poCat || "Todas", fx = ui.poFaixa || "todas", q = (ui.poBusca || "").toLowerCase().trim(), feitos = estudados();
    var l = BIB.videos.filter(function (v) {
      return (cat === "Todas" || v.cat === cat) && (fx === "todas" || v.faixa === fx) &&
        (!q || (v.titulo + " " + v.prof + " " + v.cat).toLowerCase().indexOf(q) >= 0);
    });
    return l.length ? l.map(function (v, i) { return linhaPos(v, i + 1, feitos); }).join("") : '<p class="vazio">Nenhuma posição encontrada.</p>';
  }
  function telaPosicoes() {
    var profs = {}; BIB.videos.forEach(function (v) { profs[v.prof] = 1; });
    var html = topo(BIB.videos.length + " vídeos · " + Object.keys(profs).length + " professores", "Posi-<br>ções", "/img/tatame-1.jpg");
    if (!bibliotecaAberta()) {
      html += secao("Chegando", '<p style="margin:0">A biblioteca de posições entra na fase 3: os professores gravam e sobem os vídeos pelo próprio app, organizados por faixa e por posição.</p>');
      pagina("posicoes", html); return;
    }
    var ui = S.ui, cat = ui.poCat || "Todas", fx = ui.poFaixa || "todas";
    var faixas = ["todas"]; BIB.videos.forEach(function (v) { if (faixas.indexOf(v.faixa) < 0) faixas.push(v.faixa); });
    if (BIB.exemplo) html += '<p class="aviso-demo" style="margin:0;padding-top:8px">Vídeos de exemplo. Os de verdade chegam na fase 3.</p>';
    html += '<section class="max" style="padding:12px 20px 0"><label class="busca">' + ico("search", 18) + '<input type="search" data-acao="po-busca" placeholder="Buscar posição ou professor" aria-label="Buscar posição" value="' + esc(ui.poBusca || "") + '"></label></section>';
    html += '<section class="max" style="margin-top:12px"><div class="faixa-cats" role="group" aria-label="Categoria">' + ["Todas"].concat(BIB.categorias).map(function (c) {
      return '<button type="button" data-acao="po-cat" data-v="' + esc(c) + '" aria-pressed="' + (c === cat) + '">' + esc(c) + "</button>";
    }).join("") + '</div><div class="chips" style="padding:12px 20px 0" role="group" aria-label="Faixa">' + faixas.map(function (f) {
      return '<button type="button" data-acao="po-faixa" data-v="' + f + '" aria-pressed="' + (f === fx) + '">' + (f === "todas" ? "" : chip(f)) + (f === "todas" ? "Todas" : nomeFaixa(f)) + "</button>";
    }).join("") + '</div></section>';
    html += '<section class="max" style="padding:6px 20px 0" id="po-lista">' + listaPos() + "</section>";
    pagina("posicoes", html);
  }
  function telaVideo(id) {
    var v = video(id);
    if (!v || !bibliotecaAberta()) { location.hash = "posicoes"; return; }
    var feito = estudados().indexOf(v.id) >= 0;
    var mais = BIB.videos.filter(function (x) { return x.cat === v.cat && x.id !== v.id; });
    var html = '<div class="player">' + (v.url ? '<video src="' + esc(v.url) + '" controls playsinline poster="' + esc(v.foto) + '"></video>'
      : '<img src="' + esc(v.foto) + '" alt=""><button type="button" class="play-grande" data-acao="po-play" aria-label="Assistir">' + ico("tri", 30, "#FFFFFF") + "</button>") + "</div>";
    html += '<section class="secao max"><a class="link" href="#posicoes" style="min-height:36px;font-size:14px">← Posições</a>' +
      '<span class="kicker alerta">' + esc(v.cat) + " · faixa " + esc(v.faixa) + " · " + esc(v.dur) + "</span>" +
      '<h1 class="h" style="font-size:52px">' + esc(v.titulo) + "</h1>" +
      '<div style="display:flex;align-items:center;gap:10px">' + chip(v.faixa) + "<strong>Prof. " + esc(v.prof) + "</strong></div>" +
      '<p style="margin:0" class="suave">' + esc(v.desc) + "</p>" +
      '<button type="button" class="btn' + (feito ? " contorno" : "") + '" data-acao="po-estudado" data-v="' + esc(v.id) + '">' + (feito ? "✓ Estudado" : "Marcar como estudado") + "</button></section>";
    if (mais.length) html += secao("Mais de " + esc(v.cat), '<div>' + mais.map(function (x, i) { return linhaPos(x, i + 1, estudados()); }).join("") + "</div>");
    html += '<div style="height:12px"></div>';
    pagina("posicoes", html);
  }

  function abasUnidades(sel, acao) {
    return '<div class="abas" role="tablist" aria-label="Academia">' + D.unidades.map(function (u) {
      return '<button type="button" role="tab" data-acao="' + acao + '" data-v="' + u.id + '" aria-selected="' + (u.id === sel) + '">' + esc(nomeCurto(u.id)) + "</button>";
    }).join("") + "</div>";
  }

  function telaAgenda() {
    var ui = S.ui, un = ui.agUnidade || S.perfil.academia, hoje = DK[new Date().getDay()];
    var dia = ui.agDia || (hoje === "dom" ? "seg" : hoje);
    var dks = ["seg", "ter", "qua", "qui", "sex", "sab"], dls = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    var aulas = aulasDoDia(un, dia), u = unidade(un);
    var pend = u.aulas.filter(function (a) { return a.pendente; }).map(function (a) { return a.turma; });
    var html = topo("Turmas da semana", "Agenda", "/img/triptico-respeito.jpg");
    html += '<section class="secao max">' + abasUnidades(un, "ag-unidade") +
      '<div class="dias">' + dks.map(function (k, i) { return '<button type="button" data-acao="ag-dia" data-v="' + k + '" aria-pressed="' + (k === dia) + '">' + dls[i] + "</button>"; }).join("") + "</div>" +
      '<span class="suave" style="font-size:14px">' + esc(u.endereco) + "</span></section>";
    html += '<section class="secao max" style="padding-top:8px"><div class="lista">' +
      (aulas.length ? aulas.map(function (a) { return '<div class="aula"><span class="h">' + esc(a.hora) + '</span><div style="display:flex;flex-direction:column;gap:2px"><strong>' + esc(a.turma) + '</strong><span class="suave" style="font-size:14px">até ' + esc(a.fim) + "</span></div></div>"; }).join("")
        : '<p class="vazio">' + (pend.length && !u.aulas.some(function (a) { return !a.pendente; }) ? "Os horários desta academia entram aqui assim que forem confirmados." : "Sem aulas neste dia.") + "</p>") +
      "</div>" + (pend.length ? '<p class="suave" style="font-size:14px;margin:4px 0 0">A confirmar: ' + esc(pend.join(", ")) + ".</p>" : "") + "</section>";
    pagina("agenda", html);
  }

  function telaCheckin(arg) {
    var ui = S.ui, un = ui.ciUnidade || (arg && unidade(arg).id) || S.perfil.academia;
    var hojeISO = dataISO(), lista = aulasDoDia(un, DK[new Date().getDay()]);
    var feitas = {};
    S.presencas.forEach(function (p) { if (p.data === hojeISO && p.academia === un) feitas[chaveAula({ turma: p.turma, hora: p.hora })] = true; });
    var abertas = lista.filter(function (a) { return (!SERVIDOR || janelaAberta(a)) && !feitas[chaveAula(a)]; });
    if (!ui.ciSel || !lista.some(function (a) { return chaveAula(a) === ui.ciSel; })) ui.ciSel = abertas.length ? chaveAula(abertas[0]) : null;
    var html = topo(nomeCurto(un) + " · hoje", "Check-<br>in", "/img/tatame-3.jpg");
    if (ui.ciFeito) {
      var r = resumo(S.presencas, S.perfil);
      html += '<section class="secao max"><div class="cartao-vermelho">' + ico("check", 40, "#FFFFFF") +
        '<h2 class="h">Presença confirmada. Oss!</h2><span>' + esc(ui.ciFeito) + "</span></div>" +
        '<p style="margin:0">Você já soma <strong>' + r.desdeGrau + " aulas</strong> desde o último grau" + (r.sequencia > 1 ? " e <strong>" + r.sequencia + " semanas</strong> seguidas treinando" : "") + ". Bom treino!</p>" +
        '<a class="btn contorno" href="#inicio">Voltar ao início</a></section>';
      pagina(staff() ? "inicio" : "checkin", html);
      return;
    }
    html += '<section class="secao max">' + abasUnidades(un, "ci-unidade") + "<strong>Em qual aula você está?</strong>";
    if (!lista.length) {
      html += '<p class="vazio">Hoje não tem aula nesta academia.</p>';
    } else {
      html += lista.map(function (a) {
        var k = chaveAula(a), feita = feitas[k], aberta = !SERVIDOR || janelaAberta(a);
        var sub = feita ? "presença já marcada ✓" : aberta ? "até " + a.fim : (agoraMin() < minutos(a.hora) ? "abre " + ANTES + " min antes" : "encerrada");
        return '<button type="button" class="escolha" data-acao="ci-sel" data-v="' + esc(k) + '" aria-pressed="' + (ui.ciSel === k) + '"' + (feita || !aberta ? " disabled" : "") + '><span class="h">' + esc(a.hora) +
          '</span><span style="display:flex;flex-direction:column;gap:2px"><strong>' + esc(a.turma) + '</strong><span class="suave" style="font-size:13px">' + esc(sub) + '</span></span><span class="marca" aria-hidden="true"></span></button>';
      }).join("");
      html += '<button type="button" class="btn" data-acao="ci-confirmar"' + (ui.ciSel ? "" : " disabled") + ">Confirmar presença</button>";
      if (!SERVIDOR) html += '<p class="suave" style="font-size:13px;margin:0">No modo demonstração qualquer aula de hoje fica liberada. No app ligado, o check-in abre ' + ANTES + " min antes da aula e fecha " + DEPOIS + " min depois.</p>";
    }
    html += '<div class="erro" id="ci-erro" role="alert" hidden></div>';
    html += '<div style="display:flex;gap:12px;align-items:center;padding:14px 0;border-top:1px solid var(--fio);margin-top:4px">' + ico("qr", 36) + '<span class="suave" style="font-size:14px">Na academia, aponte a câmera para o QR code da entrada do tatame. Ele abre esta tela já na academia certa.</span></div></section>';
    pagina(staff() ? "inicio" : "checkin", html);
  }

  function telaEvolucao() {
    var p = S.perfil, r = resumo(S.presencas, p);
    var idx = ADULTO.indexOf(p.faixa);
    var html = topo(p.nome + (p.created_at ? " · desde " + dataCurta(p.created_at).slice(3) : ""), "Evo-<br>lução", "/img/triptico-disciplina.jpg");
    html += '<section class="secao max">' + faixaVisual(p) + '<h2 class="h" style="font-size:34px">' + esc(faixaTexto(p)) + "</h2>";
    if (idx >= 0) {
      html += '<div class="caminho">' + ADULTO.map(function (f, i) {
        return '<div class="' + (i > idx ? "depois " : "") + (i === idx ? "atual" : "") + '"><span style="display:block;height:14px;box-sizing:border-box;background:' + corFaixa(f) + (f === "branca" ? ';border:1px solid #000' : "") + '"></span><span>' + nomeFaixa(f) + "</span></div>";
      }).join("") + "</div>";
    }
    html += "</section>";
    html += '<section class="secao max"><div class="numeros">' +
      [[r.total, "aulas no total"], [r.desdeGrau, "desde o último grau"], [r.sequencia, r.sequencia === 1 ? "semana seguida" : "semanas seguidas"], [r.noMes, "treinos este mês"]]
        .map(function (n) { return '<div><span class="h">' + n[0] + "</span><span>" + n[1] + "</span></div>"; }).join("") + "</div></section>";
    var hoje = new Date(), ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1), fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    var cal = "";
    for (var i = 0; i < (ini.getDay() + 6) % 7; i++) cal += '<span class="fora"></span>';
    for (var d = 1; d <= fimMes; d++) { var iso = dataISO(new Date(hoje.getFullYear(), hoje.getMonth(), d)); cal += '<span class="' + (r.dias[iso] ? "on" : "") + '" title="' + d + '"></span>'; }
    html += secao(MESES[hoje.getMonth()].replace(/^./, function (c) { return c.toUpperCase(); }),
      '<div class="mes">' + cal + '</div><span class="suave" style="font-size:13px">Cada quadrado preto é um dia de treino. ' + r.noMes + " neste mês.</span>");
    var ult = S.presencas.slice(0, 8);
    html += secao("Últimos treinos", '<div class="lista">' + (ult.length ? ult.map(function (x) {
      return '<div class="item"><div><span class="t">' + esc(x.turma) + " · " + esc(x.hora) + '</span><span class="s">' + esc(nomeCurto(x.academia)) + (x.marcado_por ? " · marcado pelo professor" : "") + "</span></div><strong>" + dataCurta(x.data).slice(0, 5) + "</strong></div>";
    }).join("") : '<p class="vazio">Seu primeiro check-in aparece aqui.</p>') + "</div>");
    html += '<div style="height:12px"></div>';
    pagina("evolucao", html);
  }

  function blocoInstalar() {
    if (standalone()) return "";
    var android = S.ui.promptInstalar ? '<button type="button" class="btn preto" data-acao="instalar">Instalar o app neste celular</button>' : "";
    return '<div class="instalar"><strong>Deixe o app na tela do celular</strong>' + android +
      (iphone() ? "<span>No iPhone: abra no Safari, toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.</span>"
        : "<span>No Android: toque no menu <strong>⋮</strong> do Chrome e escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</span>") +
      "<span>Depois é só abrir pelo ícone. Você entra direto, sem digitar a senha de novo.</span></div>";
  }

  function telaConta() {
    var p = S.perfil;
    var html = topo(p.email || "", "Sua conta");
    html += secao("Seus dados", '<form class="form" data-form="dados">' +
      '<div class="campo"><label for="c-nome">Nome</label><input id="c-nome" name="nome" autocomplete="name" required value="' + esc(p.nome) + '"></div>' +
      '<div class="campo"><label for="c-tel">WhatsApp</label><input id="c-tel" name="telefone" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(p.telefone || "") + '"></div>' +
      '<button class="btn contorno" type="submit">Salvar</button></form>' +
      '<div class="lista" style="margin-top:8px">' +
      [["Academia", unidade(p.academia).nome], ["Faixa", faixaTexto(p).replace("Faixa ", "")], ["Perfil", p.papel === "admin" ? "Administrador" : p.papel === "professor" ? "Professor" : "Aluno"]]
        .map(function (x) { return '<div class="item"><span class="s">' + x[0] + '</span><strong style="text-align:right">' + esc(x[1]) + "</strong></div>"; }).join("") +
      '</div><p class="suave" style="font-size:13px;margin:0">Faixa e grau são atualizados pelo professor.</p>');
    html += '<section class="secao max">' + blocoInstalar() + "</section>";
    if (!SERVIDOR) {
      html += secao("Demonstração", '<button type="button" class="btn contorno" data-acao="demo-papel">' + (staff() ? "Ver como aluno" : "Ver como professor") + "</button>" +
        '<button type="button" class="link" data-acao="demo-zerar">Recomeçar a demonstração do zero</button>');
    }
    html += '<section class="secao max" style="padding-bottom:20px"><button type="button" class="btn preto" data-acao="sair">Sair da conta</button></section>';
    pagina("conta", html);
  }

  /* ---------- professor ---------- */
  function telaChamada() {
    var ui = S.ui, un = ui.chUnidade || S.perfil.academia, hojeISO = dataISO();
    var lista = aulasDoDia(un, DK[new Date().getDay()]);
    if (!ui.chAula || !lista.some(function (a) { return chaveAula(a) === ui.chAula; })) {
      var m = agoraMin(), atual = lista.filter(function (a) { return minutos(a.fim) + DEPOIS >= m; })[0] || lista[lista.length - 1];
      ui.chAula = atual ? chaveAula(atual) : null;
    }
    var aula = lista.filter(function (a) { return chaveAula(a) === ui.chAula; })[0];
    var html = topo(hojeTexto(), "Chamada");
    html += '<section class="secao max">' + abasUnidades(un, "ch-unidade");
    if (!lista.length) {
      html += '<p class="vazio">Hoje não tem aula cadastrada em ' + esc(unidade(un).nome) + ".</p></section>";
      pagina("chamada", html); return;
    }
    html += '<div class="campo"><label for="ch-aula">Aula</label><select id="ch-aula" data-acao="ch-aula">' + lista.map(function (a) {
      return '<option value="' + esc(chaveAula(a)) + '"' + (chaveAula(a) === ui.chAula ? " selected" : "") + ">" + esc(a.hora + " · " + a.turma) + "</option>";
    }).join("") + "</select></div></section>";
    html += '<section class="secao max" id="ch-lista"><p class="vazio">Carregando…</p></section>';
    html += '<section class="secao max nao-imprime" style="padding-bottom:20px"><a class="btn contorno" href="#qr/' + esc(un) + '">' + ico("qr", 20) + "QR code do tatame</a></section>";
    pagina("chamada", html);
    carregarChamada(aula, hojeISO);
  }
  function carregarChamada(aula, data) {
    var alvo = document.getElementById("ch-lista");
    if (!alvo || !aula) return;
    Promise.all([API.chamada(aula, data), S.ui.alunosCache ? Promise.resolve(S.ui.alunosCache) : API.alunos()]).then(function (r) {
      var pres = r[0], todos = r[1]; S.ui.alunosCache = todos;
      if (!document.getElementById("ch-lista")) return;
      var ids = {}; pres.forEach(function (p) { ids[p.aluno_id] = true; });
      var fora = todos.filter(function (a) { return a.status === "ativo" && a.academia === aula.unidade && !ids[a.id]; });
      var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="h" style="font-size:44px">' + pres.length +
        '<span style="font-size:22px;color:var(--suave)"> presentes</span></span><button type="button" class="mini" data-acao="ch-atualizar">Atualizar</button></div>' +
        '<span class="suave" style="font-size:14px">' + esc(aula.turma + " · " + aula.hora + " às " + aula.fim) + ". A lista atualiza sozinha a cada 20 segundos.</span>";
      h += '<div class="lista">' + (pres.length ? pres.map(function (p) {
        return '<div class="item"><div style="flex-direction:row;align-items:center;gap:12px">' + chip(p.faixa) + '<div style="display:flex;flex-direction:column;gap:2px"><span class="t">' + esc(p.nome) +
          '</span><span class="s">' + (p.marcado_por ? "marcado pelo professor" : "check-in pelo app às " + horaDe(p.created_at)) + "</span></div></div>" +
          '<button type="button" class="mini" data-acao="ch-remover" data-v="' + p.id + '">' + (S.ui.confirmarRemover === p.id ? "Confirmar" : "Tirar") + "</button></div>";
      }).join("") : '<p class="vazio">Ninguém marcou presença ainda.</p>') + "</div>";
      if (fora.length) {
        h += '<div class="campo" style="margin-top:6px"><label for="ch-add">Marcar aluno que esqueceu o check-in</label><div class="linha-form"><select id="ch-add">' +
          fora.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.nome) + "</option>"; }).join("") +
          '</select><button type="button" class="mini vermelho" data-acao="ch-add">Marcar</button></div></div>';
      }
      alvo.innerHTML = h;
    }).catch(function (e) { alvo.innerHTML = '<p class="erro">' + esc(traduz(e)) + "</p>"; });
  }
  function aulaDaChamada() {
    var un = S.ui.chUnidade || S.perfil.academia;
    return aulasDoDia(un, DK[new Date().getDay()]).filter(function (a) { return chaveAula(a) === S.ui.chAula; })[0];
  }

  function telaQR(arg) {
    var u = unidade(arg || S.perfil.academia);
    var url = location.origin + location.pathname + "#checkin/" + u.id;
    var svg = "";
    try { var q = window.qrcode(0, "M"); q.addData(url); q.make(); svg = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); } catch (e) { svg = "<p>" + esc(url) + "</p>"; }
    var html = topo(u.nome, "QR do tatame");
    html += '<section class="secao max"><div class="qr">' + svg + '</div><h2 class="h" style="font-size:34px;text-align:center">Check-in TripleG · ' + esc(nomeCurto(u.id)) + "</h2>" +
      '<p class="suave" style="margin:0;text-align:center">Aponte a câmera do celular. O app abre já na tela de check-in desta academia.</p>' +
      '<button type="button" class="btn nao-imprime" data-acao="imprimir">Imprimir</button><a class="btn contorno nao-imprime" href="#chamada">Voltar para a chamada</a></section>';
    pagina("chamada", html);
  }

  function telaAlunos() {
    var ui = S.ui, aba = ui.alAba || "pendente", filtro = ui.alUnidade || "todas";
    var html = topo("As 3 academias", "Alunos");
    html += '<section class="secao max" id="al-corpo"><p class="vazio">Carregando…</p></section>';
    pagina("alunos", html);
    API.alunos().then(function (todos) {
      S.ui.alunosCache = todos;
      var alvo = document.getElementById("al-corpo"); if (!alvo) return;
      var pend = todos.filter(function (a) { return a.status === "pendente"; });
      var ativos = todos.filter(function (a) { return a.status === "ativo" && (filtro === "todas" || a.academia === filtro); });
      if (!pend.length && aba === "pendente") aba = "ativo";
      var h = '<div class="abas" role="tablist"><button type="button" role="tab" data-acao="al-aba" data-v="pendente" aria-selected="' + (aba === "pendente") + '">Aguardando (' + pend.length + ')</button>' +
        '<button type="button" role="tab" data-acao="al-aba" data-v="ativo" aria-selected="' + (aba === "ativo") + '">Ativos (' + todos.filter(function (a) { return a.status === "ativo"; }).length + ")</button></div>";
      if (aba === "pendente") {
        h += '<p class="suave" style="font-size:14px;margin:0">Quem criou conta no app. Libere só quem é aluno da TripleG.</p><div class="lista">' + (pend.length ? pend.map(function (a) {
          return '<div class="item" style="flex-direction:column;align-items:stretch"><div><span class="t">' + esc(a.nome) + '</span><span class="s">' + esc(unidade(a.academia).nome + " · " + faixaTexto(a).replace("Faixa ", "faixa ") + (a.telefone ? " · " + a.telefone : "")) + "</span></div>" +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="mini vermelho" data-acao="al-liberar" data-v="' + esc(a.id) + '">Liberar</button><button type="button" class="mini" data-acao="al-recusar" data-v="' + esc(a.id) + '">Recusar</button></div></div>';
        }).join("") : '<p class="vazio">Nenhum cadastro esperando.</p>') + "</div>";
      } else {
        h += '<div class="campo"><label for="al-unidade">Academia</label><select id="al-unidade" data-acao="al-unidade"><option value="todas">Todas</option>' +
          D.unidades.map(function (u) { return '<option value="' + u.id + '"' + (filtro === u.id ? " selected" : "") + ">" + esc(u.nome) + "</option>"; }).join("") + "</select></div>";
        h += '<div class="lista">' + ativos.map(function (a) {
          var aberto = ui.alGraduar === a.id;
          var linha = '<div class="item" style="flex-direction:column;align-items:stretch;gap:10px"><div style="display:flex;flex-direction:row;justify-content:space-between;align-items:center;gap:10px"><div style="display:flex;flex-direction:row;align-items:center;gap:12px">' + chip(a.faixa) +
            '<div style="display:flex;flex-direction:column;gap:2px"><span class="t">' + esc(a.nome) + (a.papel !== "aluno" ? " · prof." : "") + '</span><span class="s">' + esc(faixaTexto(a).replace("Faixa ", "faixa ") + " · " + nomeCurto(a.academia)) + (a.grau_desde ? " · desde " + dataCurta(a.grau_desde) : "") + "</span></div></div>" +
            '<button type="button" class="mini" data-acao="al-abrir" data-v="' + esc(a.id) + '">' + (aberto ? "Fechar" : "Graduar") + "</button></div>";
          if (aberto) {
            linha += '<div class="linha-form" style="grid-template-columns:minmax(0,1fr) 110px"><div class="campo"><label for="g-f">Faixa</label><select id="g-f">' + FAIXAS.map(function (f) { return '<option value="' + f[0] + '"' + (f[0] === a.faixa ? " selected" : "") + ">" + f[1] + "</option>"; }).join("") + '</select></div>' +
              '<div class="campo"><label for="g-g">Grau</label><select id="g-g">' + [0, 1, 2, 3, 4, 5, 6].map(function (g) { return '<option value="' + g + '"' + (g === (a.grau || 0) ? " selected" : "") + ">" + (g ? g + "º" : "sem grau") + "</option>"; }).join("") + "</select></div></div>" +
              '<button type="button" class="btn" data-acao="al-salvar" data-v="' + esc(a.id) + '">Salvar graduação</button>';
          }
          return linha + "</div>";
        }).join("") + (ativos.length ? "" : '<p class="vazio">Nenhum aluno ativo nesta academia.</p>') + "</div>";
      }
      alvo.innerHTML = h;
    }).catch(function (e) { var alvo = document.getElementById("al-corpo"); if (alvo) alvo.innerHTML = '<p class="erro">' + esc(traduz(e)) + "</p>"; });
  }

  /* ---------- entrada, cadastro, senha ---------- */
  function entradaHTML(titulo, corpo) {
    return '<div class="entrada">' + (SERVIDOR ? "" : avisoDemo()) + '<div class="entrada-topo"><img class="topo-foto" src="/img/hero-guilherme.jpg" alt=""><img class="logo" src="/img/logo-branco.svg" alt="TripleG Team">' +
      '<div class="max" style="display:flex;flex-direction:column;gap:12px"><h1 class="h">' + titulo + '</h1></div></div><div class="entrada-corpo"><div class="max">' + corpo + "</div></div></div>";
  }
  function telaEntrar() {
    var demo = SERVIDOR ? "" : '<p class="suave" style="font-size:14px;margin:0">Para testar: <strong>lucas@tripleg.demo</strong> (aluno) ou <strong>giba@tripleg.demo</strong> (professor), senha <strong>tripleg</strong>. Ou crie uma conta.</p>';
    $app.innerHTML = entradaHTML("Bem-vindo<br>ao tatame",
      '<form class="form" data-form="entrar" novalidate>' + demo +
      '<div class="campo"><label for="e-email">E-mail</label><input id="e-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" required></div>' +
      '<div class="campo"><label for="e-senha">Senha</label><input id="e-senha" name="senha" type="password" autocomplete="current-password" required></div>' +
      '<p class="erro" role="alert" hidden></p><button class="btn" type="submit">Entrar</button></form>' +
      '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:8px"><a class="link" href="#esqueci">Esqueci minha senha</a><a class="link" href="#criar">Primeira vez? Criar conta</a></div>' +
      '<p class="suave" style="font-size:13px;margin:6px 0 0">Você só digita a senha uma vez. Depois o app entra sozinho neste celular.</p>' + blocoInstalar());
  }
  function telaCriar() {
    $app.innerHTML = entradaHTML("Criar<br>sua conta",
      '<form class="form" data-form="criar" novalidate>' +
      '<div class="campo"><label for="n-nome">Nome completo</label><input id="n-nome" name="nome" autocomplete="name" required></div>' +
      '<div class="campo"><label for="n-tel">WhatsApp</label><input id="n-tel" name="telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 90000-0000" required></div>' +
      '<div class="campo"><label for="n-un">Onde você treina</label><select id="n-un" name="academia">' + D.unidades.map(function (u) { return '<option value="' + u.id + '">' + esc(u.nome) + "</option>"; }).join("") + "</select></div>" +
      '<div class="linha-form" style="grid-template-columns:minmax(0,1fr) 120px"><div class="campo"><label for="n-faixa">Sua faixa</label><select id="n-faixa" name="faixa">' + FAIXAS.map(function (f) { return '<option value="' + f[0] + '">' + f[1] + "</option>"; }).join("") + "</select></div>" +
      '<div class="campo"><label for="n-grau">Grau</label><select id="n-grau" name="grau">' + [0, 1, 2, 3, 4].map(function (g) { return '<option value="' + g + '">' + (g ? g + "º" : "sem grau") + "</option>"; }).join("") + "</select></div></div>" +
      '<div class="campo"><label for="n-email">E-mail</label><input id="n-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" required></div>' +
      '<div class="campo"><label for="n-senha">Crie uma senha</label><input id="n-senha" name="senha" type="password" autocomplete="new-password" minlength="6" required><span class="dica">Pelo menos 6 caracteres.</span></div>' +
      '<p class="erro" role="alert" hidden></p><button class="btn" type="submit">Criar conta</button>' +
      '<p class="suave" style="font-size:13px;margin:0">Um professor confere e libera seu acesso. Faixa e grau também são confirmados por ele.</p></form>' +
      '<a class="link" href="#entrar" style="margin-top:8px">Já tenho conta: entrar</a>');
  }
  function telaEsqueci() {
    $app.innerHTML = entradaHTML("Nova<br>senha",
      '<form class="form" data-form="esqueci" novalidate><p style="margin:0">Digite o e-mail da sua conta. Enviamos um link para você criar uma senha nova.</p>' +
      '<div class="campo"><label for="r-email">E-mail</label><input id="r-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" required></div>' +
      '<p class="erro" role="alert" hidden></p><p class="ok" role="status" hidden></p><button class="btn" type="submit">Enviar link</button></form><a class="link" href="#entrar" style="margin-top:8px">Voltar para entrar</a>');
  }
  function telaNovaSenha() {
    $app.innerHTML = entradaHTML("Crie a<br>senha nova",
      '<form class="form" data-form="nova-senha" novalidate>' +
      '<div class="campo"><label for="s1">Senha nova</label><input id="s1" name="senha" type="password" autocomplete="new-password" minlength="6" required></div>' +
      '<div class="campo"><label for="s2">Repita a senha</label><input id="s2" name="senha2" type="password" autocomplete="new-password" minlength="6" required></div>' +
      '<p class="erro" role="alert" hidden></p><button class="btn" type="submit">Salvar e entrar</button></form>');
  }
  function telaPendente() {
    $app.innerHTML = entradaHTML("Quase<br>lá, " + esc(primeiroNome(S.perfil.nome)),
      (S.perfil.status === "inativo"
        ? '<p style="margin:0 0 14px">Seu acesso está desativado. Fale com a sua academia.</p>'
        : '<p style="margin:0 0 14px">Seu cadastro chegou na TripleG. Assim que um professor liberar, o app abre direto no seu início.</p>') +
      '<div class="form"><button type="button" class="btn" data-acao="recarregar">Já fui liberado, verificar</button><button type="button" class="btn contorno" data-acao="sair">Sair</button></div>' + blocoInstalar());
  }

  /* ================= render ================= */
  var timerChamada;
  function render() {
    clearInterval(timerChamada);
    var r = rota();
    if (r.nome === "espera") return;
    if (S.recuperando) { telaNovaSenha(); return; }
    if (!S.sessao || !S.perfil) {
      if (r.nome === "checkin") S.depoisDoLogin = "checkin/" + r.arg;
      if (r.nome === "criar") telaCriar(); else if (r.nome === "esqueci") telaEsqueci(); else telaEntrar();
      return;
    }
    if (S.perfil.status !== "ativo") { telaPendente(); return; }
    if (S.depoisDoLogin) { var d = S.depoisDoLogin; S.depoisDoLogin = null; location.hash = d; return; }
    var nome = r.nome;
    if (nome === "checkin" && r.arg) S.ui.ciUnidade = unidade(r.arg).id;
    if (nome !== "checkin") S.ui.ciFeito = null;
    if (!staff() && (nome === "chamada" || nome === "alunos" || nome === "qr")) nome = "inicio";
    switch (nome) {
      case "agenda": telaAgenda(); break;
      case "posicoes": telaPosicoes(); break;
      case "video": telaVideo(r.arg); break;
      case "checkin": telaCheckin(r.arg); break;
      case "evolucao": telaEvolucao(); break;
      case "conta": telaConta(); break;
      case "chamada":
        telaChamada();
        timerChamada = setInterval(function () { carregarChamada(aulaDaChamada(), dataISO()); }, 20000);
        break;
      case "qr": telaQR(r.arg); break;
      case "alunos": telaAlunos(); break;
      default: telaInicio();
    }
  }

  /* ================= ações ================= */
  function mostraErro(form, msg) { var e = form.querySelector(".erro"); if (e) { e.textContent = msg; e.hidden = !msg; } }
  function ocupado(form, sim) { var b = form.querySelector('button[type="submit"]'); if (b) { b.disabled = sim; if (sim) { b.dataset.t = b.textContent; b.textContent = "Aguarde…"; } else if (b.dataset.t) b.textContent = b.dataset.t; } }

  $app.addEventListener("submit", function (ev) {
    var f = ev.target, tipo = f.getAttribute("data-form");
    if (!tipo) return;
    ev.preventDefault();
    var v = {}; new FormData(f).forEach(function (val, k) { v[k] = String(val).trim(); });
    if (tipo !== "dados") mostraErro(f, "");
    if (tipo === "entrar") {
      if (!v.email || !v.senha) return mostraErro(f, "Preencha e-mail e senha.");
      ocupado(f, true);
      API.entrar(v.email, v.senha).then(carregarUsuario).then(function () { S.ui = {}; if (!S.depoisDoLogin) location.hash = "inicio"; render(); })
        .catch(function (e) { ocupado(f, false); mostraErro(f, traduz(e)); });
    } else if (tipo === "criar") {
      if (!v.nome || !v.telefone || !v.email || !v.senha) return mostraErro(f, "Preencha todos os campos.");
      if (v.senha.length < 6) return mostraErro(f, "A senha precisa ter pelo menos 6 caracteres.");
      ocupado(f, true);
      API.criarConta(v).then(function (res) {
        if (SERVIDOR && res && !res.session) {
          ocupado(f, false);
          f.innerHTML = '<p class="ok" role="status">Conta criada! Enviamos um e-mail para ' + esc(v.email) + '. Abra o link para confirmar e depois entre no app.</p><a class="btn" href="#entrar">Ir para entrar</a>';
          return;
        }
        return carregarUsuario().then(function () { location.hash = "inicio"; render(); });
      }).catch(function (e) { ocupado(f, false); mostraErro(f, traduz(e)); });
    } else if (tipo === "esqueci") {
      if (!v.email) return mostraErro(f, "Digite seu e-mail.");
      ocupado(f, true);
      API.esqueci(v.email).then(function () {
        ocupado(f, false); var ok = f.querySelector(".ok"); ok.textContent = "Pronto. Se esse e-mail tiver conta, o link chega em alguns minutos. Confira também o spam."; ok.hidden = false;
      }).catch(function (e) { ocupado(f, false); mostraErro(f, traduz(e)); });
    } else if (tipo === "nova-senha") {
      if ((v.senha || "").length < 6) return mostraErro(f, "A senha precisa ter pelo menos 6 caracteres.");
      if (v.senha !== v.senha2) return mostraErro(f, "As duas senhas não são iguais.");
      ocupado(f, true);
      API.novaSenha(v.senha).then(function () { S.recuperando = false; return carregarUsuario(); }).then(function () { history.replaceState(null, "", location.pathname + "#inicio"); render(); toast("Senha nova salva."); })
        .catch(function (e) { ocupado(f, false); mostraErro(f, traduz(e)); });
    } else if (tipo === "dados") {
      if (!v.nome) return;
      API.meusDados(S.sessao.uid, v).then(function () { S.perfil.nome = v.nome; S.perfil.telefone = v.telefone; toast("Dados salvos."); }).catch(function (e) { toast(traduz(e)); });
    }
  });

  $app.addEventListener("input", function (ev) {
    if (ev.target.getAttribute("data-acao") === "po-busca") {
      S.ui.poBusca = ev.target.value;
      var alvo = document.getElementById("po-lista"); if (alvo) alvo.innerHTML = listaPos();
    }
  });

  $app.addEventListener("change", function (ev) {
    var a = ev.target.getAttribute("data-acao");
    if (a === "ch-aula") { S.ui.chAula = ev.target.value; telaChamada(); }
    if (a === "al-unidade") { S.ui.alUnidade = ev.target.value; telaAlunos(); }
  });

  $app.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-acao]");
    if (!b || b.tagName === "SELECT") return;
    var a = b.getAttribute("data-acao"), v = b.getAttribute("data-v");
    switch (a) {
      case "ag-unidade": S.ui.agUnidade = v; telaAgenda(); break;
      case "po-cat": S.ui.poCat = v; telaPosicoes(); break;
      case "po-faixa": S.ui.poFaixa = v; telaPosicoes(); break;
      case "po-estudado": { var marcou = marcaEstudado(v); toast(marcou ? "Marcado como estudado. Oss!" : "Desmarcado."); telaVideo(v); break; }
      case "po-play": toast("Vídeo de exemplo: o vídeo de verdade entra aqui na fase 3."); break;
      case "ag-dia": S.ui.agDia = v; telaAgenda(); break;
      case "ci-unidade": S.ui.ciUnidade = v; S.ui.ciSel = null; telaCheckin(); break;
      case "ci-sel": S.ui.ciSel = v; telaCheckin(); break;
      case "ci-confirmar": {
        var un = S.ui.ciUnidade || S.perfil.academia;
        var aula = aulasDoDia(un, DK[new Date().getDay()]).filter(function (x) { return chaveAula(x) === S.ui.ciSel; })[0];
        if (!aula) return;
        b.disabled = true; b.textContent = "Confirmando…";
        API.marcar(S.sessao.uid, aula, dataISO()).then(function () { return API.presencas(S.sessao.uid); }).then(function (p) {
          S.presencas = p || []; S.ui.ciFeito = aula.turma + " das " + aula.hora + " · " + nomeCurto(un) + " · " + hojeTexto().toLowerCase(); telaCheckin();
          if (navigator.vibrate) navigator.vibrate(60);
        }).catch(function (e) {
          b.disabled = false; b.textContent = "Confirmar presença";
          var er = document.getElementById("ci-erro"); if (er) { er.textContent = traduz(e); er.hidden = false; }
        });
        break;
      }
      case "ch-unidade": S.ui.chUnidade = v; S.ui.chAula = null; telaChamada(); break;
      case "ch-atualizar": carregarChamada(aulaDaChamada(), dataISO()); break;
      case "ch-remover": {
        var id = isNaN(+v) ? v : +v;
        if (S.ui.confirmarRemover !== id) { S.ui.confirmarRemover = id; carregarChamada(aulaDaChamada(), dataISO()); return; }
        S.ui.confirmarRemover = null;
        API.remover(id).then(function () { toast("Presença retirada."); carregarChamada(aulaDaChamada(), dataISO()); }).catch(function (e) { toast(traduz(e)); });
        break;
      }
      case "ch-add": {
        var sel = document.getElementById("ch-add"), aulaC = aulaDaChamada();
        if (!sel || !aulaC) return;
        API.marcarPor(sel.value, aulaC, dataISO(), S.sessao.uid).then(function () { toast("Presença marcada."); carregarChamada(aulaC, dataISO()); }).catch(function (e) { toast(traduz(e)); });
        break;
      }
      case "imprimir": window.print(); break;
      case "al-aba": S.ui.alAba = v; telaAlunos(); break;
      case "al-liberar": API.liberar(v, "ativo").then(function () { toast("Aluno liberado."); telaAlunos(); }).catch(function (e) { toast(traduz(e)); }); break;
      case "al-recusar": API.liberar(v, "inativo").then(function () { toast("Cadastro recusado."); telaAlunos(); }).catch(function (e) { toast(traduz(e)); }); break;
      case "al-abrir": S.ui.alGraduar = S.ui.alGraduar === v ? null : v; telaAlunos(); break;
      case "al-salvar": {
        var f = document.getElementById("g-f").value, g = +document.getElementById("g-g").value;
        API.graduar(v, f, g).then(function () {
          S.ui.alGraduar = null; toast("Graduação salva. Oss!");
          if (v === S.sessao.uid) return carregarUsuario();
        }).then(telaAlunos).catch(function (e) { toast(traduz(e)); });
        break;
      }
      case "sair": API.sair().then(function () { S.sessao = null; S.perfil = null; S.ui = {}; location.hash = "entrar"; render(); }); break;
      case "recarregar": carregarUsuario().then(function () { render(); if (S.perfil && S.perfil.status !== "ativo") toast("Ainda aguardando liberação."); }); break;
      case "instalar":
        if (S.ui.promptInstalar) { S.ui.promptInstalar.prompt(); S.ui.promptInstalar.userChoice.then(function () { S.ui.promptInstalar = null; render(); }); }
        break;
      case "demo-papel": API.trocarPapel(S.sessao.uid).then(carregarUsuario).then(function () { S.ui = {}; location.hash = "inicio"; render(); }); break;
      case "demo-zerar": API.zerar().then(function () { S.sessao = null; S.perfil = null; S.ui = {}; location.hash = "entrar"; render(); }); break;
    }
  });

  window.addEventListener("hashchange", function () { S.ui.confirmarRemover = null; render(); });
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); S.ui.promptInstalar = e; var r = rota().nome; if (!S.sessao || r === "conta") render(); });

  /* ================= abertura ================= */
  var abertura = document.getElementById("abertura");
  var jaViu = false;
  try { jaViu = localStorage.getItem("tg_abertura") === "1"; localStorage.setItem("tg_abertura", "1"); } catch (e) {}
  if (jaViu) abertura.classList.add("rapida");
  var tempoMin = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 200 : (jaViu ? 750 : 1650);
  var pausaAbertura = new Promise(function (r) { setTimeout(r, tempoMin); });

  API.aoMudar(function (ev) {
    if (ev === "PASSWORD_RECOVERY") { S.recuperando = true; history.replaceState(null, "", location.pathname + "#nova-senha"); render(); }
    if (ev === "SIGNED_OUT") { S.sessao = null; S.perfil = null; }
  });

  Promise.all([carregarUsuario().catch(function () {}), pausaAbertura]).then(function () {
    if (rota().nome === "espera") { setTimeout(function () { if (!S.recuperando) { history.replaceState(null, "", location.pathname + "#inicio"); carregarUsuario().then(render); } }, 800); }
    $app.hidden = false;
    render();
    abertura.classList.add("sai");
    setTimeout(function () { abertura.remove(); }, 400);
  });

  /* volta ao app depois de um tempo: atualiza presença e perfil */
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && S.sessao) carregarUsuario().then(function () { var n = rota().nome; if (n === "inicio" || n === "evolucao" || !n) render(); }).catch(function () {});
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("/app/sw.js", { scope: "/app/" }).catch(function () {}); });
  }
})();
