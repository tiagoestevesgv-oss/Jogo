function abrirTV() {
  var app = document.getElementById('app'), S, P, rede, no = false, ctx, ultimo = '', seg = -1, celEm = 0, tinhaCel = false, vistos = {}, caiuEm = Date.now(), foco = '';
  document.documentElement.className = 'tv';
  function escala() { // no celular em pé, a tela vira de lado
    var pe = innerHeight > innerWidth, l = pe ? innerHeight : innerWidth, a = pe ? innerWidth : innerHeight, r = Math.min(l / 100, a / 56.25);
    document.documentElement.style.fontSize = r + 'px';
    document.documentElement.classList.toggle('pe', pe);
    app.style.width = l + 'px'; app.style.height = a + 'px';
  }
  escala(); addEventListener('resize', escala);

  try { var a = JSON.parse(localStorage.getItem('algazarra2')); if (a && Date.now() - a.em < 36e5) S = a.S; } catch (e) {}
  if (!S) S = novoEstado();
  if (!Sala.valida(S.cod || '')) S.cod = Sala.nova(Math.floor(Math.random() * Sala.total));
  function temCel() { return no && Date.now() - celEm < 14000; }
  P = Jogo(S, som, temCel);
  function guardar() { try { localStorage.setItem('algazarra2', JSON.stringify({ em: Date.now(), S: S })); } catch (e) {} }

  // ---------- som (os navegadores só liberam depois do primeiro toque) ----------
  function ligarSom() { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (!ctx) ctx = new A(); if (ctx.state === 'suspended') ctx.resume(); }
  function som(n) {
    if (!ctx || ctx.state !== 'running') return;
    var m = { inicio: [[392, 0, .12], [523, .12, .12], [784, .24, .25]], certo: [[659, 0, .1], [988, .1, .3]], errado: [[220, 0, .2], [165, .18, .35]], toque: [[880, 0, .12]], tic: [[1100, 0, .05]],
      abrir: [[784, 0, .15], [1047, .16, .15], [1319, .32, .5]], fim: [[523, 0, .15], [659, .15, .15], [784, .3, .15], [1047, .45, .6]], bum: [[180, 0, 1, 1], [90, .05, 1.2, 1]] }[n] || [];
    m.forEach(function (x) {
      var o = ctx.createOscillator(), g = ctx.createGain(), q = ctx.currentTime + x[1];
      o.type = x[3] ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(x[0], q);
      if (x[3]) o.frequency.exponentialRampToValueAtTime(35, q + x[2]);
      g.gain.setValueAtTime(x[3] ? .5 : .3, q); g.gain.exponentialRampToValueAtTime(.001, q + x[2]);
      o.connect(g); g.connect(ctx.destination); o.start(q); o.stop(q + x[2]);
    });
  }

  // ---------- celular opcional ----------
  function conectar() {
    var r = rede = Rede(Sala.servidor(S.cod), Sala.tv(S.cod), function (m) {
      if (r !== rede || typeof m.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(m.id)) return;
      celEm = Date.now();
      if (m.a && !(vistos[m.id] >= m.s)) { vistos[m.id] = +m.s || 0; if (m.tela === chave()) P.agir(m.a, m.v); mudou(); } else espalhar();
    }, function (x) { if (r === rede) { no = x; pintar(); } });
  }
  function chave() { return S.tela + S.jogo + (S.g ? S.g.rod + S.g.f + (S.g.n || '') : ''); }
  function espalhar() {
    var g = S.g, m = { tela: chave(), jogo: S.jogo, t: S.tela === 'jogo' ? JOGOS[S.jogo].nome : S.tela === 'ajuste' ? JOGOS[S.jogo].nome + ': escolha o nível' : S.tela === 'fim' ? 'Fim de jogo' : 'Escolha o jogo', b: P.acoes(), ack: vistos };
    if (S.tela === 'jogo' && S.jogo === 'mimica' && (g.f === 'chama' || g.f === 'vez')) { m.seg = g.pal; m.t = 'Time ' + TIMES[g.time] + (g.f === 'vez' ? ' está adivinhando' : ': entregue a quem vai atuar'); }
    rede.enviar(Sala.cel(S.cod, 'todos'), m);
  }
  function mudou() { guardar(); pintar(); espalhar(); }
  function agir(a, v) { ligarSom(); if (P.agir(a, v)) mudou(); }
  setInterval(function () {
    var t = Date.now(), c = temCel();
    if (no) caiuEm = t;
    else if (t - caiuEm > 9000 && !celEm) { caiuEm = t; rede.fechar(); S.cod = Sala.nova((Sala.servidor(S.cod) + 1) % Sala.total); conectar(); pintar(); }
    if (P.tique()) mudou();
    else if (c !== tinhaCel) { tinhaCel = c; mudou(); }
    andar();
  }, 100);
  setInterval(function () { if (temCel()) espalhar(); }, 3000);

  // ---------- telas ----------
  var acs;
  function bt(x, dentro) { return '<button data-a="' + x.a + '" data-v="' + esc(x.v) + '" class="' + x.c + '">' + (dentro || x.t) + '</button>'; }
  function bts(f) { return acs.filter(f || function (x) { return x.a !== 'ajuste'; }).map(function (x) { return bt(x); }).join(''); }
  function sai() { return acs.filter(function (x) { return x.a === 'ajuste'; }).map(function (x) { return bt(x); }).join(''); }
  function endereco() { return location.href.split(/[?#]/)[0].replace(/index\.html$/, ''); }
  function celular() {
    if (temCel()) return '<div class="cel ok"><p><b>Celular conectado.</b> Ele funciona como controle.</p></div>';
    var q = qrcode(0, 'M'); q.addData(endereco() + '#' + S.cod); q.make();
    return '<div class="cel"><div class="qr">' + q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) + '</div><p><b>Quer usar um celular como controle?</b> É opcional e basta um. Aponte a câmera ou use o código ' + S.cod + '.</p></div>';
  }
  function inicio() {
    return '<div class="palco"><div class="texto"><p class="marca">Algazarra</p><h1 id="tit"></h1><p id="cur" class="curto"></p>' + celular() + '</div><div class="arte" id="arte"></div></div><nav class="fila">' +
      acs.map(function (x) { return bt(x, ARTE[x.v] + '<b>' + x.t + '</b>'); }).join('') + '</nav>';
  }
  function mostra(k) { // troca o destaque da tela inicial sem redesenhar
    if (S.tela !== 'inicio' || !document.getElementById('tit')) return;
    document.body.className = 'j-' + k + ' t-inicio';
    document.getElementById('tit').textContent = JOGOS[k].nome;
    document.getElementById('cur').textContent = JOGOS[k].curto;
    if (foco !== k) document.getElementById('arte').innerHTML = ARTE[k];
    foco = k;
  }
  function ajuste() {
    var j = JOGOS[S.jogo];
    return '<div class="dupla"><section class="regras"><div class="arte">' + ARTE[S.jogo] + '</div><h1>' + j.nome + '</h1><ol>' + j.como.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></section><section class="painel"><h2>Quem vai jogar?</h2><div class="niveis">' +
      acs.filter(function (x) { return x.a === 'nivel'; }).map(function (x) { return bt(x, '<b>' + x.t + '</b><span>' + NIVEIS[x.v].idade + '</span>'); }).join('') + '</div><div class="linha">' + bts(function (x) { return x.a === 'dur' || x.a === 'times'; }) + '</div><div class="linha">' +
      bts(function (x) { return x.a === 'comecar' || x.a === 'voltar'; }) + '</div></section></div>';
  }
  function topo() {
    var g = S.g;
    return '<header><b>' + JOGOS[S.jogo].nome + '</b><span>' + NIVEIS[S.nivel].nome + (S.jogo === 'batata' ? '' : ' · ' + g.rod + ' de ' + P.total()) + '</span>' + (S.jogo === 'batata' ? '' : '<div class="pontos">' + g.pts.map(function (x, i) { return '<span class="t' + i + (g.ganhou === i && g.f === 'res' ? ' pula' : '') + '">' + TIMES[i] + ' <b>' + x + '</b></span>'; }).join('') + '</div>') + '</header>';
  }
  function partida() {
    var g = S.g, j = S.jogo, m = '', rel = '<div class="tempo"><i id="barra"></i></div>', nota = '';
    if (g.f === 'res') {
      m = '<div class="meio"><h1>' + (g.ganhou >= 0 ? (g.vale === 1 ? '1 ponto' : g.vale + ' pontos') + ' para o ' + TIMES[g.ganhou] + '!' : 'Ninguém pontuou') + '</h1>' + (j === 'mimica' ? '<p class="sub">Era: ' + g.pal + '</p>' : j === 'pistas' ? '<p class="sub">Era: ' + g.r + '</p>' : '') + '</div>';
    } else if (j === 'batata') {
      if (g.f === 'bum') m = '<div class="lado"><div class="arte bum">' + ARTE.batata + '</div><div><h1>Bum!</h1><p class="sub">Quem ficou com a batata paga:</p><p class="prenda">' + g.prenda + '</p></div></div>';
      else m = '<div class="lado"><div id="bat" class="arte">' + ARTE.batata + '</div><div><p class="sub">' + (g.f === 'tema' ? 'Preparem a roda. O tema é' : 'Fale e passe!') + '</p><h1>' + g.tema + '</h1></div></div>';
    } else if (j === 'pistas') {
      m = '<ol class="pistas">' + g.p.map(function (x, i) { var v = i < g.n || g.f === 'resp'; return '<li class="' + (v ? '' : 'oculta') + (i === g.n - 1 && g.f !== 'resp' ? ' nova' : '') + '"><b>' + (3 - i) + '</b><span>' + (v ? x : 'Vale ' + (3 - i) + (i === 2 ? ' ponto' : ' pontos')) + '</span></li>'; }).join('') + '</ol>' + (g.f === 'resp' ? '<h1 class="resposta">' + g.r + '</h1>' : rel);
      if (g.f === 'resp') nota = 'Quem acertou?';
    } else if (j === 'mimica') {
      if (g.f === 'chama') m = '<div class="lado"><div class="arte">' + ARTE.mimica + '</div><div><h1>Vez do time ' + TIMES[g.time] + '</h1><p class="sub">' + (temCel() ? 'A palavra está no celular. Entregue para quem vai atuar.' : 'Escolham quem vai atuar. Todos os outros: fechem os olhos! Só abram quando ouvirem o som.') + '</p></div></div>';
      else if (g.f === 'ver') m = '<div class="meio"><p class="sub">Só quem vai atuar pode olhar</p><h1 class="segredo">' + g.pal + '</h1>' + rel + '</div>';
      else m = '<div class="lado"><div class="arte">' + ARTE.mimica + '</div><div><p class="sub">Podem olhar! Time ' + TIMES[g.time] + ' adivinha</p><div id="seg" class="seg"></div>' + rel + '</div></div>';
    } else {
      m = '<div class="lado letra"><div class="ficha">' + g.letra + '</div><div><p class="sub">Grite uma palavra com ' + g.letra + '</p><h1>' + g.tema + '</h1>' + (g.f === 'tempo' ? '<p class="sub">Acabou o tempo!</p>' : rel) + '</div></div>';
      nota = 'Quem gritou primeiro?';
    }
    return topo() + '<main>' + m + '</main><footer>' + (nota ? '<b class="nota">' + nota + '</b>' : '') + bts() + '<i class="vao"></i>' + sai() + '</footer>';
  }
  function fim() {
    var r = S.g.pts.map(function (x, i) { return { i: i, x: x }; }).sort(function (a, b) { return b.x - a.x; }), m = Math.max(1, r[0].x), e = r[1].x === r[0].x;
    return '<main class="final"><h1>' + (e ? 'Deu empate!' : 'Time ' + TIMES[r[0].i] + ' venceu!') + '</h1>' + r.map(function (t) { return '<div class="res"><span>' + TIMES[t.i] + '</span><div><i class="t' + t.i + '" style="width:' + (t.x / m * 100) + '%"></i></div><b>' + t.x + '</b></div>'; }).join('') + '</main><footer>' + bts(function () { return true; }) + '</footer>';
  }
  function andar() {
    var g = S.g; if (S.tela !== 'jogo' || !g || !g.fim) return;
    var r = Math.max(0, g.fim - Date.now()), e = document.getElementById('seg'), b = document.getElementById('barra'), t = document.getElementById('bat');
    if (b) b.style.width = r / g.dur * 100 + '%';
    var s = Math.ceil(r / 1000); if (e) e.textContent = s;
    if (g.f === 'corre') { // o relógio é secreto: só o ritmo acelera
      var n = r / g.dur, k = n > .6 ? 1 : n > .25 ? 2 : 3, q = Math.floor(r / [0, 900, 450, 220][k]);
      if (t && t.className !== 'arte treme' + k) t.className = 'arte treme' + k;
      if (q !== seg) { seg = q; som('tic'); }
    } else if (s !== seg) { seg = s; if (s <= 5 && s > 0 && (g.f === 'vez' || g.f === 'vale')) som('tic'); }
  }
  function pintar() {
    acs = P.acoes();
    var h = S.tela === 'inicio' ? inicio() : S.tela === 'ajuste' ? ajuste() : S.tela === 'fim' ? fim() : partida();
    if (h === ultimo) return;
    ultimo = h; seg = -1; foco = '';
    var f = document.activeElement, k = f && f.dataset && f.dataset.a ? [f.dataset.a, f.dataset.v] : [], j = S.jogo;
    document.body.className = 'j-' + j + ' t-' + S.tela + ' n' + S.times + (S.g ? ' f-' + S.g.f : '');
    app.innerHTML = h;
    var bs = [].slice.call(app.querySelectorAll('button'));
    var alvo = S.tela === 'inicio' ? bs.filter(function (b) { return b.dataset.v === j; })[0] : bs.filter(function (b) { return b.dataset.a === k[0] && b.dataset.v === k[1] && k[0] !== 'ajuste'; })[0] || app.querySelector('.forte') || app.querySelector('footer button');
    mostra(j); if (alvo) alvo.focus({ preventScroll: true });
    andar();
    if (S.tela !== 'inicio' && !(history.state && history.state.dentro)) try { history.pushState({ dentro: 1 }, ''); } catch (e) {}
  }

  app.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b) agir(b.dataset.a, b.dataset.v); });
  function destaque(e) { var b = e.target.closest && e.target.closest('[data-a=jogo]'); if (b) mostra(b.dataset.v); }
  app.addEventListener('focusin', destaque); app.addEventListener('mouseover', destaque);
  addEventListener('popstate', function () { agir('atras'); });
  addEventListener('keydown', function (e) {
    ligarSom();
    if (e.keyCode === 461 || e.keyCode === 10009 || e.keyCode === 27) { if (S.tela !== 'inicio') { e.preventDefault(); agir('atras'); } return; }
    var d = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] }[e.keyCode]; if (!d) return;
    e.preventDefault();
    var bs = [].slice.call(app.querySelectorAll('button')), at = document.activeElement, melhor, m = 1e9;
    if (bs.indexOf(at) < 0) return bs[0] && bs[0].focus();
    var r = at.getBoundingClientRect();
    bs.forEach(function (b) { // botão mais próximo na direção da seta
      if (b === at) return;
      var q = b.getBoundingClientRect(), x = (q.left + q.right - r.left - r.right) / 2, y = (q.top + q.bottom - r.top - r.bottom) / 2, f = x * d[0] + y * d[1], l = Math.abs(x * d[1]) + Math.abs(y * d[0]);
      if (d[0] && l > r.height / 2) return;
      if (f > 8 && f + l < m) { m = f + l; melhor = b; }
    });
    if (melhor) melhor.focus();
  });
  addEventListener('pointerdown', ligarSom);
  conectar(); pintar();
}
