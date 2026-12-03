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
    trofeu: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a2 2 0 0 0 3 4M16 6h3a2 2 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>',
    relogio: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    money: '<rect x="2" y="6" width="20" height="12"/><circle cx="12" cy="12" r="3"/>',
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
      marcar: function (uid, a, data, token) {
        return sb.rpc("fazer_checkin", { p_academia: a.unidade, p_turma: a.turma, p_hora: a.hora, p_token: token || null }).then(ok);
      },
      aprovar: function (id, sim) { return sb.rpc("aprovar_presenca", { presenca: id, aprovar: sim }).then(ok); },
      qrToken: function (un) { return sb.rpc("token_qr", { unidade: un }).then(ok); },
      trocarQr: function (un) { return sb.rpc("trocar_token_qr", { unidade: un }).then(ok); },
      marcarPor: function (alunoId, a, data, profId) {
        return sb.from("presencas").insert({ aluno_id: alunoId, academia: a.unidade, turma: a.turma, hora: a.hora, data: data, marcado_por: profId, status: "confirmada" }).then(ok);
      },
      chamada: function (a, data) {
        return sb.from("presencas").select("id, created_at, marcado_por, status, aluno_id, aluno:profiles!presencas_aluno_id_fkey(nome, faixa, grau)")
          .eq("academia", a.unidade).eq("data", data).eq("turma", a.turma).eq("hora", a.hora).order("created_at").then(ok)
          .then(function (rows) { return rows.map(function (r) { return { id: r.id, aluno_id: r.aluno_id, nome: r.aluno ? r.aluno.nome : "", faixa: r.aluno ? r.aluno.faixa : "branca", grau: r.aluno ? r.aluno.grau : 0, created_at: r.created_at, marcado_por: r.marcado_por, status: r.status }; }); });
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
      try { var db = JSON.parse(localStorage.getItem(CHAVE)); if (db && db.profiles) return completa(db); } catch (e) {}
      return completa(semente());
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
    /* partes novas do modo demonstração: metas, agendamentos, mensalidades, avisos */
    var completa = function (db) {
      var mudou = false, hoje = new Date();
      if (!db.config) {
        var metas = {};
        ["branca", "azul", "roxa", "marrom"].forEach(function (f) { for (var g = 0; g <= 4; g++) metas[f + "-" + g] = f === "branca" ? 30 : 60; });
        ["cinza", "amarela", "laranja", "verde"].forEach(function (f) { for (var g = 0; g <= 4; g++) metas[f + "-" + g] = 20; });
        db.config = { metas: metas, mensalidade: { valor: 150, dia: 10 } }; mudou = true;
      }
      if (!db.agendamentos) { db.agendamentos = []; mudou = true; }
      if (!db.agSemente) {
        db.agSemente = true; mudou = true;
        db.profiles.forEach(function (p, k) {
          if (p.status !== "ativo" || p.papel !== "aluno" || p.id === "aluno-lucas") return;
          for (var d = 0; d < 7; d++) {
            var dia = new Date(hoje); dia.setDate(dia.getDate() + d);
            var aulas = aulasDoDia(p.academia, DK[dia.getDay()]);
            if (!aulas.length || (d + k) % 3 === 0) continue;
            var a = aulas[(k + d) % aulas.length];
            db.agendamentos.push({ id: db.seq++, aluno_id: p.id, academia: p.academia, turma: a.turma, hora: a.hora, data: dataISO(dia) });
          }
        });
      }
      if (!db.avisos) {
        db.avisos = [
          { id: db.seq++, titulo: "Sábado tem aula grátis para crianças", texto: "Traga um filho, sobrinho ou vizinho para conhecer o jiu-jitsu.", academia: null, created_at: new Date(hoje - 2 * 864e5).toISOString() },
          { id: db.seq++, titulo: "Graduação de fim de ano", texto: "Fique de olho: a data sai aqui no app.", academia: "itapecerica", created_at: new Date(hoje - 5 * 864e5).toISOString() }
        ]; mudou = true;
      }
      if (!db.mensalidades) {
        db.mensalidades = [];
        db.profiles.forEach(function (p) {
          if (p.status !== "ativo" || p.papel !== "aluno") return;
          for (var m = -2; m <= 0; m++) {
            var d = new Date(hoje.getFullYear(), hoje.getMonth() + m, 10), comp = dataISO(d).slice(0, 7);
            var pago = m < 0 && !(p.id === "a4" && m === -1);
            db.mensalidades.push({ id: db.seq++, aluno_id: p.id, competencia: comp, valor: 150, vencimento: dataISO(d), pago_em: pago ? dataISO(new Date(d.getFullYear(), d.getMonth(), 8)) : null });
          }
        });
        mudou = true;
      }
      if (mudou) guardar(db);
      return db;
    };
    var novoToken = function () { var c = "abcdefghijkmnpqrstuvwxyz23456789", t = ""; for (var i = 0; i < 12; i++) t += c.charAt(Math.floor(Math.random() * c.length)); return t; };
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
      marcar: function (uid, a, data, token, por) {
        var db = carregar(); db.qr = db.qr || {};
        var st = por || (token && db.qr[a.unidade] && db.qr[a.unidade] === token) ? "confirmada" : "pendente";
        var ja = db.presencas.filter(function (x) { return x.aluno_id === uid && x.data === data && x.turma === a.turma && x.hora === a.hora; })[0];
        if (ja) { if (st === "confirmada") ja.status = "confirmada"; guardar(db); return espera(ja.status || "confirmada"); }
        db.presencas.push({ id: db.seq++, aluno_id: uid, academia: a.unidade, turma: a.turma, hora: a.hora, data: data, created_at: new Date().toISOString(), marcado_por: por || null, status: st });
        guardar(db); return espera(st);
      },
      marcarPor: function (alunoId, a, data, profId) { return API.marcar(alunoId, a, data, null, profId); },
      aprovar: function (id, sim) {
        var db = carregar();
        if (sim) db.presencas.forEach(function (x) { if (x.id === id) x.status = "confirmada"; });
        else db.presencas = db.presencas.filter(function (x) { return x.id !== id; });
        guardar(db); return espera(true);
      },
      qrToken: function (un) { var db = carregar(); db.qr = db.qr || {}; if (!db.qr[un]) { db.qr[un] = novoToken(); guardar(db); } return espera(db.qr[un]); },
      trocarQr: function (un) { var db = carregar(); db.qr = db.qr || {}; db.qr[un] = novoToken(); guardar(db); return espera(db.qr[un]); },
      chamada: function (a, data) {
        var db = carregar();
        return espera(db.presencas.filter(function (x) { return x.academia === a.unidade && x.data === data && x.turma === a.turma && x.hora === a.hora; })
          .map(function (x) { var p = acha(db, x.aluno_id) || {}; return { id: x.id, aluno_id: x.aluno_id, nome: p.nome, faixa: p.faixa, grau: p.grau, created_at: x.created_at, marcado_por: x.marcado_por, status: x.status || "confirmada" }; }));
      },
      remover: function (id) { var db = carregar(); db.presencas = db.presencas.filter(function (x) { return x.id !== id; }); guardar(db); return espera(true); },
      alunos: function () { return espera(carregar().profiles.map(publico).sort(function (a, b) { return a.nome.localeCompare(b.nome); })); },
      liberar: function (id, status) { var db = carregar(), p = acha(db, id); p.status = status; if (status === "ativo" && !p.grau_desde) p.grau_desde = dataISO(); guardar(db); return espera(true); },
      graduar: function (id, faixa, grau) { var db = carregar(), p = acha(db, id); p.faixa = faixa; p.grau = grau; p.grau_desde = dataISO(); guardar(db); return espera(true); },
      trocarPapel: function (uid) { var db = carregar(), p = acha(db, uid); p.papel = p.papel === "aluno" ? "admin" : "aluno"; guardar(db); return espera(true); },
      zerar: function () { localStorage.removeItem(CHAVE); localStorage.removeItem("tg_demo_sessao"); return espera(true); }
    };
  }

  /* ================= dados novos: metas, ranking, agenda, mensalidades, avisos ================= */
  function contarRanking(rows, desde, unidadeId, perfis) {
    var cont = {};
    rows.forEach(function (x) { if (x.status !== "pendente" && x.data >= desde && (!unidadeId || x.academia === unidadeId)) cont[x.aluno_id] = (cont[x.aluno_id] || 0) + 1; });
    return Object.keys(cont).map(function (id) { var p = perfis[id] || {}; return { aluno_id: id, nome: p.nome || "", faixa: p.faixa || "branca", grau: p.grau || 0, academia: p.academia, total: cont[id] }; })
      .sort(function (a, b) { return b.total - a.total || a.nome.localeCompare(b.nome); });
  }
  if (SERVIDOR) {
    var sbx = sb;
    Object.assign(API, {
      config: function () { return sbx.from("config").select("*").then(ok).then(function (rows) { var c = {}; rows.forEach(function (r) { c[r.chave] = r.valor; }); return c; }); },
      salvarConfig: function (chave, valor) { return sbx.from("config").upsert({ chave: chave, valor: valor }).then(ok); },
      definirMeta: function (id, aulas) { return sbx.rpc("definir_meta", { aluno: id, aulas: aulas }).then(ok); },
      ranking: function (desde, unidadeId) { return sbx.rpc("ranking", { desde: desde, unidade: unidadeId || null }).then(ok); },
      meusAgendamentos: function (uid) { return sbx.from("agendamentos").select("*").eq("aluno_id", uid).gte("data", dataISO()).then(ok); },
      agendar: function (uid, a, data) { return sbx.from("agendamentos").insert({ aluno_id: uid, academia: a.unidade, turma: a.turma, hora: a.hora, data: data }).then(ok); },
      desagendar: function (uid, a, data) { return sbx.from("agendamentos").delete().eq("aluno_id", uid).eq("academia", a.unidade).eq("turma", a.turma).eq("hora", a.hora).eq("data", data).then(ok); },
      quemVaiDia: function (un, data) { return sbx.rpc("quem_vai", { p_academia: un, p_data: data }).then(ok); },
      agendados: function (a, data) {
        return sbx.from("agendamentos").select("aluno_id, aluno:profiles!agendamentos_aluno_id_fkey(nome, faixa)").eq("academia", a.unidade).eq("turma", a.turma).eq("hora", a.hora).eq("data", data).then(ok)
          .then(function (r) { return r.map(function (x) { return { aluno_id: x.aluno_id, nome: x.aluno ? x.aluno.nome : "", faixa: x.aluno ? x.aluno.faixa : "branca" }; }); });
      },
      minhasMensalidades: function (uid) { return sbx.from("mensalidades").select("*").eq("aluno_id", uid).order("vencimento", { ascending: false }).then(ok); },
      mensalidadesDoMes: function (comp) {
        return sbx.from("mensalidades").select("*, aluno:profiles!mensalidades_aluno_id_fkey(nome, telefone, academia)").eq("competencia", comp).order("vencimento").then(ok)
          .then(function (r) { return r.map(function (x) { var a = x.aluno || {}; x.nome = a.nome; x.telefone = a.telefone; x.academia = a.academia; return x; }); });
      },
      gerarMensalidades: function (comp) { return sbx.rpc("gerar_mensalidades", { comp: comp }).then(ok); },
      darBaixa: function (id, pago) { return sbx.from("mensalidades").update({ pago_em: pago ? dataISO() : null }).eq("id", id).then(ok); },
      avisos: function () { return sbx.from("avisos").select("*").order("created_at", { ascending: false }).limit(50).then(ok); },
      publicarAviso: function (d) { return sbx.from("avisos").insert({ titulo: d.titulo, texto: d.texto, academia: d.academia || null }).then(ok); },
      apagarAviso: function (id) { return sbx.from("avisos").delete().eq("id", id).then(ok); }
    });
  } else {
    var perfisMapa = function (db) { var m = {}; db.profiles.forEach(function (p) { m[p.id] = p; }); return m; };
    Object.assign(API, {
      config: function () { return espera(JSON.parse(JSON.stringify(carregar().config))); },
      salvarConfig: function (chave, valor) { var db = carregar(); db.config[chave] = valor; guardar(db); return espera(true); },
      definirMeta: function (id, aulas) { var db = carregar(), p = acha(db, id); p.meta_aulas = aulas == null || aulas === "" ? null : +aulas; guardar(db); return espera(true); },
      ranking: function (desde, unidadeId) { var db = carregar(); return espera(contarRanking(db.presencas, desde, unidadeId, perfisMapa(db))); },
      meusAgendamentos: function (uid) { var h = dataISO(); return espera(carregar().agendamentos.filter(function (x) { return x.aluno_id === uid && x.data >= h; })); },
      agendar: function (uid, a, data) {
        var db = carregar();
        if (db.agendamentos.some(function (x) { return x.aluno_id === uid && x.data === data && x.turma === a.turma && x.hora === a.hora && x.academia === a.unidade; })) return espera(true);
        db.agendamentos.push({ id: db.seq++, aluno_id: uid, academia: a.unidade, turma: a.turma, hora: a.hora, data: data }); guardar(db); return espera(true);
      },
      desagendar: function (uid, a, data) {
        var db = carregar();
        db.agendamentos = db.agendamentos.filter(function (x) { return !(x.aluno_id === uid && x.data === data && x.turma === a.turma && x.hora === a.hora && x.academia === a.unidade); });
        guardar(db); return espera(true);
      },
      quemVaiDia: function (un, data) {
        var db = carregar();
        return espera(db.agendamentos.filter(function (x) { return x.academia === un && x.data === data; })
          .map(function (x) { var p = acha(db, x.aluno_id) || {}; return { turma: x.turma, hora: x.hora, aluno_id: x.aluno_id, nome: p.nome || "", faixa: p.faixa || "branca", grau: p.grau || 0 }; }));
      },
      agendados: function (a, data) {
        var db = carregar();
        return espera(db.agendamentos.filter(function (x) { return x.academia === a.unidade && x.data === data && x.turma === a.turma && x.hora === a.hora; })
          .map(function (x) { var p = acha(db, x.aluno_id) || {}; return { aluno_id: x.aluno_id, nome: p.nome, faixa: p.faixa }; }));
      },
      minhasMensalidades: function (uid) { return espera(carregar().mensalidades.filter(function (x) { return x.aluno_id === uid; }).sort(function (a, b) { return a.vencimento < b.vencimento ? 1 : -1; })); },
      mensalidadesDoMes: function (comp) {
        var db = carregar();
        return espera(db.mensalidades.filter(function (x) { return x.competencia === comp; }).map(function (x) { var p = acha(db, x.aluno_id) || {}; var c = JSON.parse(JSON.stringify(x)); c.nome = p.nome; c.telefone = p.telefone; c.academia = p.academia; return c; })
          .sort(function (a, b) { return (a.nome || "").localeCompare(b.nome || ""); }));
      },
      gerarMensalidades: function (comp) {
        var db = carregar(), cfg = db.config.mensalidade || { valor: 150, dia: 10 }, n = 0;
        db.profiles.forEach(function (p) {
          if (p.status !== "ativo" || p.papel !== "aluno") return;
          if (db.mensalidades.some(function (x) { return x.aluno_id === p.id && x.competencia === comp; })) return;
          db.mensalidades.push({ id: db.seq++, aluno_id: p.id, competencia: comp, valor: cfg.valor, vencimento: comp + "-" + pad(cfg.dia), pago_em: null }); n++;
        });
        guardar(db); return espera(n);
      },
      darBaixa: function (id, pago) { var db = carregar(); db.mensalidades.forEach(function (x) { if (x.id === id) x.pago_em = pago ? dataISO() : null; }); guardar(db); return espera(true); },
      avisos: function () { return espera(carregar().avisos.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; })); },
      publicarAviso: function (d) { var db = carregar(); db.avisos.push({ id: db.seq++, titulo: d.titulo, texto: d.texto, academia: d.academia || null, created_at: new Date().toISOString() }); guardar(db); return espera(true); },
      apagarAviso: function (id) { var db = carregar(); db.avisos = db.avisos.filter(function (x) { return x.id !== id; }); guardar(db); return espera(true); }
    });
  }

  /* ================= estado ================= */
  var S = { sessao: null, perfil: null, presencas: [], recuperando: false, ui: {}, depoisDoLogin: null };
  function staff() { return S.perfil && (S.perfil.papel === "professor" || S.perfil.papel === "admin") && S.perfil.status === "ativo"; }

  function carregarUsuario() {
    return API.sessao().then(function (s) {
      S.sessao = s;
      if (!s) { S.perfil = null; S.presencas = []; return; }
      return Promise.all([API.perfil(s.uid), API.presencas(s.uid)]).then(function (r) {
        S.perfil = r[0]; S.presencas = r[1] || [];
        if (S.perfil.status !== "ativo") return;
        return Promise.all([API.config().catch(function () { return {}; }), API.meusAgendamentos(s.uid).catch(function () { return []; }),
          API.minhasMensalidades(s.uid).catch(function () { return []; }), API.avisos().catch(function () { return []; })])
          .then(function (x) { S.config = x[0] || {}; S.agend = x[1] || []; S.mens = x[2] || []; S.avisos = x[3] || []; });
      });
    });
  }

  /* ================= rotas ================= */
  function rota() {
    var h = location.hash.replace(/^#\/?/, "");
    if (/access_token|error_description|type=recovery/.test(h)) return { nome: "espera", arg: "" };
    var p = h.split("/");
    return { nome: p[0] || "", arg: decodeURIComponent(p[1] || ""), arg2: decodeURIComponent(p[2] || "") };
  }
  function ir(r) { if (location.hash === "#" + r) render(); else location.hash = r; }

  /* ================= telas ================= */
  var FOTO_ACADEMIA = { itapecerica: "/img/hero-guilherme.jpg", juquitiba: "/img/hero-gustavo.jpg", embu: "/img/hero-giba.jpg" };
  function topo(tag, titulo, foto) {
    return '<header class="topo' + (foto ? " com-foto" : "") + '">' + (foto ? '<img class="topo-foto" src="' + esc(foto) + '" alt="">' : "") +
      '<div class="max topo-dentro"><div class="topo-linha"><img src="/img/logo-branco.svg" alt="TripleG Team"><span class="topo-dir"><span class="tag">' + esc(tag) + '</span><button type="button" class="ajuda" data-acao="tut-abrir" aria-label="Como funciona o app">?</button></span></div>' +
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

  /* ---------- metas de graduação ---------- */
  function metaPadrao(faixa, grau) { var m = (S.config && S.config.metas) || {}; var v = m[faixa + "-" + (grau || 0)]; return v ? +v : null; }
  function metaDe(p) { return p.meta_aulas != null && p.meta_aulas !== "" ? +p.meta_aulas : metaPadrao(p.faixa, p.grau); }
  function proximoGrau(p) { return (p.grau || 0) < 4 ? ((p.grau || 0) + 1) + "º grau" : "próxima faixa"; }
  function brl(v) { return "R$ " + Number(v || 0).toFixed(2).replace(".", ","); }
  function compAtual(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
  function nomeComp(comp) { var p = comp.split("-"); return MESES[+p[1] - 1] + (+p[0] !== new Date().getFullYear() ? " de " + p[0] : ""); }
  function statusMens(m) { if (m.pago_em) return "paga"; return m.vencimento < dataISO() ? "atrasada" : "aberta"; }
  function avisosParaMim() { var a = S.perfil ? S.perfil.academia : null; return (S.avisos || []).filter(function (x) { return staff() || !x.academia || x.academia === a; }); }
  function avisosNovos() { var v = ""; try { v = localStorage.getItem("tg_avisos_visto") || ""; } catch (e) {} return avisosParaMim().filter(function (x) { return x.created_at > v; }).length; }
  function zapLink(tel, msg) { var d = String(tel || "").replace(/\D/g, ""); if (!d) return ""; if (d.length <= 11) d = "55" + d; return "https://wa.me/" + d + "?text=" + encodeURIComponent(msg); }

  /* Pix copia e cola (BR Code estático) a partir da chave em config.js */
  function pixPayload(valor, txid) {
    var px = C.pix || {}; if (!px.chave) return "";
    var f = function (id, v) { v = String(v); return id + pad(v.length) + v; };
    var semAcento = function (t, n) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().slice(0, n); };
    var p = f("00", "01") + f("26", f("00", "br.gov.bcb.pix") + f("01", px.chave)) + f("52", "0000") + f("53", "986") +
      (valor ? f("54", Number(valor).toFixed(2)) : "") + f("58", "BR") + f("59", semAcento(px.nome || "TRIPLEG TEAM", 25)) + f("60", semAcento(px.cidade || "ITAPECERICA", 15)) +
      f("62", f("05", (txid || "***").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) + "6304";
    var crc = 0xFFFF;
    for (var i = 0; i < p.length; i++) { crc ^= p.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF; }
    return p + ("000" + crc.toString(16).toUpperCase()).slice(-4);
  }

  /* ---------- números do aluno ---------- */
  function resumo(pres, perfil) {
    var todas = pres; pres = pres.filter(function (p) { return p.status !== "pendente"; });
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
      hoje: todas.filter(function (p) { return p.data === dataISO(hoje); }),
      pendentes: todas.filter(function (p) { return p.status === "pendente"; }).length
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
    var html = topo(tag, "Oss, " + esc(primeiroNome(p.nome)));
    if (prox) {
      var acao = prox.hoje
        ? '<a class="bloco-aula-ci" href="#checkin">' + ico(feitoHoje ? "check" : "qr", 30, "#FFFFFF") + (feitoHoje ? "Outra aula" : "Check-in") + "</a>"
        : '<a class="bloco-aula-ci" href="#agenda">' + ico("cal", 30, "#FFFFFF") + "Agenda</a>";
      html += '<section class="max" style="padding:0 20px"><div class="bloco-aula' + (feitoHoje ? " feito" : "") + '"><div class="bloco-aula-info">' +
        '<span class="kicker">' + esc(prox.quando) + " · " + esc(nomeCurto(p.academia)) + "</span>" +
        '<span class="h">' + esc(prox.aula.hora) + '</span><span class="t">' + esc(prox.aula.turma) + "</span>" +
        (feitoHoje ? '<span style="font-size:13px;font-weight:700">' + ico("check", 14, "#FFFFFF") + (r.hoje[0].status === "pendente" ? " Aguardando o professor: " : " Presença de hoje: ") + esc(r.hoje[0].turma) + " " + esc(r.hoje[0].hora) + "</span>" : "") +
        "</div>" + acao + "</div></section>";
    }
    var meta = metaDe(p);
    var celula1 = meta
      ? '<div><span class="h">' + r.desdeGrau + '<span style="font-size:26px;color:var(--suave)">/' + meta + '</span></span><span>' + (r.desdeGrau >= meta ? "meta batida para o " : "aulas para o ") + proximoGrau(p) + "</span></div>"
      : '<div><span class="h">' + r.desdeGrau + '</span><span>aulas desde o último grau</span></div>';
    var mAberta = (S.mens || []).filter(function (m) { return !m.pago_em; }).sort(function (a, b) { return a.vencimento < b.vencimento ? -1 : 1; })[0];
    if (mAberta && !staff()) {
      var atrasada = statusMens(mAberta) === "atrasada";
      html += '<section class="max" style="padding:12px 20px 0"><a class="item" href="#conta" style="border:2px solid ' + (atrasada ? "var(--vermelho)" : "var(--fio)") + ';padding:12px 14px"><div><span class="t">Mensalidade de ' + esc(nomeComp(mAberta.competencia)) + '</span><span class="s">' +
        (atrasada ? "Venceu em " : "Vence em ") + dataCurta(mAberta.vencimento).slice(0, 5) + " · " + brl(mAberta.valor) + '</span></div><strong class="' + (atrasada ? "alerta" : "") + '">Pagar →</strong></a></section>';
    }
    html += '<section class="max" style="margin-top:18px"><div class="dupla">' + celula1 +
      '<div><span class="h">' + pad(r.sequencia) + "</span><span>" + (r.sequencia === 1 ? "semana seguida" : "semanas seguidas") + "</span></div></div>" +
      '<div style="padding:0 20px;display:flex;flex-direction:column;gap:8px">' + (meta ? '<div class="barra" aria-hidden="true"><div style="width:' + Math.min(100, Math.round(r.desdeGrau * 100 / meta)) + '%"></div></div>' : "") + faixaVisual(p) +
      '<div style="display:flex;justify-content:space-between;align-items:center"><strong style="font-size:14px">' + esc(faixaTexto(p)) + '</strong><a class="link" href="#evolucao" style="min-height:36px;font-size:14px">Evolução →</a></div></div></section>';
    var est = estudeHoje();
    if (est) {
      html += '<section class="secao max"><a class="estude" href="#video/' + esc(est.id) + '"><div class="pos-img"><img src="' + esc(est.foto) + '" alt=""><span class="play">' + ico("tri", 12, "#FFFFFF") + "</span></div>" +
        '<div style="display:flex;flex-direction:column;gap:3px"><span class="kicker alerta">Estude hoje · ' + esc(est.dur) + '</span><strong style="font-size:17px">' + esc(est.titulo) + '</strong><span class="suave" style="font-size:13px">Prof. ' + esc(est.prof) + " · faixa " + esc(est.faixa) + "</span></div></a></section>";
    }
    var novos = avisosNovos();
    html += '<section class="secao max"><div class="atalhos">' +
      [["agenda", "cal", "Agenda", ""], ["ranking", "trofeu", "Ranking", ""], ["cronometro", "relogio", "Cronômetro", ""], ["avisos", "sino", "Avisos", novos ? String(novos) : ""]]
        .map(function (a) { return '<a href="#' + a[0] + '">' + ico(a[1], 26) + "<span>" + a[2] + "</span>" + (a[3] ? '<b class="conta-bola">' + a[3] + "</b>" : "") + "</a>"; }).join("") + "</div></section>";
    html += secao("Sua semana",
      '<div class="semana">' + r.semana.map(function (x) { return "<div><span class=\"" + (x.on ? "on " : "") + (x.hoje ? "hoje" : "") + '"></span>' + x.l + "</div>"; }).join("") + "</div>" +
      '<p style="margin:0"><strong>' + r.nestaSemana + (r.nestaSemana === 1 ? " treino" : " treinos") + "</strong> esta semana</p>");
    if (staff()) {
      html += secao("Professor", '<div class="lista"><a class="item" href="#chamada"><div><span class="t">Chamada de hoje</span><span class="s">Quem marcou presença em cada aula</span></div><span aria-hidden="true">→</span></a>' +
        '<a class="item" href="#alunos"><div><span class="t">Alunos</span><span class="s">Liberar cadastros, graduar e definir metas</span></div><span aria-hidden="true">→</span></a>' +
        '<a class="item" href="#financeiro"><div><span class="t">Mensalidades</span><span class="s">Quem pagou, quem está em atraso, cobrar</span></div><span aria-hidden="true">→</span></a>' +
        '<a class="item" href="#metas"><div><span class="t">Metas padrão e mensalidade</span><span class="s">Aulas por faixa e grau, valor e vencimento</span></div><span aria-hidden="true">→</span></a></div>');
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
    var html = topo(BIB.videos.length + " vídeos · " + Object.keys(profs).length + " professores", "Posições", "/img/tatame-1.jpg");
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

  function dataDoDia(dk) { var h = new Date(), alvo = DK.indexOf(dk), d = new Date(h.getFullYear(), h.getMonth(), h.getDate()); var dif = (alvo - h.getDay() + 7) % 7; d.setDate(d.getDate() + dif); return dataISO(d); }
  function agendado(a, data) { return (S.agend || []).some(function (x) { return x.data === data && x.turma === a.turma && x.hora === a.hora && x.academia === a.unidade; }); }
  function telaAgenda() {
    var ui = S.ui, un = ui.agUnidade || S.perfil.academia, hoje = DK[new Date().getDay()];
    var dia = ui.agDia || (hoje === "dom" ? "seg" : hoje);
    var NOMES = { seg: "Seg", ter: "Ter", qua: "Qua", qui: "Qui", sex: "Sex", sab: "Sáb" };
    var dks = ["seg", "ter", "qua", "qui", "sex", "sab"].sort(function (x, y) { return dataDoDia(x) < dataDoDia(y) ? -1 : 1; }), dls = dks.map(function (k) { return NOMES[k]; });
    var data = dataDoDia(dia), aulas = aulasDoDia(un, dia), u = unidade(un);
    var pend = u.aulas.filter(function (a) { return a.pendente; }).map(function (a) { return a.turma; });
    var html = topo("Agende e não perca vaga", "Agenda", "/img/triptico-respeito.jpg");
    html += '<section class="secao max">' + abasUnidades(un, "ag-unidade") +
      '<div class="dias">' + dks.map(function (k, i) {
        var tem = (S.agend || []).some(function (x) { return x.data === dataDoDia(k) && x.academia === un; });
        return '<button type="button" data-acao="ag-dia" data-v="' + k + '" aria-pressed="' + (k === dia) + '" style="position:relative">' + dls[i] + '<small style="display:block;font-size:11px;font-weight:600;opacity:.75">' + dataDoDia(k).slice(8) + "</small>" +
          (tem ? '<span aria-label="agendado" style="position:absolute;top:5px;right:6px;width:7px;height:7px;background:var(--vermelho)"></span>' : "") + "</button>";
      }).join("") + "</div>" +
      '<span class="suave" style="font-size:14px">' + esc(u.endereco) + "</span></section>";
    var agora = agoraMin(), ehHoje = data === dataISO();
    html += '<section class="secao max" style="padding-top:8px"><div class="lista">' +
      (aulas.length ? aulas.map(function (a) {
        var passou = ehHoje && minutos(a.hora) < agora, ag = agendado(a, data), k = esc(chaveAula(a));
        var botao = passou ? '<span class="suave" style="font-size:13px">encerrada</span>'
          : '<button type="button" class="mini' + (ag ? " vermelho" : "") + '" data-acao="ag-agendar" data-v="' + k + '">' + (ag ? "Agendado ✓" : "Agendar") + "</button>";
        return '<div class="aula" style="grid-template-columns:92px minmax(0,1fr) auto"><span class="h">' + esc(a.hora) + '</span><div style="display:flex;flex-direction:column;gap:2px"><strong>' + esc(a.turma) + '</strong><span class="suave" style="font-size:14px">até ' + esc(a.fim) + "</span></div>" + botao +
          '<div class="quem" data-quem="' + k + '" style="grid-column:1 / -1"></div></div>';
      }).join("")
        : '<p class="vazio">' + (pend.length && !u.aulas.some(function (a) { return !a.pendente; }) ? "Os horários desta academia entram aqui assim que forem confirmados." : "Sem aulas neste dia.") + "</p>") +
      "</div>" + (pend.length ? '<p class="suave" style="font-size:14px;margin:4px 0 0">A confirmar: ' + esc(pend.join(", ")) + ".</p>" : "") +
      '<p class="suave" style="font-size:13px;margin:6px 0 0">Agendar avisa o professor que você vai. A presença continua sendo o check-in na hora da aula.</p></section>';
    pagina("inicio", html);
    if (aulas.length) carregarQuemVai(un, data);
  }
  function carregarQuemVai(un, data) {
    API.quemVaiDia(un, data).then(function (rows) {
      var por = {};
      rows.forEach(function (r) { var k = r.turma + "|" + r.hora; (por[k] = por[k] || []).push(r); });
      Array.prototype.forEach.call(document.querySelectorAll("[data-quem]"), function (el) {
        var k = el.getAttribute("data-quem"), l = (por[k] || []).slice().sort(function (a, b) { return a.aluno_id === S.sessao.uid ? -1 : b.aluno_id === S.sessao.uid ? 1 : a.nome.localeCompare(b.nome); });
        if (!l.length) { el.innerHTML = ""; return; }
        var eu = l.some(function (x) { return x.aluno_id === S.sessao.uid; }), aberto = eu || S.ui.quemAberto === k;
        var rotulo = l.length === 1 ? "1 vai treinar" : l.length + " vão treinar";
        if (!aberto) {
          el.innerHTML = '<button type="button" class="quem-resumo" data-acao="quem-abrir" data-v="' + esc(k) + '"><span class="quem-bolas">' + l.slice(0, 4).map(function (x) { return '<span style="background:' + corFaixa(x.faixa) + '"' + (x.faixa === "branca" ? ' class="b"' : "") + ">" + esc((x.nome || "?").charAt(0)) + "</span>"; }).join("") + "</span>" + rotulo + " · ver quem</button>";
        } else {
          el.innerHTML = '<div class="quem-lista"><span class="kicker alerta">' + rotulo + "</span>" + l.map(function (x) {
            return '<span class="quem-pessoa">' + chip(x.faixa) + "<span>" + (x.aluno_id === S.sessao.uid ? "<strong>Você</strong>" : esc(x.nome)) + '</span><span class="suave">' + esc(nomeFaixa(x.faixa).toLowerCase()) + (x.grau ? " " + x.grau + "º" : "") + "</span></span>";
          }).join("") + "</div>";
        }
      });
    }).catch(function () {});
  }

  function tokenDe(un) { return S.ui.ciToken && S.ui.ciToken.un === un ? S.ui.ciToken.tok : null; }
  function telaCheckin(arg) {
    var ui = S.ui, un = ui.ciUnidade || (arg && unidade(arg).id) || S.perfil.academia;
    var hojeISO = dataISO(), lista = aulasDoDia(un, DK[new Date().getDay()]), tok = tokenDe(un);
    var feitas = {};
    S.presencas.forEach(function (p) { if (p.data === hojeISO && p.academia === un) feitas[chaveAula({ turma: p.turma, hora: p.hora })] = p.status || "confirmada"; });
    var abertas = lista.filter(function (a) { return (!SERVIDOR || janelaAberta(a)) && feitas[chaveAula(a)] !== "confirmada"; });
    if (!ui.ciSel || !lista.some(function (a) { return chaveAula(a) === ui.ciSel; })) ui.ciSel = abertas.length ? chaveAula(abertas[0]) : null;
    var html = topo(nomeCurto(un) + " · hoje", "Check-in", "/img/tatame-3.jpg");
    if (ui.ciFeito) {
      var r = resumo(S.presencas, S.perfil), ok = ui.ciFeito.status === "confirmada";
      html += '<section class="secao max"><div class="cartao-vermelho" style="' + (ok ? "" : "background:var(--fundo2)") + '">' + ico(ok ? "check" : "relogio", 40, "#FFFFFF") +
        '<h2 class="h">' + (ok ? "Presença confirmada. Oss!" : "Pedido enviado ao professor") + "</h2><span>" + esc(ui.ciFeito.texto) + "</span></div>" +
        (ok ? '<p style="margin:0">Você já soma <strong>' + r.desdeGrau + " aulas</strong> desde o último grau" + (r.sequencia > 1 ? " e <strong>" + r.sequencia + " semanas</strong> seguidas treinando" : "") + ". Bom treino!</p>"
          : '<p style="margin:0">Sem o QR do tatame, a presença só conta depois que o professor aprovar na chamada. Se ainda estiver na academia, escaneie o QR que ela é confirmada na hora.</p><button type="button" class="btn" data-acao="ci-escanear">' + ico("qr", 20, "#FFFFFF") + "Escanear QR do tatame</button>") +
        '<a class="btn contorno" href="#inicio">Voltar ao início</a></section>';
      pagina(staff() ? "inicio" : "checkin", html);
      return;
    }
    html += '<section class="secao max">' + abasUnidades(un, "ci-unidade");
    if (tok) html += '<div class="item" style="background:var(--fundo2);padding:12px 14px;border:0"><div><span class="t">' + ico("check", 16) + " QR do tatame lido</span><span class=\"s\">Sua presença é confirmada na hora.</span></div></div>";
    html += "<strong>Em qual aula você está?</strong>";
    if (!lista.length) {
      html += '<p class="vazio">Hoje não tem aula nesta academia.</p>';
    } else {
      html += lista.map(function (a) {
        var k = chaveAula(a), feita = feitas[k], aberta = !SERVIDOR || janelaAberta(a);
        var sub = feita === "confirmada" ? "presença confirmada ✓" : feita === "pendente" ? "aguardando o professor" : aberta ? "até " + a.fim : (agoraMin() < minutos(a.hora) ? "abre " + ANTES + " min antes" : "encerrada");
        return '<button type="button" class="escolha" data-acao="ci-sel" data-v="' + esc(k) + '" aria-pressed="' + (ui.ciSel === k) + '"' + (feita === "confirmada" || !aberta ? " disabled" : "") + '><span class="h">' + esc(a.hora) +
          '</span><span style="display:flex;flex-direction:column;gap:2px"><strong>' + esc(a.turma) + '</strong><span class="suave" style="font-size:13px">' + esc(sub) + '</span></span><span class="marca" aria-hidden="true"></span></button>';
      }).join("");
      if (tok) {
        html += '<button type="button" class="btn" data-acao="ci-confirmar"' + (ui.ciSel ? "" : " disabled") + ">Confirmar presença</button>";
      } else {
        html += '<button type="button" class="btn" data-acao="ci-escanear"' + (ui.ciSel ? "" : " disabled") + ">" + ico("qr", 20, "#FFFFFF") + "Escanear QR do tatame</button>" +
          '<button type="button" class="btn contorno" data-acao="ci-confirmar"' + (ui.ciSel ? "" : " disabled") + ">Estou sem o QR: pedir ao professor</button>" +
          '<p class="suave" style="font-size:13px;margin:0">Com o QR, a presença conta na hora. Sem ele, o professor precisa aprovar na chamada.</p>';
      }
      if (!SERVIDOR) html += '<p class="suave" style="font-size:13px;margin:0">No modo demonstração qualquer aula de hoje fica liberada. No app ligado, o check-in abre ' + ANTES + " min antes da aula e fecha " + DEPOIS + " min depois.</p>";
    }
    html += '<div class="erro" id="ci-erro" role="alert" hidden></div></section>';
    pagina(staff() ? "inicio" : "checkin", html);
  }

  /* ---------- leitor de QR (câmera dentro do app) ---------- */
  var LEITOR = null;
  function fecharLeitor() {
    if (!LEITOR) return;
    LEITOR.parar = true;
    try { LEITOR.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    if (LEITOR.el) LEITOR.el.remove();
    LEITOR = null;
  }
  function abrirLeitor(aoLer) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.jsQR) { toast("Este celular não deixou abrir a câmera aqui. Use o botão de pedir ao professor."); return; }
    var el = document.createElement("div");
    el.className = "leitor";
    el.innerHTML = '<video playsinline muted></video><div class="leitor-mira" aria-hidden="true"></div><p class="leitor-txt">Aponte para o QR code da entrada do tatame</p><button type="button" class="btn contorno leitor-sair">Cancelar</button>';
    document.body.appendChild(el);
    LEITOR = { el: el, parar: false };
    el.querySelector(".leitor-sair").addEventListener("click", fecharLeitor);
    var video = el.querySelector("video"), cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then(function (stream) {
      if (!LEITOR) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      LEITOR.stream = stream; video.srcObject = stream; video.play().catch(function () {});
      var passo = function () {
        if (!LEITOR || LEITOR.parar) return;
        if (video.readyState >= 2 && video.videoWidth) {
          var w = 480, h = Math.round(video.videoHeight * w / video.videoWidth);
          cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h);
          var r = window.jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
          if (r && r.data) {
            var m = /#checkin\/([a-z]+)\/([A-Za-z0-9]+)/.exec(r.data);
            if (m) { if (navigator.vibrate) navigator.vibrate(80); fecharLeitor(); aoLer(m[1], m[2]); return; }
            el.querySelector(".leitor-txt").textContent = "Esse QR não é o do check-in da TripleG";
          }
        }
        requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    }).catch(function () { fecharLeitor(); toast("Sem acesso à câmera. Libere a câmera para o app nas configurações ou peça ao professor."); });
  }
  function confirmarCheckin(botao) {
    var un = S.ui.ciUnidade || S.perfil.academia;
    var aula = aulasDoDia(un, DK[new Date().getDay()]).filter(function (x) { return chaveAula(x) === S.ui.ciSel; })[0];
    if (!aula) return;
    if (botao) { botao.disabled = true; botao.textContent = "Enviando…"; }
    API.marcar(S.sessao.uid, aula, dataISO(), tokenDe(un)).then(function (st) {
      S.ui.ciFeito = { status: st === "confirmada" ? "confirmada" : "pendente", texto: aula.turma + " das " + aula.hora + " · " + nomeCurto(un) + " · " + hojeTexto().toLowerCase() };
      return API.presencas(S.sessao.uid);
    }).then(function (p) {
      S.presencas = p || []; telaCheckin();
      if (navigator.vibrate) navigator.vibrate(60);
    }).catch(function (e) {
      if (botao) { botao.disabled = false; botao.textContent = "Tentar de novo"; }
      var er = document.getElementById("ci-erro"); if (er) { er.textContent = traduz(e); er.hidden = false; } else toast(traduz(e));
    });
  }

  function telaEvolucao() {
    var p = S.perfil, r = resumo(S.presencas, p);
    var idx = ADULTO.indexOf(p.faixa);
    var html = topo(p.nome + (p.created_at ? " · desde " + dataCurta(p.created_at).slice(3) : ""), "Evolução", "/img/triptico-disciplina.jpg");
    html += '<section class="secao max">' + faixaVisual(p) + '<h2 class="h" style="font-size:34px">' + esc(faixaTexto(p)) + "</h2>";
    if (idx >= 0) {
      html += '<div class="caminho">' + ADULTO.map(function (f, i) {
        return '<div class="' + (i > idx ? "depois " : "") + (i === idx ? "atual" : "") + '"><span style="display:block;height:14px;box-sizing:border-box;background:' + corFaixa(f) + (f === "branca" ? ';border:1px solid #000' : "") + '"></span><span>' + nomeFaixa(f) + "</span></div>";
      }).join("") + "</div>";
    }
    html += "</section>";
    var meta = metaDe(p);
    if (meta) {
      var falta = Math.max(0, meta - r.desdeGrau), pct = Math.min(100, Math.round(r.desdeGrau * 100 / meta));
      html += '<section class="secao max"><div class="bloco-aula" style="grid-template-columns:minmax(0,1fr) 124px"><div class="bloco-aula-info"><span class="kicker">Rumo ao ' + proximoGrau(p) + '</span><span class="h">' + (falta ? falta : "OK") + '</span><span class="t">' +
        (falta ? (falta === 1 ? "aula para a meta" : "aulas para a meta") : "Meta batida. Agora é com o professor.") + '</span></div><div class="bloco-aula-ci" style="font-size:34px;font-stretch:62%;font-weight:900">' + pct + '%</div></div>' +
        '<span class="suave" style="font-size:13px">' + r.desdeGrau + " de " + meta + " aulas desde o último grau. A meta é definida pelos professores.</span></section>";
    }
    html += '<section class="secao max"><div class="numeros">' +
      [[r.total, "aulas no total"], [r.desdeGrau, "desde o último grau"], [r.sequencia, r.sequencia === 1 ? "semana seguida" : "semanas seguidas"], [r.noMes, "treinos este mês"]]
        .map(function (n) { return '<div><span class="h">' + n[0] + "</span><span>" + n[1] + "</span></div>"; }).join("") + "</div></section>";
    var hoje = new Date(), ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1), fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    var cal = "";
    for (var i = 0; i < (ini.getDay() + 6) % 7; i++) cal += '<span class="fora"></span>';
    for (var d = 1; d <= fimMes; d++) { var iso = dataISO(new Date(hoje.getFullYear(), hoje.getMonth(), d)); cal += '<span class="' + (r.dias[iso] ? "on" : "") + '" title="' + d + '"></span>'; }
    html += secao(MESES[hoje.getMonth()].replace(/^./, function (c) { return c.toUpperCase(); }),
      '<div class="mes">' + cal + '</div><span class="suave" style="font-size:13px">Cada quadrado preto é um dia de treino. ' + r.noMes + " neste mês.</span>");
    html += '<section class="secao max"><a class="btn contorno" href="#ranking">' + ico("trofeu", 20) + "Ver o ranking</a></section>";
    var ult = S.presencas.slice(0, 8);
    html += secao("Últimos treinos", '<div class="lista">' + (ult.length ? ult.map(function (x) {
      return '<div class="item"><div><span class="t">' + esc(x.turma) + " · " + esc(x.hora) + '</span><span class="s">' + esc(nomeCurto(x.academia)) + (x.status === "pendente" ? " · aguardando o professor" : x.marcado_por ? " · marcado pelo professor" : "") + "</span></div><strong>" + dataCurta(x.data).slice(0, 5) + "</strong></div>";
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
    if (!staff()) {
      var mens = S.mens || [], abertas = mens.filter(function (m) { return !m.pago_em; }).sort(function (a, b) { return a.vencimento < b.vencimento ? -1 : 1; }), pagas = mens.filter(function (m) { return m.pago_em; });
      var corpo = abertas.length ? abertas.map(function (m) {
        var st = statusMens(m), pix = pixPayload(m.valor, "TG" + m.competencia.replace("-", "") + String(p.id).slice(0, 6));
        var aberto = S.ui.pixDe === m.id;
        return '<div class="caixa" style="border-color:' + (st === "atrasada" ? "var(--vermelho)" : "var(--fio)") + '"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><strong>Mensalidade de ' + esc(nomeComp(m.competencia)) + '</strong><span class="kicker ' + (st === "atrasada" ? "alerta" : "suave") + '">' + (st === "atrasada" ? "atrasada" : "em aberto") + "</span></div>" +
          '<span class="h" style="font-size:52px">' + brl(m.valor) + '</span><span class="suave" style="font-size:14px">Vencimento ' + dataCurta(m.vencimento) + "</span>" +
          (pix ? (aberto ? '<code style="display:block;background:var(--fundo2);padding:12px;font-size:12px;overflow-wrap:anywhere">' + esc(pix) + '</code><button type="button" class="btn preto" data-acao="pix-copiar" data-v="' + esc(pix) + '">Copiar código Pix</button><span class="suave" style="font-size:13px">Cole no app do seu banco, em Pix copia e cola. A baixa é feita pela academia.</span>'
              : '<button type="button" class="btn" data-acao="pix-abrir" data-v="' + m.id + '">Pagar com Pix</button>')
            : '<span class="suave" style="font-size:13px">Pague na recepção ou combine com a academia pelo WhatsApp.</span>') + "</div>";
      }).join("") : '<p class="vazio" style="padding-top:0">Nenhuma mensalidade em aberto. Oss!</p>';
      corpo += pagas.length ? '<div class="lista" style="margin-top:6px">' + pagas.slice(0, 6).map(function (m) {
        return '<div class="item"><div><span class="t">' + esc(nomeComp(m.competencia).replace(/^./, function (c) { return c.toUpperCase(); })) + '</span><span class="s">paga em ' + dataCurta(m.pago_em) + "</span></div><strong>" + brl(m.valor) + "</strong></div>";
      }).join("") + "</div>" : "";
      html += secao("Mensalidade", corpo);
    }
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
    Promise.all([API.chamada(aula, data), S.ui.alunosCache ? Promise.resolve(S.ui.alunosCache) : API.alunos(), API.agendados(aula, data).catch(function () { return []; })]).then(function (r) {
      var todasP = r[0], todos = r[1], ags = r[2]; S.ui.alunosCache = todos;
      var pend = todasP.filter(function (p) { return p.status === "pendente"; }), pres = todasP.filter(function (p) { return p.status !== "pendente"; });
      if (!document.getElementById("ch-lista")) return;
      var ids = {}; todasP.forEach(function (p) { ids[p.aluno_id] = true; });
      var fora = todos.filter(function (a) { return a.status === "ativo" && a.academia === aula.unidade && !ids[a.id]; });
      var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="h" style="font-size:44px">' + pres.length +
        '<span style="font-size:22px;color:var(--suave)"> presentes</span></span><button type="button" class="mini" data-acao="ch-atualizar">Atualizar</button></div>' +
        '<span class="suave" style="font-size:14px">' + esc(aula.turma + " · " + aula.hora + " às " + aula.fim) + ". A lista atualiza sozinha a cada 20 segundos.</span>";
      if (pend.length) {
        h += '<div class="caixa" style="border-color:var(--vermelho)"><strong>' + pend.length + (pend.length === 1 ? " pedido sem QR" : " pedidos sem QR") + '</strong><span class="suave" style="font-size:13px;margin-top:-6px">Confira se a pessoa está no tatame antes de aprovar.</span>' +
          pend.map(function (p) {
            return '<div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center"><div style="display:flex;align-items:center;gap:10px">' + chip(p.faixa) + '<div style="display:flex;flex-direction:column"><span class="t">' + esc(p.nome) + '</span><span class="s">pediu às ' + horaDe(p.created_at) + "</span></div></div>" +
              '<button type="button" class="mini vermelho" data-acao="ch-aprovar" data-v="' + p.id + '">Aprovar</button><button type="button" class="mini" data-acao="ch-recusar" data-v="' + p.id + '">Recusar</button></div>';
          }).join("") + "</div>";
      }
      h += '<div class="lista">' + (pres.length ? pres.map(function (p) {
        return '<div class="item"><div style="flex-direction:row;align-items:center;gap:12px">' + chip(p.faixa) + '<div style="display:flex;flex-direction:column;gap:2px"><span class="t">' + esc(p.nome) +
          '</span><span class="s">' + (p.marcado_por ? "marcado pelo professor" : "QR do tatame às " + horaDe(p.created_at)) + "</span></div></div>" +
          '<button type="button" class="mini" data-acao="ch-remover" data-v="' + p.id + '">' + (S.ui.confirmarRemover === p.id ? "Confirmar" : "Tirar") + "</button></div>";
      }).join("") : '<p class="vazio">Ninguém marcou presença ainda.</p>') + "</div>";
      var faltam = ags.filter(function (g) { return !ids[g.aluno_id]; });
      if (ags.length) h += '<p style="margin:8px 0 0"><strong>' + ags.length + (ags.length === 1 ? " agendou" : " agendaram") + "</strong>" + (faltam.length ? " · ainda não chegaram: " + faltam.map(function (g) { return esc(primeiroNome(g.nome)); }).join(", ") : " · todos já chegaram") + "</p>";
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
    var html = topo(u.nome, "QR do tatame");
    html += '<section class="secao max" id="qr-corpo"><p class="vazio">Gerando…</p></section>';
    pagina("chamada", html);
    API.qrToken(u.id).then(function (tok) {
      var alvo = document.getElementById("qr-corpo"); if (!alvo) return;
      var url = location.origin + location.pathname + "#checkin/" + u.id + "/" + tok, svg = "";
      try { var q = window.qrcode(0, "M"); q.addData(url); q.make(); svg = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); } catch (e) { svg = "<p>" + esc(url) + "</p>"; }
      alvo.innerHTML = '<div class="qr">' + svg + '</div><h2 class="h" style="font-size:34px;text-align:center">Check-in TripleG · ' + esc(nomeCurto(u.id)) + "</h2>" +
        '<p class="suave" style="margin:0;text-align:center">No app: Check-in → Escanear QR do tatame. Quem escaneia tem a presença confirmada na hora.</p>' +
        '<button type="button" class="btn nao-imprime" data-acao="imprimir">Imprimir</button>' +
        '<button type="button" class="btn contorno nao-imprime" data-acao="qr-trocar" data-v="' + u.id + '">' + (S.ui.trocarQr === u.id ? "Confirmar: o QR impresso para de valer" : "Trocar o código") + "</button>" +
        '<p class="suave nao-imprime" style="font-size:13px;margin:0">Troque se alguém tirar foto do QR e marcar presença de casa. Depois de trocar, imprima de novo.</p>' +
        '<a class="btn contorno nao-imprime" href="#chamada">Voltar para a chamada</a>';
    }).catch(function (e) { var alvo = document.getElementById("qr-corpo"); if (alvo) alvo.innerHTML = '<p class="erro">' + esc(traduz(e)) + "</p>"; });
  }

  function telaAlunos() {
    var ui = S.ui, aba = ui.alAba || "pendente", filtro = ui.alUnidade || "todas";
    var html = topo("As 3 academias", "Alunos");
    html += '<section class="max" style="padding:12px 20px 0"><a class="link" href="#metas">Metas padrão por faixa e grau →</a></section>';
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
          var linha = '<div class="item" style="flex-direction:column;align-items:stretch;gap:10px"><div style="display:flex;flex-direction:row;justify-content:space-between;align-items:center;gap:10px"><div style="display:flex;flex-direction:row;align-items:center;gap:12px;flex:1;min-width:0">' + chip(a.faixa) +
            '<div style="display:flex;flex-direction:column;gap:2px"><span class="t">' + esc(a.nome) + (a.papel !== "aluno" ? " · prof." : "") + '</span><span class="s">' + esc(faixaTexto(a).replace("Faixa ", "faixa ") + " · " + nomeCurto(a.academia)) + (a.grau_desde ? " · desde " + dataCurta(a.grau_desde) : "") + (metaDe(a) ? " · meta " + metaDe(a) + (a.meta_aulas != null && a.meta_aulas !== "" ? " (própria)" : "") : "") + "</span></div></div>" +
            '<button type="button" class="mini" data-acao="al-abrir" style="flex:none" data-v="' + esc(a.id) + '">' + (aberto ? "Fechar" : "Graduar") + "</button></div>";
          if (aberto) {
            linha += '<div class="linha-form" style="grid-template-columns:minmax(0,1fr) 110px"><div class="campo"><label for="g-f">Faixa</label><select id="g-f">' + FAIXAS.map(function (f) { return '<option value="' + f[0] + '"' + (f[0] === a.faixa ? " selected" : "") + ">" + f[1] + "</option>"; }).join("") + '</select></div>' +
              '<div class="campo"><label for="g-g">Grau</label><select id="g-g">' + [0, 1, 2, 3, 4, 5, 6].map(function (g) { return '<option value="' + g + '"' + (g === (a.grau || 0) ? " selected" : "") + ">" + (g ? g + "º" : "sem grau") + "</option>"; }).join("") + "</select></div></div>" +
              '<div class="campo"><label for="g-m">Meta de aulas até o ' + proximoGrau(a) + '</label><input id="g-m" inputmode="numeric" placeholder="' + (metaPadrao(a.faixa, a.grau) ? "padrão da faixa: " + metaPadrao(a.faixa, a.grau) : "sem meta padrão") + '" value="' + (a.meta_aulas == null ? "" : esc(a.meta_aulas)) + '"><span class="dica">Em branco, vale a meta padrão da faixa. Ao graduar, a meta própria volta ao padrão, a não ser que você preencha um valor aqui.</span></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="btn" data-acao="al-salvar" data-v="' + esc(a.id) + '">Graduar</button><button type="button" class="btn contorno" data-acao="al-meta" data-v="' + esc(a.id) + '">Só salvar meta</button></div>';
          }
          return linha + "</div>";
        }).join("") + (ativos.length ? "" : '<p class="vazio">Nenhum aluno ativo nesta academia.</p>') + "</div>";
      }
      alvo.innerHTML = h;
    }).catch(function (e) { var alvo = document.getElementById("al-corpo"); if (alvo) alvo.innerHTML = '<p class="erro">' + esc(traduz(e)) + "</p>"; });
  }

  /* ---------- ranking ---------- */
  function telaRanking() {
    var ui = S.ui, per = ui.rkPer || "mes", un = ui.rkUn || "todas";
    var html = topo(per === "mes" ? "Check-ins de " + MESES[new Date().getMonth()] : "Check-ins de " + new Date().getFullYear(), "Ranking", "/img/familia-paulista-2026.jpg");
    html += '<section class="max" style="margin-top:4px"><div class="abas" role="tablist"><button type="button" role="tab" data-acao="rk-per" data-v="mes" aria-selected="' + (per === "mes") + '">Do mês</button><button type="button" role="tab" data-acao="rk-per" data-v="ano" aria-selected="' + (per === "ano") + '">Do ano</button></div>' +
      '<div class="chips" style="padding:12px 20px 0">' + [["todas", "Todas"]].concat(D.unidades.map(function (u) { return [u.id, nomeCurto(u.id)]; })).map(function (x) {
        return '<button type="button" data-acao="rk-un" data-v="' + x[0] + '" aria-pressed="' + (x[0] === un) + '">' + esc(x[1]) + "</button>";
      }).join("") + '</div></section><section class="secao max" id="rk-lista"><p class="vazio">Carregando…</p></section>';
    pagina(staff() ? "inicio" : "evolucao", html);
    var h = new Date(), desde = per === "mes" ? dataISO(new Date(h.getFullYear(), h.getMonth(), 1)) : h.getFullYear() + "-01-01";
    API.ranking(desde, un === "todas" ? null : un).then(function (rows) {
      var alvo = document.getElementById("rk-lista"); if (!alvo) return;
      if (!rows.length) { alvo.innerHTML = '<p class="vazio">Ninguém fez check-in neste período ainda.</p>'; return; }
      var eu = S.sessao.uid, minha = -1; rows.forEach(function (r, i) { if (r.aluno_id === eu) minha = i; });
      var podio = rows.slice(0, 3), ordem = [1, 0, 2], alt = [150, 186, 128];
      var html2 = '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-items:end">' + ordem.map(function (i) {
        var r = podio[i]; if (!r) return "<div></div>";
        return '<div style="display:flex;flex-direction:column;gap:6px;align-items:stretch;text-align:center"><strong style="font-size:14px;line-height:1.15">' + esc(primeiroNome(r.nome)) + '</strong><span class="suave" style="font-size:12px">' + r.total + " check-ins</span>" +
          '<div style="height:' + alt[i] + 'px;background:' + (i === 0 ? "var(--vermelho)" : "var(--fundo2)") + ';display:flex;flex-direction:column;justify-content:flex-start;padding-top:10px;gap:8px;align-items:center"><span class="h" style="font-size:52px">' + (i + 1) + '</span>' + chip(r.faixa) + "</div></div>";
      }).join("") + "</div>";
      if (minha >= 0) html2 += '<div class="item" style="background:var(--fundo2);padding:12px 14px;border:0;margin-top:12px"><div><span class="t">Você está em ' + (minha + 1) + 'º</span><span class="s">' + rows[minha].total + " check-ins no período</span></div>" + (minha > 0 ? '<span class="suave" style="font-size:13px">' + (rows[minha - 1].total - rows[minha].total + 1) + " para subir</span>" : "<strong>No topo. Oss!</strong>") + "</div>";
      html2 += '<div class="lista" style="margin-top:12px">' + rows.slice(3, 50).map(function (r, i) {
        return '<div class="item"' + (r.aluno_id === eu ? ' style="background:var(--fundo2)"' : "") + '><div style="flex-direction:row;align-items:center;gap:12px"><span class="h" style="font-size:26px;width:34px;color:var(--vermelho)">' + (i + 4) + "</span>" + chip(r.faixa) +
          '<div style="display:flex;flex-direction:column"><span class="t">' + esc(r.nome) + '</span><span class="s">' + esc(nomeCurto(r.academia || "")) + "</span></div></div><strong>" + r.total + "</strong></div>";
      }).join("") + "</div>";
      alvo.innerHTML = html2;
    }).catch(function (e) { var alvo = document.getElementById("rk-lista"); if (alvo) alvo.innerHTML = '<p class="erro">' + esc(traduz(e)) + "</p>"; });
  }

  /* ---------- cronômetro de rola ---------- */
  var TM = { luta: 360, descanso: 60, rounds: 5, fase: "pronto", round: 1, fim: 0, resta: 360, rodando: false, timer: null, lock: null };
  function fmt(seg) { seg = Math.max(0, Math.ceil(seg)); return pad(Math.floor(seg / 60)) + ":" + pad(seg % 60); }
  var audioCtx;
  function bip(longo) {
    try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = longo ? 660 : 880; o.connect(g); g.connect(audioCtx.destination); g.gain.value = .25; o.start(); o.stop(audioCtx.currentTime + (longo ? .9 : .18)); } catch (e) {}
    if (navigator.vibrate) navigator.vibrate(longo ? [300, 120, 300] : 120);
  }
  function tmPintar() {
    var el = document.getElementById("tm-tempo"); if (!el) { clearInterval(TM.timer); return; }
    el.textContent = fmt(TM.resta);
    document.getElementById("tm-fase").textContent = TM.fase === "luta" ? "Rola · round " + TM.round + " de " + TM.rounds : TM.fase === "descanso" ? "Descanso · próximo: round " + (TM.round + 1) : TM.fase === "fim" ? "Fim do treino. Oss!" : "Pronto";
    document.getElementById("tm-caixa").style.background = TM.fase === "luta" ? "var(--vermelho)" : TM.fase === "descanso" ? "var(--fundo2)" : "#000";
    document.getElementById("tm-play").textContent = TM.rodando ? "Pausar" : (TM.fase === "pronto" || TM.fase === "fim" ? "Começar" : "Continuar");
  }
  function tmTick() {
    if (!TM.rodando) return;
    TM.resta = (TM.fim - Date.now()) / 1000;
    if (TM.resta <= 3.05 && TM.resta > 0 && Math.ceil(TM.resta) !== TM.ultimoBip) { TM.ultimoBip = Math.ceil(TM.resta); bip(false); }
    if (TM.resta <= 0) {
      if (TM.fase === "luta" && TM.round < TM.rounds && TM.descanso > 0) { TM.fase = "descanso"; TM.fim = Date.now() + TM.descanso * 1000; bip(true); }
      else if (TM.fase === "luta" && TM.round < TM.rounds) { TM.round++; TM.fim = Date.now() + TM.luta * 1000; bip(true); }
      else if (TM.fase === "descanso") { TM.round++; TM.fase = "luta"; TM.fim = Date.now() + TM.luta * 1000; bip(true); }
      else { TM.fase = "fim"; TM.rodando = false; TM.resta = 0; bip(true); clearInterval(TM.timer); try { TM.lock && TM.lock.release(); } catch (e) {} }
      TM.resta = (TM.fim - Date.now()) / 1000;
    }
    tmPintar();
  }
  function telaCronometro() {
    var html = topo("Tempo de rola", "Cronômetro");
    var op = function (acao, lista, atual, rot) { return '<div class="campo"><label>' + rot + '</label><div class="chips">' + lista.map(function (v) { return '<button type="button" data-acao="' + acao + '" data-v="' + v[0] + '" aria-pressed="' + (v[0] === atual) + '">' + v[1] + "</button>"; }).join("") + "</div></div>"; };
    html += '<section class="secao max"><div id="tm-caixa" style="padding:22px 16px;display:flex;flex-direction:column;align-items:center;gap:6px;background:#000;border:2px solid var(--fio)"><span id="tm-fase" class="kicker">Pronto</span><span id="tm-tempo" class="h" style="font-size:clamp(96px,32vw,150px);font-variant-numeric:tabular-nums">' + fmt(TM.resta) + "</span></div>" +
      '<div style="display:grid;grid-template-columns:2fr 1fr;gap:8px"><button type="button" class="btn" id="tm-play" data-acao="tm-play">Começar</button><button type="button" class="btn contorno" data-acao="tm-zerar">Zerar</button></div></section>';
    html += '<section class="secao max">' + op("tm-luta", [[180, "3 min"], [300, "5 min"], [360, "6 min"], [420, "7 min"], [480, "8 min"], [600, "10 min"]], TM.luta, "Tempo de cada round") +
      op("tm-desc", [[0, "Sem"], [30, "30 s"], [60, "1 min"], [90, "1:30"], [120, "2 min"]], TM.descanso, "Descanso") +
      op("tm-rounds", [[1, "1"], [3, "3"], [5, "5"], [6, "6"], [8, "8"], [10, "10"]], TM.rounds, "Rounds") +
      '<p class="suave" style="font-size:13px;margin:0">Apita nos 3 últimos segundos e na troca de round. A tela fica acesa enquanto o cronômetro roda.</p></section>';
    pagina("inicio", html);
    tmPintar();
    clearInterval(TM.timer); if (TM.rodando) TM.timer = setInterval(tmTick, 200);
  }

  /* ---------- avisos ---------- */
  function telaAvisos() {
    try { localStorage.setItem("tg_avisos_visto", new Date().toISOString()); } catch (e) {}
    var html = topo("Da TripleG para você", "Avisos");
    if (staff()) {
      html += secao("Novo aviso", '<form class="form" data-form="aviso"><div class="campo"><label for="av-t">Título</label><input id="av-t" name="titulo" maxlength="80" required></div>' +
        '<div class="campo"><label for="av-x">Mensagem</label><textarea id="av-x" name="texto" rows="3" maxlength="500" style="padding:12px 14px;min-height:96px"></textarea></div>' +
        '<div class="campo"><label for="av-a">Para quem</label><select id="av-a" name="academia"><option value="">Todas as academias</option>' + D.unidades.map(function (u) { return '<option value="' + u.id + '">' + esc(u.nome) + "</option>"; }).join("") + "</select></div>" +
        '<button class="btn" type="submit">Publicar aviso</button></form>');
    }
    var lista = avisosParaMim();
    html += secao(staff() ? "Publicados" : "Últimos avisos", '<div class="lista">' + (lista.length ? lista.map(function (a) {
      return '<div class="item" style="align-items:flex-start"><div><span class="kicker alerta">' + dataCurta(a.created_at).slice(0, 5) + " · " + (a.academia ? esc(nomeCurto(a.academia)) : "todas") + '</span><span class="t" style="font-size:17px">' + esc(a.titulo) + '</span><span class="s">' + esc(a.texto || "") + "</span></div>" +
        (staff() ? '<button type="button" class="mini" data-acao="av-apagar" data-v="' + a.id + '">' + (S.ui.apagarAviso === a.id ? "Confirmar" : "Apagar") + "</button>" : "") + "</div>";
    }).join("") : '<p class="vazio">Nenhum aviso por enquanto.</p>') + "</div>");
    pagina("inicio", html);
  }

  /* ---------- metas padrão e mensalidade (professor) ---------- */
  function telaMetas() {
    var cfg = S.config || {}, metas = cfg.metas || {}, men = cfg.mensalidade || {};
    var linhas = ["branca", "azul", "roxa", "marrom", "cinza", "amarela", "laranja", "verde"];
    var html = topo("Valem para todos, salvo meta própria do aluno", "Metas");
    html += '<form class="form" data-form="metas"><section class="secao max"><p class="suave" style="margin:0;font-size:14px">Quantas aulas, desde o último grau, para o aluno ficar pronto para o próximo. Deixe em branco para não mostrar meta. Para um aluno específico, ajuste em Alunos.</p>' +
      '<div style="display:grid;grid-template-columns:92px repeat(5,minmax(0,1fr));gap:6px;align-items:center;font-size:12px;font-weight:800;color:var(--suave)"><span>Faixa</span>' +
      ["0→1º", "1º→2º", "2º→3º", "3º→4º", "4º→faixa"].map(function (x) { return "<span style=\"text-align:center\">" + x + "</span>"; }).join("") + "</div>" +
      linhas.map(function (f) {
        return '<div style="display:grid;grid-template-columns:92px repeat(5,minmax(0,1fr));gap:6px;align-items:center"><span style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px">' + chip(f) + nomeFaixa(f) + "</span>" +
          [0, 1, 2, 3, 4].map(function (g) { var v = metas[f + "-" + g]; return '<input name="m-' + f + "-" + g + '" inputmode="numeric" pattern="[0-9]*" aria-label="' + nomeFaixa(f) + ", grau " + g + '" value="' + (v == null ? "" : esc(v)) + '" style="min-height:44px;width:100%;text-align:center;background:var(--fundo2);border:2px solid var(--fio);color:var(--texto);font-size:16px;font-weight:800">'; }).join("") + "</div>";
      }).join("") + "</section>" +
      secao("Mensalidade", '<div class="linha-form" style="grid-template-columns:minmax(0,1fr) 120px"><div class="campo"><label for="mv">Valor (R$)</label><input id="mv" name="valor" inputmode="decimal" value="' + esc(men.valor == null ? "" : String(men.valor).replace(".", ",")) + '"></div>' +
        '<div class="campo"><label for="md">Vence dia</label><input id="md" name="dia" inputmode="numeric" value="' + esc(men.dia || "") + '"></div></div>') +
      '<section class="secao max" style="padding-bottom:20px"><button class="btn" type="submit">Salvar metas e mensalidade</button></section></form>';
    pagina("alunos", html);
  }

  /* ---------- mensalidades (professor) ---------- */
  function telaFinanceiro() {
    var ui = S.ui, comp = ui.fiComp || compAtual(), aba = ui.fiAba || "abertas";
    var html = topo("As 3 academias", "Mensalidades");
    html += '<section class="secao max"><div style="display:grid;grid-template-columns:48px minmax(0,1fr) 48px;align-items:center"><button type="button" class="mini" data-acao="fi-mes" data-v="-1" aria-label="Mês anterior">←</button><strong class="h" style="font-size:30px;text-align:center">' + esc(nomeComp(comp)) + '</strong><button type="button" class="mini" data-acao="fi-mes" data-v="1" aria-label="Próximo mês">→</button></div></section>' +
      '<section class="secao max" id="fi-corpo" style="padding-bottom:20px"><p class="vazio">Carregando…</p></section>';
    pagina("inicio", html);
    API.mensalidadesDoMes(comp).then(function (lista) {
      var alvo = document.getElementById("fi-corpo"); if (!alvo) return;
      var pagas = lista.filter(function (m) { return m.pago_em; }), abertas = lista.filter(function (m) { return !m.pago_em; }), atras = abertas.filter(function (m) { return statusMens(m) === "atrasada"; });
      var soma = function (l) { return l.reduce(function (t, m) { return t + Number(m.valor || 0); }, 0); };
      var h = '<div class="numeros"><div><span class="h" style="font-size:40px">' + brl(soma(pagas)).replace("R$ ", "") + '</span><span>recebido (R$) · ' + pagas.length + '</span></div><div><span class="h alerta" style="font-size:40px">' + brl(soma(abertas)).replace("R$ ", "") + "</span><span>em aberto (R$) · " + abertas.length + (atras.length ? ", " + atras.length + " atrasadas" : "") + "</span></div></div>";
      h += '<button type="button" class="btn contorno" data-acao="fi-gerar">Gerar mensalidades de ' + esc(nomeComp(comp)) + "</button>";
      h += '<div class="abas" role="tablist"><button type="button" role="tab" data-acao="fi-aba" data-v="abertas" aria-selected="' + (aba === "abertas") + '">Em aberto (' + abertas.length + ')</button><button type="button" role="tab" data-acao="fi-aba" data-v="pagas" aria-selected="' + (aba === "pagas") + '">Pagas (' + pagas.length + ")</button></div>";
      var mostra = aba === "pagas" ? pagas : abertas.sort(function (a, b) { return a.vencimento < b.vencimento ? -1 : 1; });
      h += '<div class="lista" style="border-top:0">' + (mostra.length ? mostra.map(function (m) {
        var st = statusMens(m), msg = "Oss, " + primeiroNome(m.nome) + "! Aqui é da TripleG. A mensalidade de " + nomeComp(m.competencia) + " (" + brl(m.valor) + ") " + (st === "atrasada" ? "venceu em " : "vence em ") + dataCurta(m.vencimento) + ". Dá para pagar pelo app, na aba Conta. Qualquer dúvida, é só chamar.";
        var zap = zapLink(m.telefone, msg);
        return '<div class="item" style="flex-direction:column;align-items:stretch;gap:10px"><div style="display:flex;flex-direction:row;justify-content:space-between;gap:10px"><div style="display:flex;flex-direction:column;gap:2px"><span class="t">' + esc(m.nome) + '</span><span class="s">' + esc(nomeCurto(m.academia || "")) + " · " +
          (m.pago_em ? "paga em " + dataCurta(m.pago_em) : (st === "atrasada" ? "venceu " : "vence ") + dataCurta(m.vencimento).slice(0, 5)) + '</span></div><strong class="' + (st === "atrasada" ? "alerta" : "") + '">' + brl(m.valor) + "</strong></div>" +
          '<div style="display:grid;grid-template-columns:' + (zap && !m.pago_em ? "1fr 1fr" : "1fr") + ';gap:8px"><button type="button" class="mini' + (m.pago_em ? "" : " vermelho") + '" data-acao="fi-baixa" data-v="' + m.id + '" data-pago="' + (m.pago_em ? "0" : "1") + '">' + (m.pago_em ? "Desfazer baixa" : "Dar baixa") + "</button>" +
          (zap && !m.pago_em ? '<a class="mini" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="' + esc(zap) + '" target="_blank" rel="noopener">Cobrar no WhatsApp</a>' : "") + "</div></div>";
      }).join("") : '<p class="vazio">' + (lista.length ? "Nada por aqui." : "Nenhuma mensalidade gerada para este mês. Toque em Gerar.") + "</p>") + "</div>";
      alvo.innerHTML = h;
    }).catch(function (e) { var alvo = document.getElementById("fi-corpo"); if (alvo) alvo.innerHTML = '<p class="erro">' + esc(traduz(e)) + "</p>"; });
  }

  /* ---------- entrada, cadastro, senha ---------- */
  function entradaHTML(titulo, corpo) {
    return '<div class="entrada">' + (SERVIDOR ? "" : avisoDemo()) + '<div class="entrada-topo"><img class="logo" src="/img/logo-branco.svg" alt="TripleG Team">' +
      '<div class="max"><h1 class="h">' + titulo + '</h1></div></div><div class="entrada-corpo"><div class="max">' + corpo + "</div></div></div>";
  }
  function telaEntrar() {
    var demo = SERVIDOR ? "" : '<p class="suave" style="font-size:14px;margin:0">Para testar: <strong>lucas@tripleg.demo</strong> (aluno) ou <strong>giba@tripleg.demo</strong> (professor), senha <strong>tripleg</strong>. Ou crie uma conta.</p>';
    $app.innerHTML = entradaHTML("Bem-vindo à TripleG",
      '<form class="form" data-form="entrar" novalidate>' + demo +
      '<div class="campo"><label for="e-email">E-mail</label><input id="e-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" required></div>' +
      '<div class="campo"><label for="e-senha">Senha</label><input id="e-senha" name="senha" type="password" autocomplete="current-password" required></div>' +
      '<p class="erro" role="alert" hidden></p><button class="btn" type="submit">Entrar</button></form>' +
      '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:8px"><a class="link" href="#esqueci">Esqueci minha senha</a><a class="link" href="#criar">Primeira vez? Criar conta</a></div>' +
      '<p class="suave" style="font-size:13px;margin:6px 0 0">Você só digita a senha uma vez. Depois o app entra sozinho neste celular.</p>' + blocoInstalar());
  }
  function telaCriar() {
    $app.innerHTML = entradaHTML("Criar sua conta",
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
    $app.innerHTML = entradaHTML("Nova senha",
      '<form class="form" data-form="esqueci" novalidate><p style="margin:0">Digite o e-mail da sua conta. Enviamos um link para você criar uma senha nova.</p>' +
      '<div class="campo"><label for="r-email">E-mail</label><input id="r-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" required></div>' +
      '<p class="erro" role="alert" hidden></p><p class="ok" role="status" hidden></p><button class="btn" type="submit">Enviar link</button></form><a class="link" href="#entrar" style="margin-top:8px">Voltar para entrar</a>');
  }
  function telaNovaSenha() {
    $app.innerHTML = entradaHTML("Crie a senha nova",
      '<form class="form" data-form="nova-senha" novalidate>' +
      '<div class="campo"><label for="s1">Senha nova</label><input id="s1" name="senha" type="password" autocomplete="new-password" minlength="6" required></div>' +
      '<div class="campo"><label for="s2">Repita a senha</label><input id="s2" name="senha2" type="password" autocomplete="new-password" minlength="6" required></div>' +
      '<p class="erro" role="alert" hidden></p><button class="btn" type="submit">Salvar e entrar</button></form>');
  }
  function telaPendente() {
    $app.innerHTML = entradaHTML("Quase lá, " + esc(primeiroNome(S.perfil.nome)),
      (S.perfil.status === "inativo"
        ? '<p style="margin:0 0 14px">Seu acesso está desativado. Fale com a sua academia.</p>'
        : '<p style="margin:0 0 14px">Seu cadastro chegou na TripleG. Assim que um professor liberar, o app abre direto no seu início.</p>') +
      '<div class="form"><button type="button" class="btn" data-acao="recarregar">Já fui liberado, verificar</button><button type="button" class="btn contorno" data-acao="sair">Sair</button></div>' + blocoInstalar());
  }



  /* títulos sempre em uma linha: diminui a letra até caber */
  function ajustaTitulos() {
    var hs = document.querySelectorAll(".topo h1, .entrada-topo h1");
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i]; h.style.fontSize = "";
      var w = h.clientWidth, s = h.scrollWidth;
      if (w && s > w) { var fs = parseFloat(getComputedStyle(h).fontSize); h.style.fontSize = Math.floor(fs * w / s * 0.98) + "px"; }
    }
  }
  new MutationObserver(ajustaTitulos).observe($app, { childList: true });
  window.addEventListener("resize", ajustaTitulos);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustaTitulos);

  /* ================= tutorial ================= */
  var TUT_ALUNO = [
    ["home", "Bem-vindo ao app", "Em 1 minuto você vê tudo o que dá para fazer aqui. Pode voltar a este guia quando quiser: é só tocar no <b>?</b> no alto de qualquer tela."],
    ["home", "Início", "Mostra a <b>sua próxima aula</b> com o botão de check-in, quantas aulas faltam para o <b>próximo grau</b> e quantas semanas seguidas você treinou."],
    ["cal", "Agenda", "Veja os horários da semana e toque em <b>Vou</b> para reservar sua vaga. Você também vê <b>quem mais vai</b> ao treino."],
    ["qr", "Check-in no tatame", "Chegou na aula? Toque em <b>Check-in</b> e depois em <b>Ler QR do tatame</b>. Aponte a câmera para o QR da academia e a presença é <b>confirmada na hora</b>."],
    ["check", "Sem QR, o professor aprova", "Se marcar presença sem ler o QR, ela fica <b>aguardando o professor</b>. Só conta para o seu grau depois que ele aprovar."],
    ["up", "Evolução", "Suas aulas desde o último grau, a <b>meta que o professor definiu</b> para você e todo o seu histórico de treinos."],
    ["play", "Posições", "Vídeos de técnicas separados por faixa. Assista, treine e marque como <b>estudado</b>."],
    ["trofeu", "Ranking, cronômetro e avisos", "No Início você tem atalhos para o <b>ranking</b> de presença, o <b>cronômetro</b> de rounds e os <b>avisos</b> da academia."],
    ["money", "Conta e mensalidade", "Em <b>Conta</b> você vê suas mensalidades e paga com o <b>Pix copia e cola</b>, sem precisar pedir a chave."],
    ["check", "Pronto. Oss!", "Agora é treinar. Qualquer dúvida, toque no <b>?</b> no alto da tela."]
  ];
  var TUT_PROF = [
    ["users", "Visão do professor", "Seu menu é diferente do aluno: <b>Início, Chamada, Alunos, Posições e Conta</b>. Aqui está o passo a passo de cada parte."],
    ["users", "Liberar alunos", "Toda conta nova chega como <b>Aguardando</b>. Em <b>Alunos</b>, aba Aguardando, toque em <b>Liberar</b>. Só aluno liberado usa o app."],
    ["qr", "QR do tatame", "Em <b>Chamada</b>, toque em <b>QR code do tatame</b>. Deixe na tela ou imprima e cole na parede. Quem lê esse QR tem a presença <b>confirmada na hora</b>. Se o QR vazar, toque em <b>Trocar o código</b>."],
    ["check", "Chamada", "Mostra quem marcou presença em cada aula. Quem marcou sem QR aparece como <b>pendente</b>: você aprova ou recusa. Também mostra <b>quem agendou</b>."],
    ["up", "Graduar e metas", "Em <b>Alunos</b>, abra um aluno para mudar <b>faixa e grau</b> e, se quiser, uma <b>meta própria</b>. As metas padrão por faixa e grau ficam em <b>Metas padrão e mensalidade</b>, no Início."],
    ["money", "Mensalidades", "Defina valor e vencimento, toque em <b>Gerar o mês</b> e dê <b>baixa</b> quando o aluno pagar. Quem está em atraso aparece em vermelho."],
    ["sino", "Avisos", "Publique avisos para uma unidade ou para todas. O aluno vê um número no atalho <b>Avisos</b> do Início."],
    ["check", "Pronto. Oss!", "Este guia fica sempre no <b>?</b>, no alto de qualquer tela."]
  ];
  function tutChave() { return "tg_tut_" + (staff() ? "prof_" : "aluno_") + (S.sessao ? S.sessao.uid : ""); }
  function tutPassos() { return staff() ? TUT_PROF : TUT_ALUNO; }
  function fecharTutorial() {
    var el = document.querySelector(".tut"); if (el) el.remove();
    try { localStorage.setItem(tutChave(), "1"); } catch (e) {}
    document.body.style.overflow = "";
  }
  function abrirTutorial(i) {
    var passos = tutPassos(); i = Math.max(0, Math.min(passos.length - 1, i || 0));
    var p = passos[i], ultimo = i === passos.length - 1;
    var el = document.querySelector(".tut");
    if (!el) {
      el = document.createElement("div"); el.className = "tut"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Como funciona o app");
      document.body.appendChild(el); document.body.style.overflow = "hidden";
      el.addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-tut]");
        if (ev.target === el) { fecharTutorial(); return; }
        if (!b) return;
        var t = b.getAttribute("data-tut"), n = +el.getAttribute("data-i");
        if (t === "fechar") fecharTutorial(); else if (t === "prox") { if (n >= tutPassos().length - 1) fecharTutorial(); else abrirTutorial(n + 1); } else if (t === "volta") abrirTutorial(n - 1); else abrirTutorial(+t);
      });
    }
    el.setAttribute("data-i", i);
    el.innerHTML = '<div class="tut-cartao"><div class="tut-cima"><span class="kicker">' + (staff() ? "Guia do professor" : "Como funciona") + " · " + (i + 1) + "/" + passos.length + '</span><button type="button" class="tut-x" data-tut="fechar" aria-label="Fechar">✕</button></div>' +
      '<div class="tut-ico">' + ico(p[0], 44, "#FFFFFF") + '</div><h2 class="h">' + p[1] + "</h2><p>" + p[2] + "</p>" +
      '<div class="tut-pontos">' + passos.map(function (x, k) { return '<button type="button" data-tut="' + k + '" aria-label="Passo ' + (k + 1) + '"' + (k === i ? ' class="on"' : "") + "></button>"; }).join("") + "</div>" +
      '<div class="tut-botoes">' + (i ? '<button type="button" class="btn contorno" data-tut="volta">Voltar</button>' : '<button type="button" class="btn contorno" data-tut="fechar">Pular</button>') +
      '<button type="button" class="btn" data-tut="prox">' + (ultimo ? "Começar" : "Próximo") + "</button></div></div>";
    var bp = el.querySelector('[data-tut="prox"]'); if (bp) bp.focus({ preventScroll: true });
  }
  function talvezTutorial() {
    var visto = true; try { visto = localStorage.getItem(tutChave()) === "1"; } catch (e) {}
    if (!visto && !document.querySelector(".tut")) setTimeout(function () { abrirTutorial(0); }, 400);
  }

  /* ================= render ================= */
  var timerChamada;
  function render() {
    clearInterval(timerChamada);
    var r = rota();
    if (r.nome === "espera") return;
    if (S.recuperando) { telaNovaSenha(); return; }
    if (!S.sessao || !S.perfil) {
      if (r.nome === "checkin") S.depoisDoLogin = "checkin/" + r.arg + (r.arg2 ? "/" + r.arg2 : "");
      if (r.nome === "criar") telaCriar(); else if (r.nome === "esqueci") telaEsqueci(); else telaEntrar();
      return;
    }
    if (S.perfil.status !== "ativo") { telaPendente(); return; }
    if (S.depoisDoLogin) { var d = S.depoisDoLogin; S.depoisDoLogin = null; location.hash = d; return; }
    var nome = r.nome;
    if (nome === "checkin" && r.arg) {
      S.ui.ciUnidade = unidade(r.arg).id;
      if (r.arg2) { S.ui.ciToken = { un: S.ui.ciUnidade, tok: r.arg2 }; history.replaceState(null, "", location.pathname + "#checkin/" + S.ui.ciUnidade); }
    }
    if (nome !== "checkin") S.ui.ciFeito = null;
    if (!staff() && (nome === "chamada" || nome === "alunos" || nome === "qr" || nome === "metas" || nome === "financeiro")) nome = "inicio";
    if (nome !== "cronometro" && !TM.rodando) clearInterval(TM.timer);
    switch (nome) {
      case "agenda": telaAgenda(); break;
      case "posicoes": telaPosicoes(); break;
      case "ranking": telaRanking(); break;
      case "cronometro": telaCronometro(); break;
      case "avisos": telaAvisos(); break;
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
      case "metas": telaMetas(); break;
      case "financeiro": telaFinanceiro(); break;
      default: telaInicio();
    }
    if (nome === "inicio" || !nome) talvezTutorial();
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
    } else if (tipo === "aviso") {
      if (!v.titulo) return;
      API.publicarAviso(v).then(function () { return API.avisos(); }).then(function (l) { S.avisos = l; toast("Aviso publicado."); telaAvisos(); }).catch(function (e) { toast(traduz(e)); });
    } else if (tipo === "metas") {
      var metas = {};
      Object.keys(v).forEach(function (k) { if (k.indexOf("m-") === 0 && v[k] !== "" && !isNaN(+v[k]) && +v[k] > 0) metas[k.slice(2)] = Math.round(+v[k]); });
      var men = { valor: v.valor ? +String(v.valor).replace(",", ".") || null : null, dia: v.dia ? Math.min(28, Math.max(1, +v.dia || 10)) : 10 };
      Promise.all([API.salvarConfig("metas", metas), API.salvarConfig("mensalidade", men)]).then(function () { return API.config(); })
        .then(function (c) { S.config = c; toast("Metas e mensalidade salvas."); }).catch(function (e) { toast(traduz(e)); });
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
      case "tut-abrir": abrirTutorial(0); break;
      case "ag-unidade": S.ui.agUnidade = v; telaAgenda(); break;
      case "po-cat": S.ui.poCat = v; telaPosicoes(); break;
      case "po-faixa": S.ui.poFaixa = v; telaPosicoes(); break;
      case "po-estudado": { var marcou = marcaEstudado(v); toast(marcou ? "Marcado como estudado. Oss!" : "Desmarcado."); telaVideo(v); break; }
      case "po-play": toast("Vídeo de exemplo: o vídeo de verdade entra aqui na fase 3."); break;
      case "ag-dia": S.ui.agDia = v; telaAgenda(); break;
      case "ci-unidade": S.ui.ciUnidade = v; S.ui.ciSel = null; S.ui.ciFeito = null; telaCheckin(); break;
      case "ci-sel": S.ui.ciSel = v; telaCheckin(); break;
      case "ci-confirmar": confirmarCheckin(b); break;
      case "ci-escanear":
        abrirLeitor(function (un, tok) {
          S.ui.ciUnidade = unidade(un).id; S.ui.ciToken = { un: S.ui.ciUnidade, tok: tok };
          if (S.ui.ciFeito) { S.ui.ciFeito = null; }
          if (location.hash.indexOf("#checkin") !== 0) location.hash = "checkin";
          telaCheckin();
          if (S.ui.ciSel) confirmarCheckin(document.querySelector('[data-acao="ci-confirmar"]'));
        });
        break;
      case "ch-unidade": S.ui.chUnidade = v; S.ui.chAula = null; telaChamada(); break;
      case "ch-atualizar": carregarChamada(aulaDaChamada(), dataISO()); break;
      case "ch-aprovar": case "ch-recusar": {
        var idP = isNaN(+v) ? v : +v, sim = a === "ch-aprovar";
        API.aprovar(idP, sim).then(function () { toast(sim ? "Presença aprovada." : "Pedido recusado."); carregarChamada(aulaDaChamada(), dataISO()); }).catch(function (e) { toast(traduz(e)); });
        break;
      }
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
      case "qr-trocar":
        if (S.ui.trocarQr !== v) { S.ui.trocarQr = v; telaQR(v); return; }
        S.ui.trocarQr = null;
        API.trocarQr(v).then(function () { toast("Código trocado. Imprima o QR novo."); telaQR(v); }).catch(function (e) { toast(traduz(e)); });
        break;
      case "ag-agendar": {
        var unA = S.ui.agUnidade || S.perfil.academia, diaA = S.ui.agDia || (DK[new Date().getDay()] === "dom" ? "seg" : DK[new Date().getDay()]), dataA = dataDoDia(diaA);
        var aulaA = aulasDoDia(unA, diaA).filter(function (x) { return chaveAula(x) === v; })[0];
        if (!aulaA) return;
        (agendado(aulaA, dataA) ? API.desagendar(S.sessao.uid, aulaA, dataA) : API.agendar(S.sessao.uid, aulaA, dataA))
          .then(function () { return API.meusAgendamentos(S.sessao.uid); }).then(function (l) { var antes = agendado(aulaA, dataA); S.agend = l; if (!antes && agendado(aulaA, dataA)) { S.ui.quemAberto = chaveAula(aulaA); toast("Agendado. Veja quem vai com você."); } telaAgenda(); }).catch(function (e) { toast(traduz(e)); });
        break;
      }
      case "rk-per": S.ui.rkPer = v; telaRanking(); break;
      case "quem-abrir": S.ui.quemAberto = v; telaAgenda(); break;
      case "rk-un": S.ui.rkUn = v; telaRanking(); break;
      case "tm-luta": if (!TM.rodando) { TM.luta = +v; TM.fase = "pronto"; TM.round = 1; TM.resta = TM.luta; } telaCronometro(); break;
      case "tm-desc": TM.descanso = +v; telaCronometro(); break;
      case "tm-rounds": TM.rounds = +v; telaCronometro(); break;
      case "tm-play":
        if (TM.rodando) { TM.rodando = false; TM.resta = (TM.fim - Date.now()) / 1000; clearInterval(TM.timer); try { TM.lock && TM.lock.release(); } catch (e) {} }
        else {
          if (TM.fase === "pronto" || TM.fase === "fim") { TM.fase = "luta"; TM.round = 1; TM.resta = TM.luta; }
          TM.rodando = true; TM.fim = Date.now() + TM.resta * 1000; bip(false);
          try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (l) { TM.lock = l; }).catch(function () {}); } catch (e) {}
          clearInterval(TM.timer); TM.timer = setInterval(tmTick, 200);
        }
        tmPintar(); break;
      case "tm-zerar": TM.rodando = false; clearInterval(TM.timer); TM.fase = "pronto"; TM.round = 1; TM.resta = TM.luta; try { TM.lock && TM.lock.release(); } catch (e) {} tmPintar(); break;
      case "av-apagar": {
        var idA = isNaN(+v) ? v : +v;
        if (S.ui.apagarAviso !== idA) { S.ui.apagarAviso = idA; telaAvisos(); return; }
        S.ui.apagarAviso = null;
        API.apagarAviso(idA).then(function () { return API.avisos(); }).then(function (l) { S.avisos = l; toast("Aviso apagado."); telaAvisos(); }).catch(function (e) { toast(traduz(e)); });
        break;
      }
      case "fi-mes": { var c = (S.ui.fiComp || compAtual()).split("-"); S.ui.fiComp = compAtual(new Date(+c[0], +c[1] - 1 + (+v), 1)); telaFinanceiro(); break; }
      case "fi-aba": S.ui.fiAba = v; telaFinanceiro(); break;
      case "fi-gerar": {
        var compG = S.ui.fiComp || compAtual();
        if (!(S.config && S.config.mensalidade && S.config.mensalidade.valor)) { toast("Defina o valor da mensalidade em Metas antes de gerar."); return; }
        API.gerarMensalidades(compG).then(function (n) { toast((typeof n === "number" ? n : "As") + " mensalidades geradas."); telaFinanceiro(); }).catch(function (e) { toast(traduz(e)); });
        break;
      }
      case "fi-baixa": {
        var idF = isNaN(+v) ? v : +v, pago = b.getAttribute("data-pago") === "1";
        API.darBaixa(idF, pago).then(function () { toast(pago ? "Baixa feita." : "Baixa desfeita."); telaFinanceiro(); }).catch(function (e) { toast(traduz(e)); });
        break;
      }
      case "pix-abrir": S.ui.pixDe = isNaN(+v) ? v : +v; telaConta(); break;
      case "pix-copiar":
        try { navigator.clipboard.writeText(v).then(function () { toast("Código Pix copiado."); }, function () { toast("Segure o código acima para copiar."); }); } catch (e) { toast("Segure o código acima para copiar."); }
        break;
      case "al-meta": {
        var mEl = document.getElementById("g-m"), mv = mEl ? mEl.value.trim() : "";
        API.definirMeta(v, mv === "" ? null : Math.max(1, Math.round(+mv) || 0) || null).then(function () { toast("Meta salva."); S.ui.alGraduar = null; if (v === S.sessao.uid) return carregarUsuario(); }).then(telaAlunos).catch(function (e) { toast(traduz(e)); });
        break;
      }
      case "al-aba": S.ui.alAba = v; telaAlunos(); break;
      case "al-liberar": API.liberar(v, "ativo").then(function () { toast("Aluno liberado."); telaAlunos(); }).catch(function (e) { toast(traduz(e)); }); break;
      case "al-recusar": API.liberar(v, "inativo").then(function () { toast("Cadastro recusado."); telaAlunos(); }).catch(function (e) { toast(traduz(e)); }); break;
      case "al-abrir": S.ui.alGraduar = S.ui.alGraduar === v ? null : v; telaAlunos(); break;
      case "al-salvar": {
        var f = document.getElementById("g-f").value, g = +document.getElementById("g-g").value;
        var mEl2 = document.getElementById("g-m"), mv2 = mEl2 ? mEl2.value.trim() : "";
        API.graduar(v, f, g).then(function () { return mv2 !== "" ? API.definirMeta(v, Math.round(+mv2) || null) : API.definirMeta(v, null); }).then(function () {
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

  window.addEventListener("hashchange", function () { fecharLeitor(); var tu = document.querySelector(".tut"); if (tu) { tu.remove(); document.body.style.overflow = ""; } S.ui.confirmarRemover = null; render(); });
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
