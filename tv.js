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

  try { var a = JSON.parse(localStorage.getItem('algazarra5')); if (a && Date.now() - a.em < 36e5) S = a.S; } catch (e) {}
  if (!S) S = novoEstado();
  if (!Sala.valida(S.cod || '')) S.cod = Sala.nova(Math.floor(Math.random() * Sala.total));
  function temCel() { return no && !!S.apr && Date.now() - celEm < 14000; }
  P = Jogo(S, som, temCel);
  function guardar() { try { localStorage.setItem('algazarra5', JSON.stringify({ em: Date.now(), S: S })); } catch (e) {} }

  // ---------- som (os navegadores só liberam depois do primeiro toque) ----------
  function ligarSom() { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (!ctx) ctx = new A(); if (ctx.state === 'suspended') ctx.resume(); }
  // Sem som liberado na TV, quem toca é o celular do apresentador.
  function som(n) {
    if (ctx && ctx.state === 'running') tocar(ctx, n);
    else if (temCel()) rede.enviar(Sala.cel(S.cod, S.apr), { som: n });
  }

  // ---------- celular do apresentador (um só) ----------
  function conectar() {
    var r = rede = Rede(Sala.servidor(S.cod), Sala.tv(S.cod), function (m) {
      if (r !== rede || typeof m.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(m.id)) return;
      if (m.id !== S.apr) {
        if (S.apr && m.a !== 'assumir' && Date.now() - celEm < 14000) return rede.enviar(Sala.cel(S.cod, m.id), { ocupado: 1 });
        if (temCel()) rede.enviar(Sala.cel(S.cod, S.apr), { ocupado: 1 });
        S.apr = m.id; celEm = Date.now(); tinhaCel = true; if (m.a === 'assumir') vistos[m.id] = +m.s || 0; mudou(); som('volta'); return;
      }
      celEm = Date.now();
      if (m.a && !(vistos[m.id] >= m.s)) { vistos[m.id] = +m.s || 0; if (m.tela === chave()) P.agir(m.a, m.v); mudou(); } else espalhar();
    }, function (x) { if (r === rede) { no = x; pintar(); } });
  }
  function chave() { return S.tela + S.jogo + (S.g ? S.g.rod + S.g.f + (S.g.n || '') + (S.g.par ? 'p' : '') : ''); }
  function espalhar() {
    if (!S.apr) return;
    var g = S.g, j = S.jogo, m = { tela: chave(), jogo: j, t: S.tela === 'ajuste' ? JOGOS[j].nome + ': escolha o nível' : S.tela === 'fim' ? 'Fim de jogo' : 'Escolha o jogo', b: P.acoes(), ack: vistos[S.apr] || 0 };
    if (S.tela === 'jogo') {
      m.resta = g.par || (g.fim ? Math.max(1, g.fim - Date.now()) : 0); m.par = !!g.par;
      if (g.f === 'res') m.t = resultado();
      else if (j === 'mimica') m.t = 'Time ' + TIMES[g.time] + (g.f === 'chama' ? ': mostre a palavra a quem vai atuar' : g.f === 'acabou' ? ': tempo esgotado' : ' está adivinhando');
      else if (j === 'pistas') m.t = g.f === 'acabou' ? 'Alguém acertou?' : 'Pista ' + g.n + ': ' + g.p[g.n - 1];
      else if (j === 'letra') m.t = (g.f === 'acabou' ? 'Tempo esgotado: ' : '') + g.tema + ' com ' + g.letra;
      else m.t = g.q;
      if (j === 'mimica' || j === 'pistas') m.seg = g.pal;
      if (j === 'mimica' && g.f !== 'res') m.dica = 'Dica que está na TV: ' + g.tipo;
      if (P.mostraEx()) m.dica = 'Valia, por exemplo: ' + g.ex.join(', ');
    }
    rede.enviar(Sala.cel(S.cod, S.apr), m);
  }
  function resultado() { var g = S.g; return g.ganhou >= 0 ? (g.vale === 1 ? '1 ponto' : g.vale + ' pontos') + ' para o ' + TIMES[g.ganhou] + '!' : S.jogo === 'verdade' ? 'O time ' + TIMES[g.time] + ' errou!' : 'Ninguém pontuou'; }
  function mudou() { guardar(); pintar(); espalhar(); }
  function agir(a, v) { ligarSom(); if (P.agir(a, v)) mudou(); }
  setInterval(function () {
    var t = Date.now(), c = temCel();
    if (no) caiuEm = t;
    else if (t - caiuEm > 9000 && !S.apr) { caiuEm = t; rede.fechar(); S.cod = Sala.nova((Sala.servidor(S.cod) + 1) % Sala.total); conectar(); pintar(); }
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
  function qr() { var q = qrcode(0, 'M'); q.addData(endereco() + '#' + S.cod); q.make(); return '<div class="qr">' + q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) + '</div>'; }
  function celular() {
    if (temCel()) return '<div class="cel"><p><b>Celular do apresentador conectado.</b></p></div>';
    return '<div class="cel">' + qr() + '<p><b>Celular do apresentador</b><br>Aponte a câmera ou use o código ' + S.cod + '. Basta um para todos.</p></div>';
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
    return '<div class="dupla"><section class="regras"><div class="arte">' + ARTE[S.jogo] + '</div><h1>' + j.nome + '</h1><ol>' + j.como.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></section><section class="painel' + (P.falta() ? ' aperta' : '') + '"><h2>Escolha o nível</h2><div class="niveis">' +
      acs.filter(function (x) { return x.a === 'nivel'; }).map(function (x) { return bt(x, '<b>' + x.t + '</b>'); }).join('') + '</div><div class="linha">' + bts(function (x) { return x.a === 'dur' || x.a === 'times'; }) + '</div><div class="linha">' +
      bts(function (x) { return x.a === 'comecar' || x.a === 'voltar'; }) + '</div>' + (P.falta() ? '<div class="cel pede">' + qr() + '<p><b>Conecte o celular do apresentador para começar.</b><br>Só ele vê a palavra. Código ' + S.cod + '</p></div>' : '') + '</section></div>';
  }
  function topo() {
    var g = S.g;
    return '<header><b>' + JOGOS[S.jogo].nome + '</b><span>' + NIVEIS[S.nivel].nome + ' · ' + g.rod + ' de ' + P.total() + '</span><div class="pontos">' + g.pts.map(function (x, i) { return '<span class="t' + i + '">' + TIMES[i] + ' <b>' + x + '</b></span>'; }).join('') + '</div></header>';
  }
  function segredo() { return '<p class="segredo' + (S.g.pal.length > 18 ? ' longo' : '') + '">' + S.g.pal + '</p>'; }
  function exemplos() { return '<div class="ex"><b>' + (S.g.f === 'acabou' ? 'Tempo esgotado! ' : '') + 'Valia, por exemplo:</b><p>' + S.g.ex.map(function (x) { return '<span>' + x + '</span>'; }).join(' ') + '</p></div>'; }
  function partida() {
    var g = S.g, j = S.jogo, m = '', nota = '', pausa = acs.filter(function (x) { return x.c === 'pausa'; }), manda = temCel();
    var rel = g.f === 'acabou' ? '<p class="sub esgotado">' + (j === 'pistas' && g.rev ? 'Quem acertou?' : 'Tempo esgotado!') + '</p>' :
      '<div class="rel' + (g.par ? ' parado' : '') + '"><b id="seg"></b><div class="tempo"><i id="barra"></i></div>' + (manda ? (g.par ? '<span>Pausado</span>' : '') : pausa.map(function (x) { return bt(x); }).join('')) + '</div>';
    if (g.f === 'res') {
      m = '<div class="meio"><h1>' + resultado() + '</h1>' + (j === 'verdade' ? '<p class="sub"><b>' + (g.v ? 'É verdade!' : 'É mentira!') + '</b> ' + g.e + '</p><p class="sub frase">' + g.q + '</p>' : g.rev ? segredo() : P.mostraEx() ? exemplos() : '') + '</div>';
    } else if (j === 'pistas') {
      m = '<ol class="pistas">' + g.p.map(function (x, i) { var v = i < g.n || g.rev; return '<li class="' + (v ? '' : 'oculta') + (i === g.n - 1 && g.f === 'vale' ? ' nova' : '') + '"><b>' + (3 - i) + '</b><span>' + (v ? x : 'Vale ' + (3 - i) + (i === 2 ? ' ponto' : ' pontos')) + '</span></li>'; }).join('') + '</ol>' + (g.rev ? '<h1 class="resposta' + (g.pal.length > 18 ? ' longa' : '') + '">' + g.pal + '</h1>' : '') + rel;
    } else if (j === 'mimica') {
      m = '<div class="lado"><div class="arte">' + ARTE.mimica + '</div><div>' + (g.f === 'chama' ? '<h1>Vez do time ' + TIMES[g.time] + '</h1><p class="sub">Escolham quem vai atuar. O apresentador mostra a palavra no celular só para essa pessoa.</p>' : g.rev ? '<p class="sub">Tempo esgotado! A palavra era:</p>' + segredo() : '<h1>Time ' + TIMES[g.time] + ', adivinhe!</h1><p class="dica"><small>Dica</small>' + g.tipo + '</p>' + rel) + '</div></div>';
    } else if (j === 'verdade') m = '<div class="lado"><div class="arte">' + ARTE.verdade + '</div><div><p class="sub">Time ' + TIMES[g.time] + ', é verdade ou mentira?</p><h1 class="frase">' + g.q + '</h1>' + rel + '</div></div>';
    else {
      m = '<div class="lado letra"><div class="ficha">' + g.letra + '</div><div>' + (g.f === 'acabou' ? '' : '<p class="sub">Grite uma palavra com ' + g.letra + '</p>') + '<h1' + (g.tema.length > 24 ? ' class="frase"' : '') + '>' + g.tema + '</h1>' + (P.mostraEx() ? exemplos() : rel) + '</div></div>';
      nota = 'Quem gritou primeiro?';
    }
    var caiu = P.falta() ? '<b class="nota larga">Celular do apresentador sem contato. Reabra a página nele ou use o código ' + S.cod + '.</b>' : '';
    return topo() + '<main>' + m + '</main><footer>' + (manda ? '<span>O apresentador comanda pelo celular</span>' : caiu || (nota && g.f !== 'res' ? '<b class="nota">' + nota + '</b>' : '')) + (manda || caiu ? '' : bts(function (x) { return x.a !== 'ajuste' && x.c !== 'pausa'; })) + '<i class="vao"></i>' + sai() + '</footer>';
  }
  function fim() {
    var r = S.g.pts.map(function (x, i) { return { i: i, x: x }; }).sort(function (a, b) { return b.x - a.x; }), m = Math.max(1, r[0].x), e = r[1].x === r[0].x;
    return '<main class="final"><h1>' + (e ? 'Deu empate!' : 'Time ' + TIMES[r[0].i] + ' venceu!') + '</h1>' + r.map(function (t) { return '<div class="res"><span>' + TIMES[t.i] + '</span><div><i class="t' + t.i + '" style="width:' + (t.x / m * 100) + '%"></i></div><b>' + t.x + '</b></div>'; }).join('') + '</main><footer>' + bts(function () { return true; }) + '</footer>';
  }
  function andar() {
    var g = S.g, mudo = document.getElementById('mudo'), calado = !(ctx && ctx.state === 'running');
    if (mudo) mudo.style.display = calado ? 'block' : 'none';
    if (S.tela !== 'jogo' || !g || !(g.fim || g.par)) return;
    var r = g.par || Math.max(0, g.fim - Date.now()), e = document.getElementById('seg'), b = document.getElementById('barra'), s = Math.ceil(r / 1000);
    if (b) b.style.width = r / g.dur * 100 + '%';
    if (e) { e.textContent = s; e.className = s <= 5 ? 'fimzinho' : ''; }
    if (s !== seg) { seg = s; if (g.f === 'vale' && !g.par && s <= 10 && s > 0) som(s <= 5 ? 'tique' : 'tic'); }
  }
  function pintar() {
    acs = P.acoes();
    var h = S.tela === 'inicio' ? inicio() : S.tela === 'ajuste' ? ajuste() : S.tela === 'fim' ? fim() : partida();
    if (h === ultimo) return;
    ultimo = h; seg = -1; foco = '';
    var f = document.activeElement, k = f && f.dataset && f.dataset.a ? [f.dataset.a, f.dataset.v] : [], j = S.jogo;
    document.body.className = 'j-' + j + ' t-' + S.tela + ' n' + S.times + (S.g ? ' f-' + S.g.f : '');
    app.innerHTML = h + '<div id="mudo">Som desligado. Aperte qualquer botão do controle para ligar.</div>';
    var bs = [].slice.call(app.querySelectorAll('button'));
    var alvo = S.tela === 'inicio' ? bs.filter(function (b) { return b.dataset.v === j; })[0] : bs.filter(function (b) { return b.dataset.a === k[0] && b.dataset.v === k[1] && k[0] !== 'ajuste' && k[0] !== 'pausar'; })[0] || app.querySelector('.forte') || app.querySelector('footer button:not([data-a=ajuste])');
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
  ligarSom(); conectar(); pintar();
}
