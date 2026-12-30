function abrirTV() {
  var app = document.getElementById('app'), S, rede, no = false, ultimo = '', P, ctx, caiuEm = Date.now();
  document.documentElement.className = 'tv';
  function escala() { document.documentElement.style.fontSize = Math.min(innerWidth / 100, innerHeight / 56.25) + 'px'; }
  escala(); addEventListener('resize', escala);

  function guardar() { try { localStorage.setItem('algazarra-tv', JSON.stringify({ em: Date.now(), S: S })); } catch (e) {} }
  function novo(outro) {
    var srv = outro === undefined ? Math.floor(Math.random() * Sala.total) : outro;
    S = { cod: Sala.nova(srv), js: [], fase: 'sala', jogo: 'letra', g: null, usadas: {},
      cfg: { letra: { cartas: 5 }, mimica: { rodadas: 3, tempo: 60 }, batata: { rodadas: 5, tempo: 60, times: 2 } } };
  }
  try { var a = JSON.parse(localStorage.getItem('algazarra-tv')); if (a && Date.now() - a.em < 36e5) S = a.S; } catch (e) {}
  if (!S) novo();
  P = Partida(S, som);

  // ---------- som (só liga depois do primeiro OK do controle, regra dos navegadores) ----------
  function ligarSom() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!ctx) ctx = new A();
    if (ctx.state === 'suspended') ctx.resume();
  }
  function nota(f, t, d, tipo, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain(), q = ctx.currentTime + t;
    o.type = tipo || 'square'; o.frequency.setValueAtTime(f, q);
    if (tipo === 'sawtooth') o.frequency.exponentialRampToValueAtTime(35, q + d);
    g.gain.setValueAtTime(vol || 0.12, q); g.gain.exponentialRampToValueAtTime(0.001, q + d);
    o.connect(g); g.connect(ctx.destination); o.start(q); o.stop(q + d);
  }
  function som(n) {
    if (!ctx || ctx.state !== 'running') return;
    var m = { inicio: [[392, 0, .12], [523, .12, .12], [784, .24, .25]], certo: [[659, 0, .1], [988, .1, .25]], errado: [[220, 0, .18], [165, .16, .3]],
      toque: [[880, 0, .12]], tic: [[1200, 0, .04]], entrou: [[523, 0, .08], [659, .08, .14]],
      fim: [[523, 0, .15], [659, .15, .15], [784, .3, .15], [1047, .45, .5]], bum: [[180, 0, .9, 'sawtooth', .4], [90, .05, 1, 'sawtooth', .4]] }[n] || [];
    m.forEach(function (x) { nota(x[0], x[1], x[2], x[3], x[4]); });
  }

  // ---------- rede ----------
  function conectar() {
    var r = rede = Rede(Sala.servidor(S.cod), Sala.tv(S.cod), function (m) { if (r === rede) receber(m); }, function (x) { if (r === rede) { no = x; pintar(); if (x) espalhar(); } });
  }
  function receber(m) {
    if (typeof m.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(m.id)) return;
    var p = P.jog(m.id), mudou = false;
    if (!p) {
      if (typeof m.n !== 'string' || !m.n.trim()) return;
      if (S.js.length >= 16) return rede.enviar(Sala.cel(S.cod, m.id), { cheia: 1 });
      var c = 0; while (S.js.some(function (q) { return q.c === c; })) c++;
      p = { id: m.id, n: '', c: c, t: 0, s: 0, on: true };
      P.entrou(p); S.js.push(p); mudou = true; som('entrou');
    }
    if (typeof m.n === 'string' && m.n.trim() && p.n !== m.n.trim().slice(0, 12)) { p.n = m.n.trim().slice(0, 12); mudou = true; }
    if (!p.on) { p.on = true; mudou = true; }
    p.vi = Date.now();
    if (m.a === 'sair') { p.on = false; if (S.fase !== 'jogo') tirar(p); mudou = true; }
    else if (m.a && m.s > p.s) { p.s = m.s; P.agir(p, m.a, m.v); mudou = true; }
    if (mudou) atualizar(); else if (m.a || m.oi) mandar(p);
  }
  function tirar(p) { S.js.splice(S.js.indexOf(p), 1); }
  function mandar(p) { var v = P.visao(p); v.ack = p.s; rede.enviar(Sala.cel(S.cod, p.id), v); }
  function espalhar() { P.ligados().forEach(mandar); }
  function atualizar() { guardar(); pintar(); espalhar(); }
  function agir(a, v) {
    ligarSom();
    if (a === 'novasala') { rede.fechar(); novo(); P = Partida(S, som); conectar(); }
    else if (a === 'pc') { location.hash = 'CELULAR'; return; }
    else P.agir(null, a, v);
    atualizar();
  }
  setInterval(function () {
    var t = Date.now(), m = P.tique();
    // Servidor fora do ar e sala vazia: abre outra sala no servidor seguinte.
    if (no) caiuEm = t;
    else if (!S.js.length && t - caiuEm > 9000) { caiuEm = t; rede.fechar(); novo((Sala.servidor(S.cod) + 1) % Sala.total); P = Partida(S, som); conectar(); m = true; }
    if (no) S.js.slice().forEach(function (p) {
      if (p.on && t - p.vi > 13000) { p.on = false; m = true; }
      if (!p.on && S.fase === 'sala' && t - p.vi > 40000) { tirar(p); m = true; }
    });
    if (m) atualizar();
    relogio();
  }, 150);
  setInterval(espalhar, 3000);

  // ---------- tela ----------
  var seg = -1;
  function relogio() {
    var g = S.g, e = document.getElementById('seg'), b = document.getElementById('barra');
    if (S.fase !== 'jogo' || !g.fim) return;
    var r = Math.max(0, g.fim - Date.now()), s = Math.ceil(r / 1000);
    if (e) e.textContent = s;
    if (b) b.style.width = (r / g.dur * 100) + '%';
    var bat = document.getElementById('bat');
    if (bat) bat.className = 'bat ' + (r < 10000 ? 'treme3' : r < 25000 ? 'treme2' : 'treme1');
    if (s !== seg) { seg = s; if ((g.f === 'vez' || g.f === 'grito') && s <= 10) som('tic'); }
  }
  function botao(a, t, cls, v) { return '<button data-a="' + a + '"' + (v ? ' data-v="' + v + '"' : '') + ' class="' + (cls || '') + '">' + t + '</button>'; }
  function endereco() { return location.href.split('#')[0].replace(/index\.html$/, ''); }
  function qr() {
    var q = qrcode(0, 'M'); q.addData(endereco() + '#' + S.cod); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  }
  function pessoas(l) { return l.map(function (p) { return '<span class="ficha' + (p.on ? '' : ' fora') + '">' + bola(p) + esc(p.n) + '</span>'; }).join(''); }
  function placar() {
    var g = S.g;
    return '<div class="placar">' + g.pts.map(function (x, i) { return '<div class="' + (i === g.time ? 'vez' : '') + '" style="background:' + COR[i] + '"><b>' + x + '</b><span>Time ' + TIMES[i] + '</span></div>'; }).join('') + '</div>';
  }
  function rodape(txt) { return '<footer><span>' + txt + '</span><span class="codp">Sala <b>' + S.cod + '</b></span>' + botao('pularvez', S.jogo === 'letra' ? 'Trocar categoria' : 'Pular vez', 'leve') + botao('sala', 'Encerrar', 'leve') + '</footer>'; }

  function telaSala() {
    var n = P.nTimes(), f = P.falta(), c = S.cfg[S.jogo], nomes = { cartas: 'Cartas', rodadas: 'Rodadas', tempo: 'Segundos', times: 'Times' };
    return bandeirinhas() + '<main class="sala"><section><h1>Algazarra</h1><div class="cartazes">' + Object.keys(JOGOS).map(function (k) {
      return '<button data-a="jogo" data-v="' + k + '" class="cartaz ' + k + (k === S.jogo ? ' sel' : '') + '">' + ARTE[k] + '<b>' + JOGOS[k].nome + '</b><small>' + JOGOS[k].min + ' a ' + JOGOS[k].max + ' jogadores</small></button>';
    }).join('') + '</div><p class="curto">' + JOGOS[S.jogo].curto + '</p><div class="acoes">' + Object.keys(c).map(function (k) { return botao('cfg', nomes[k] + ': <b>' + c[k] + '</b>', 'leve', k); }).join('') +
      (n ? botao('sortear', 'Sortear times', 'leve') : '') + '</div>' + botao('comecar', f || 'Começar', 'grande' + (f ? ' ainda' : '')) + '</section>' +
      '<aside><p>Aponte a câmera do celular</p><div class="qr">' + qr() + '</div><p>ou abra <b>' + esc(endereco().replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</b> e digite</p><div class="codigo">' + S.cod + '</div>' + (no ? '' : '<p class="aviso">Conectando…</p>') + '</aside></main>' +
      '<div class="gente">' + (S.js.length ? (n ? Array.apply(null, Array(n)).map(function (_, i) { return '<div class="time" style="border-color:' + COR[i] + '"><b style="color:' + COR[i] + '">' + TIMES[i] + '</b>' + pessoas(P.doTime(i)) + '</div>'; }).join('') : pessoas(S.js)) : '<span class="vazio">Quem entrar aparece aqui</span>') +
      '<span class="cantos">' + botao('pc', 'Sou jogador', 'leve') + botao('novasala', 'Sala nova', 'leve') + '</span></div>';
  }
  function telaLetra() {
    var g = S.g, q = P.jog(g.quem), meio;
    if (g.f === 'livre') meio = '<p class="dica">Ache uma palavra e toque na sua letra</p><h2 class="cat">' + g.cat + '</h2><div class="trilho"><i id="barra"></i></div>';
    else {
      var vs = Object.keys(g.votos).map(function (k) { return g.votos[k]; }), t = { grito: 'grite agora!', voto: 'Valeu? Votem no celular', res: g.valeu ? 'Valeu! Menos uma carta' : 'Não valeu! Mais uma carta' }[g.f];
      meio = '<p class="dica">' + g.cat + '</p><div class="grito"><div class="carta">' + g.letra + '</div><div><h2>' + (g.f === 'grito' ? esc(q.n) + ', ' : '') + t + '</h2>' + (g.f === 'grito' ? '<div id="seg" class="seg"></div>' : '<p class="votos">' + (g.f === 'voto' ? vs.length + ' de ' + P.ligados().filter(function (p) { return p.id !== g.quem; }).length + ' votaram' : vs.filter(Boolean).length + ' a favor, ' + vs.filter(function (x) { return !x; }).length + ' contra') + '</p>') + '</div></div><div class="trilho"><i id="barra"></i></div>';
    }
    return '<main class="cena">' + meio + '</main><div class="maos">' + S.js.map(function (p) {
      var k = (g.maos[p.id] || []).length, s = ''; for (var i = 0; i < Math.min(k, 9); i++) s += '<i></i>';
      return '<div class="mao' + (p.id === g.quem && g.f !== 'livre' ? ' vez' : '') + (p.on ? '' : ' fora') + '">' + bola(p) + '<div>' + esc(p.n) + '<span class="cs">' + s + '</span></div><b>' + k + '</b></div>';
    }).join('') + '</div>' + rodape('Vence quem ficar sem cartas');
  }
  function telaTimes() {
    var g = S.g, q = P.jog(g.quem) || { n: '?', c: 0 }, tm = 'Time ' + TIMES[g.time], m, b = S.jogo === 'batata';
    if (g.f === 'pronto') m = '<div class="lado">' + ARTE[S.jogo] + '<div><p class="dica">' + tm + '</p><h2>' + esc(q.n) + ', sua vez</h2><p class="dica">Pegue o celular e toque em começar quando o time estiver pronto.</p></div></div>';
    else if (g.f === 'vez') m = '<div class="lado"><div id="bat" class="bat">' + ARTE[S.jogo] + '</div><div><p class="dica">' + tm + ' adivinha</p><h2>' + esc(q.n) + (b ? ' dá as dicas' : ' está atuando') + '</h2><div id="seg" class="seg"></div>' +
      '<p class="ac">' + (g.acertos.length ? 'Acertos: ' + g.acertos.slice(-6).map(esc).join(', ') : 'Chutem em voz alta!') + '</p></div></div><div class="trilho"><i id="barra"></i></div>';
    else m = '<div class="lado">' + ARTE[S.jogo] + '<div><h2>' + (b ? (g.salvo ? 'Ufa! Ninguém perdeu pontos' : 'BUM! ' + tm + ' perde 10') : 'Tempo! ' + tm + ' acertou ' + g.acertos.length) + '</h2><p class="ac">' + (g.acertos.length ? g.acertos.slice(-10).map(esc).join(', ') : '') + (g.pal && !g.salvo ? '<br>Faltou: ' + g.pal : '') + '</p></div></div>';
    return '<main class="cena">' + m + '</main>' + placar() + rodape('Rodada ' + g.rod + ' de ' + S.cfg[S.jogo].rodadas);
  }
  function telaFim() {
    var r = P.ranking(), l = S.jogo === 'letra', emp = r.filter(function (x) { return x.v === r[0].v; });
    return bandeirinhas() + '<main class="cena fim"><h1>' + (emp.length > 1 ? 'Empate!' : esc(r[0].n) + ' venceu!') + '</h1><ol>' + r.slice(0, 8).map(function (x) {
      return '<li><span>' + esc(x.n) + '</span><b style="background:' + COR[(l ? x.c : x.t) % COR.length] + '">' + x.v + (l ? (x.v === 1 ? ' carta' : ' cartas') : ' pontos') + '</b></li>';
    }).join('') + '</ol><div class="acoes">' + botao('comecar', P.falta() || 'Jogar de novo', 'grande') + botao('sala', 'Trocar de jogo', 'leve') + '</div></main>';
  }
  function pintar() {
    var h = S.fase === 'sala' ? telaSala() : S.fase === 'fim' ? telaFim() : S.jogo === 'letra' ? telaLetra() : telaTimes();
    if (!no && S.fase !== 'sala') h += '<div class="caiu">Sem conexão, tentando de novo…</div>';
    if (h === ultimo) return;
    ultimo = h;
    var f = document.activeElement, k = f && f.dataset ? [f.dataset.a, f.dataset.v] : [];
    document.body.className = 'fase-' + S.fase + ' g-' + S.jogo + (S.g ? ' f-' + S.g.f : '');
    app.innerHTML = h; seg = -1; relogio();
    var bs = [].slice.call(app.querySelectorAll('button')), alvo = bs.filter(function (b) { return b.dataset.a === k[0] && b.dataset.v === k[1]; })[0] || app.querySelector('[data-a=comecar]');
    if (alvo) alvo.focus();
  }

  app.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b) agir(b.dataset.a, b.dataset.v); });
  // Setas do controle remoto: vai ao botão mais próximo naquela direção.
  addEventListener('keydown', function (e) {
    ligarSom();
    var d = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] }[e.keyCode];
    if (!d) return;
    e.preventDefault();
    var bs = [].slice.call(app.querySelectorAll('button')), at = document.activeElement;
    if (bs.indexOf(at) < 0) return bs[0] && bs[0].focus();
    var r = at.getBoundingClientRect(), melhor, m = 1e9;
    bs.forEach(function (b) {
      if (b === at) return;
      var q = b.getBoundingClientRect(), x = (q.left + q.right - r.left - r.right) / 2, y = (q.top + q.bottom - r.top - r.bottom) / 2;
      var f = x * d[0] + y * d[1], l = Math.abs(x * d[1]) + Math.abs(y * d[0]);
      if (f > 8 && f + l * 2.5 < m) { m = f + l * 2.5; melhor = b; }
    });
    if (melhor) melhor.focus();
  });
  addEventListener('pointerdown', ligarSom);
  conectar(); pintar();
}
