function abrirTV() {
  var app = document.getElementById('app'), S, P, rede, no = false, ctx, ultimo = '', seg = -1, celEm = 0, tinhaCel = false, vistos = {}, caiuEm = Date.now(), foco = '', toca, img = null, pedida = '', falhas = 0, postas = '';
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
  if (!S.nomes) { S.nomes = []; delete S.times; S.tela = 'inicio'; S.g = null; ['foto', 'sumiu'].forEach(function (x) { ['f', 'm', 'd'].forEach(function (n) { delete S.usadas[x + n]; }); }); }
  try { if (!S.nomes.length) { var ns = JSON.parse(localStorage.getItem('algazarra-nomes')); if (Array.isArray(ns)) S.nomes = ns.filter(function (x) { return typeof x === 'string' && x; }).slice(0, MAXIMO); } } catch (e) {}
  if (!Sala.valida(S.cod || '')) S.cod = Sala.nova(Math.floor(Math.random() * Sala.total));
  function temCel() { return no && !!S.apr && Date.now() - celEm < 14000; }
  P = Jogo(S, som, temCel);
  function guardar() { try { localStorage.setItem('algazarra5', JSON.stringify({ em: Date.now(), S: S })); localStorage.setItem('algazarra-nomes', JSON.stringify(S.nomes)); } catch (e) {} }

  // ---------- som (os navegadores só liberam depois do primeiro toque) ----------
  function ligarSom() { if (ctx && ctx.state === 'running') return; var A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (!ctx) ctx = new A(); if (ctx.state === 'suspended') ctx.resume(); }
  // Sem som liberado na TV, quem toca é o celular do apresentador.
  function som(n) {
    if (ctx && ctx.state === 'running') tocar(ctx, n);
    else if (temCel()) rede.enviar(Sala.cel(S.cod, S.apr), { som: n });
  }

  // Música só enquanto se joga: para na pausa, na resposta e quando o tempo acaba.
  function musica() {
    if (!ctx || ctx.state !== 'running') return;
    if (!toca) toca = Musica(ctx);
    var g = S.g, n = '';
    if (S.mus !== false && !document.hidden) {
      if (S.tela !== 'jogo') n = 'menu';
      else if (!g.par && (g.f === 'vale' || g.f === 'decora' || g.f === 'chama')) n = S.jogo;
    }
    toca(n, n && g && g.f === 'vale' && g.fim - Date.now() < 10500, S.tela === 'jogo' ? .32 : .2);
  }

  // ---------- fotos ----------
  function endFoto(u, t) { // u = 'a/a2/Nome.jpg'; t = largura
    if (u.slice(0, 2) === 'd:') return desenho(u); // letras, números, formas e cores
    if (u.charAt(0) === '!') return 'https://upload.wikimedia.org/wikipedia/commons/' + u.slice(1, 6) + encodeURIComponent(u.slice(6)); // foto pequena: usa a original
    var n = u.slice(5), e = encodeURIComponent(n).replace(/%2C/g, ','), fim = /\.svg$/i.test(n) ? '.png' : /\.tiff?$/i.test(n) ? '.jpg' : '';
    return 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + u.slice(0, 5) + e + '/' + (/\.tiff?$/i.test(n) ? 'lossy-page1-' : '') + t + 'px-' + e + fim;
  }
  function baixar(us, t, fim) { // chama fim(true) quando todas chegarem
    var falta = us.length, acabou = false, l = [];
    function f(ok) { if (acabou) return; acabou = true; fim(ok, l); }
    us.forEach(function (u, i) {
      var m = l[i] = new Image(), k = 0;
      m.onload = function () { if (!--falta) f(true); };
      m.onerror = function () { var menor = (t > 500 ? [500, 330] : [120])[k++]; if (menor && u.charAt(0) !== '!') m.src = endFoto(u, menor); else f(false); };
      m.src = endFoto(u, t);
    });
    setTimeout(function () { f(false); }, 12000);
  }
  // Busca a foto da rodada. Se uma falhar, troca por outra; depois de quatro falhas, avisa e continua tentando.
  function buscar() {
    var g = S.g;
    if (S.tela !== 'jogo' || !g || !g.im) { pedida = ''; return; }
    var k = g.rod + g.im; if (k === pedida) return;
    pedida = k; img = null;
    baixar(S.jogo === 'sumiu' ? g.fs : [g.im], S.jogo === 'foto' ? 960 : S.jogo === 'geo' ? 500 : 250, function (ok, l) {
      if (pedida !== k) return;
      if (ok) { falhas = 0; img = l[0]; desenhar(true); if (P.pronta(true)) mudou(); }
      else { falhas++; setTimeout(function () { if (pedida === k) { pedida = ''; if (P.pronta(false)) mudou(); else buscar(); } }, falhas > 3 ? 4000 : 300); if (falhas > 3) mudou(); }
    });
  }
  function pinta(x, w, h, a, b, c, d) { // fundo branco, para imagens com partes transparentes
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); if (c) x.drawImage(img, a, b, c, d, 0, 0, w, h); else x.drawImage(img, 0, 0, w, h);
  }
  var LENTO = { f: .75, m: 1, d: 1.4 }, desenhou = '';
  function desenhar(tudo) { // descobre a foto: em quadradinhos, de perto para longe ou do borrado para o nítido
    var c = document.getElementById('foto'), g = S.g; if (!c || !img || !img.naturalWidth) return;
    var L = img.naturalWidth, A = img.naturalHeight, r = Math.min(960 / L, 600 / A), w = Math.round(L * r), h = Math.round(A * r);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; tudo = true; }
    var rem = parseFloat(document.documentElement.style.fontSize) || 10, q = Math.min(56 / w, (S.nomes.length > 4 ? 32 : 37) / h); c.style.width = w * q + 'rem'; c.style.height = h * q + 'rem';
    var p = Math.pow(P.passou(), LENTO[S.nivel]), x = c.getContext('2d'), i, k;
    if (p >= 1) { if (desenhou !== 'fim' || tudo) { x.imageSmoothingEnabled = true; pinta(x, w, h); desenhou = 'fim'; } return; }
    if (g.modo === 0) {
      var nx = 8, ny = 6, n = nx * ny, ordem = [], sem = g.ord; for (i = 0; i < n; i++) ordem.push(i);
      for (i = n - 1; i > 0; i--) { sem = (sem * 16807) % 2147483647; k = sem % (i + 1); var tr = ordem[i]; ordem[i] = ordem[k]; ordem[k] = tr; }
      k = Math.floor(p * n); if (desenhou === 'q' + k && !tudo) return; desenhou = 'q' + k;
      x.imageSmoothingEnabled = true; pinta(x, w, h);
      for (i = k; i < n; i++) { var cx = ordem[i] % nx, cy = Math.floor(ordem[i] / nx); x.fillStyle = (cx + cy) % 2 ? '#ffd23f' : '#ffe27a'; x.fillRect(Math.floor(cx * w / nx), Math.floor(cy * h / ny), Math.ceil(w / nx) + 1, Math.ceil(h / ny) + 1); }
    } else if (g.modo === 1) {
      var z = Math.pow(12, p - 1), fx = .35 + (g.ord % 7) * .05, fy = .35 + (g.ord % 5) * .07; desenhou = 'z';
      x.imageSmoothingEnabled = true; pinta(x, w, h, (L - L * z) * fx, (A - A * z) * fy, L * z, A * z);
    } else {
      k = Math.round(5 * Math.pow(24, p)); if (desenhou === 'p' + k && !tudo) return; desenhou = 'p' + k;
      var m = document.createElement('canvas'); m.width = k; m.height = Math.max(1, Math.round(k * h / w));
      pinta(m.getContext('2d'), m.width, m.height); x.imageSmoothingEnabled = false; x.drawImage(m, 0, 0, w, h);
    }
  }
  function letras() { // Letras Malucas: com o tempo, até metade das letras vai para o lugar
    var g = S.g, n = g.pal.length, certas = g.rev || g.f === 'res' ? n : Math.min(Math.floor(n / 2), Math.floor(P.passou() * 5)), resto = [], i, h = '';
    for (i = 0; i < n; i++) if (g.ord[i] >= certas) resto.push(g.ord[i]);
    for (i = 0; i < n; i++) h += '<span class="' + (i < certas ? 'certa' : '') + '">' + g.pal.charAt(i < certas ? i : resto[i - certas]).toUpperCase() + '</span>';
    return h;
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
    var g = S.g, j = S.jogo, m = { tela: chave(), jogo: j, t: S.tela === 'nomes' ? 'Quem vai brincar?' : S.tela === 'ajuste' ? JOGOS[j].nome + ': escolha o nível' : S.tela === 'fim' ? 'Fim de jogo' : 'Escolha o jogo', b: P.acoes(), ack: vistos[S.apr] || 0 };
    if (S.tela === 'ajuste' || S.tela === 'nomes') { m.nomes = S.nomes; m.max = MAXIMO; }
    if (S.tela === 'jogo') {
      m.resta = g.par || (g.fim ? Math.max(1, g.fim - Date.now()) : 0); m.par = !!g.par;
      if (g.f === 'res') m.t = resultado();
      else if (j === 'mimica') m.t = g.f === 'chama' ? 'Mostre a palavra só para ' + S.nomes[g.time] : g.f === 'acabou' ? 'Tempo esgotado. Alguém acertou?' : S.nomes[g.time] + ' está atuando';
      else if (j === 'pistas') m.t = g.f === 'acabou' ? 'Alguém acertou?' : 'Pista ' + g.n + ': ' + g.p[g.n - 1];
      else if (j === 'letra') m.t = (g.f === 'acabou' ? 'Tempo esgotado: ' : '') + g.tema + ', com a letra ' + g.letra;
      else if (j === 'quiz') m.t = S.nomes[g.vez] + ': ' + g.q;
      else if (j === 'geo') m.t = g.f === 'carrega' ? 'Buscando a bandeira…' : S.nomes[g.time] + ': ' + g.q;
      else if (GRITA[j]) m.t = g.f === 'carrega' ? 'Buscando a foto…' : g.f === 'decora' ? 'Decorem as fotos (você já pode ver qual vai sumir)' : g.f === 'acabou' ? 'Alguém acertou?' : JOGOS[j].nome;
      else m.t = g.q;
      if (j === 'mimica' || j === 'pistas' || (GRITA[j] && g.f !== 'carrega')) m.seg = g.pal;
      if (j === 'mimica' && g.f !== 'res') m.dica = 'Dica que está na TV: ' + g.tipo;
      if (P.mostraEx()) m.dica = 'Valia, por exemplo: ' + g.ex.join(', ');
    }
    rede.enviar(Sala.cel(S.cod, S.apr), m);
  }
  function resultado() { var g = S.g; return g.ganhou >= 0 ? (g.vale === 1 ? '1 ponto' : g.vale + ' pontos') + ' para ' + S.nomes[g.ganhou] + (S.jogo === 'mimica' ? ' e ' + S.nomes[g.time] : '') + '!' : S.jogo === 'geo' ? 'Não foi dessa vez!' : S.jogo === 'quiz' ? 'Ninguém acertou!' : S.jogo === 'verdade' ? S.nomes[g.time] + ' errou!' : 'Ninguém pontuou'; }
  function mudou() { guardar(); pintar(); espalhar(); }
  function agir(a, v) { ligarSom(); if (P.agir(a, v)) mudou(); }
  setInterval(function () {
    var t = Date.now(), c = temCel();
    if (no) caiuEm = t;
    else if (t - caiuEm > 9000 && !S.apr) { caiuEm = t; rede.fechar(); S.cod = Sala.nova((Sala.servidor(S.cod) + 1) % Sala.total); conectar(); pintar(); }
    if (P.tique()) mudou();
    else if (c !== tinhaCel) { tinhaCel = c; mudou(); }
    andar(); musica();
  }, 100);
  setInterval(function () { if (temCel()) espalhar(); }, 3000);

  // ---------- telas ----------
  var acs;
  function bt(x, dentro) { return '<button data-a="' + x.a + '" data-v="' + esc(x.v) + '" class="' + x.c + '">' + (dentro || esc(x.t)) + '</button>'; }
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
    var j = JOGOS[S.jogo], resp = GRITA[S.jogo] && !temCel();
    return '<div class="dupla"><section class="regras"><div class="arte">' + ARTE[S.jogo] + '</div><h1>' + j.nome + '</h1><ol>' + j.como.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></section><section class="painel' + (P.falta() || resp ? ' aperta' : '') + '"><h2>Escolha o nível</h2><div class="niveis">' +
      acs.filter(function (x) { return x.a === 'nivel'; }).map(function (x) { return bt(x, '<b>' + x.t + '</b>'); }).join('') + '</div><div class="linha">' + bts(function (x) { return x.a === 'dur' || (x.a === 'nomes' && S.nomes.length > 1) || x.a === 'mus'; }) + '</div><div class="linha">' +
      bts(function (x) { return x.a === 'comecar' || x.a === 'voltar' || (x.a === 'nomes' && S.nomes.length < 2); }) + '</div>' + (P.falta() ? '<div class="cel pede">' + qr() + '<p><b>Conecte o celular do apresentador para começar.</b><br>Só ele vê a palavra. Código ' + S.cod + '</p></div>' : resp ? '<div class="cel pede">' + qr() + '<p><b>Quem controla pode ver a resposta antes.</b><br>Aponte a câmera do celular. Código ' + S.cod + '</p></div>' : '') + '</section></div>';
  }
  // Tela dos nomes: teclado que funciona com as setas do controle; quem tem teclado de verdade pode digitar direto.
  var digitado = '', aviso = '';
  function nomes() {
    var cheio = S.nomes.length >= MAXIMO;
    return '<div class="dupla nomes"><section class="quem-vai"><h1>Quem vai brincar?</h1>' + (S.nomes.length ? '<div class="lista">' + acs.filter(function (x) { return x.a === 'tirar'; }).map(function (x) { return bt({ a: x.a, v: x.v, c: 't' + x.v }, esc(S.nomes[+x.v]) + ' <small>tirar</small>'); }).join('') + '</div>' : '<p class="sub">Coloque pelo menos 2 nomes.</p>') +
      (temCel() ? '<p class="sub">Dá para digitar os nomes no celular também.</p>' : '<div class="cel">' + qr() + '<p><b>Mais fácil: digite pelo celular</b><br>Aponte a câmera ou use o código ' + S.cod + '.</p></div>') + '</section><section class="painel">' +
      (cheio ? '<h2>Já são ' + MAXIMO + ' participantes, o máximo.</h2>' : '<input id="nome" maxlength="12" placeholder="Nome" aria-label="Nome do participante" autocomplete="off" spellcheck="false"><p id="aviso"></p><div class="teclas">' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZÃÁÂÉÊÍÓÔÇ'.split('').map(function (l) { return '<button data-k="' + l + '">' + l + '</button>'; }).join('') + '<button data-k=" " class="meia">Espaço</button><button data-k="<" class="meia">Apagar</button></div>') +
      '<div class="linha">' + (cheio ? '' : '<button data-k="ok" class="soma">Adicionar</button>') + bts(function (x) { return x.a === 'pronto'; }) + '</div></section></div>';
  }
  function tecla(k) {
    var e = document.getElementById('nome'); if (!e) return;
    aviso = '';
    if (k === 'ok') {
      var v = e.value; if (!v.replace(/\s/g, '')) aviso = 'Escreva um nome primeiro.';
      else { digitado = ''; if (P.agir('add', v)) { ligarSom(); som('pista'); mudou(); return; } digitado = v; aviso = 'Esse nome já está na lista.'; }
    } else if (k === '<') e.value = e.value.slice(0, -1);
    else if (e.value.length < 12) e.value += e.value && e.value.slice(-1) !== ' ' ? k.toLowerCase() : k;
    digitado = e.value; document.getElementById('aviso').textContent = aviso;
  }
  function topo() {
    var g = S.g;
    return '<header><b>' + JOGOS[S.jogo].nome + '</b><span>' + NIVEIS[S.nivel].nome + ' · ' + g.rod + ' de ' + P.total() + '</span><div class="pontos">' + g.pts.map(function (x, i) { return '<span class="t' + i + '">' + '<u>' + esc(S.nomes[i]) + '</u> <b>' + x + '</b></span>'; }).join('') + '</div></header>';
  }
  function segredo() { return '<p class="segredo' + (S.g.pal.length > 18 ? ' longo' : '') + '">' + esc(S.g.pal) + '</p>'; }
  function exemplos() { return '<div class="ex"><b>' + (S.g.f === 'acabou' ? 'Tempo esgotado! ' : '') + 'Valia, por exemplo:</b><p>' + S.g.ex.map(function (x) { return '<span>' + x + '</span>'; }).join(' ') + '</p></div>'; }
  function alternativas(fim) { // Quiz: no controle da TV são botões; com o celular ligado, só aparecem
    var g = S.g;
    return '<div class="ops' + (g.op.some(function (x) { return x.length > 34; }) ? ' longas' : '') + (g.op.length === 3 ? ' tres' : '') + '">' + g.op.map(function (x, i) {
      var c = fim ? (i === g.ok ? 'boa' : g.fora.indexOf(i) >= 0 ? 'ruim' : 'apaga') : g.fora.indexOf(i) >= 0 ? 'ruim' : '', d = '<b>' + 'ABCD'.charAt(i) + '</b><span>' + esc(x) + '</span>';
      return fim || c || temCel() ? '<div class="op o' + i + ' ' + c + '">' + d + '</div>' : bt({ a: 'resp', v: String(i), c: 'op o' + i }, d);
    }).join('') + '</div>';
  }
  function foto(u, t) { return '<i style="background-image:url(&quot;' + endFoto(u, t || 250).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + '&quot;)"></i>'; }
  function partida() {
    var g = S.g, j = S.jogo, m = '', nota = '', pausa = acs.filter(function (x) { return x.c === 'pausa'; }), manda = temCel();
    var rel = g.f === 'acabou' ? '<p class="sub esgotado">' + (j === 'pistas' && g.rev ? 'Quem acertou?' : 'Tempo esgotado!') + '</p>' :
      '<div class="rel' + (g.par ? ' parado' : '') + '"><b id="seg"></b><div class="tempo"><i id="barra"></i></div>' + (manda ? (g.par ? '<span>Pausado</span>' : '') : pausa.map(function (x) { return bt(x); }).join('')) + '</div>';
    if (GRITA[j]) {
      var lado = g.f === 'carrega' ? '<p class="sub">' + (falhas > 3 ? 'Não consegui buscar as fotos. Confira a internet da TV. Tentando de novo…' : 'Buscando a foto…') + '</p>' : '', visto = g.f === 'res' || g.rev;
      if (g.f === 'res') lado = '<h2>' + esc(resultado()) + '</h2>';
      else if (g.rev) lado = '<h2>Quem acertou?</h2>';
      else if (g.f === 'acabou') lado = '<p class="sub esgotado">Tempo esgotado!</p>';
      if (j === 'maluca') m = '<div class="meio"><p class="dica"><small>Dica</small>' + esc(g.tipo) + '</p><div class="letras' + (g.pal.length > 8 ? ' muitas' : '') + '" id="letras">' + letras() + '</div>' + (lado || rel) + '</div>';
      else if (j === 'foto') m = '<div class="foto"><div class="tela"><canvas id="foto" width="8" height="5"></canvas></div><div class="ao">' + (visto ? '<p class="nome' + (g.pal.length > 14 ? ' longo' : '') + '">' + esc(g.pal) + '</p>' : g.f === 'vale' ? '<h2>O que é?</h2>' + (S.nivel === 'f' ? '<p class="sub">Dica: ' + esc(g.tipo.toLowerCase()) + '</p>' : '') + '<p class="vale" id="vale"></p>' : '') + (lado || rel) + (visto ? '<small' + (g.im && g.im.slice(0, 2) === 'd:' ? ' hidden' : '') + '>Foto: Wikimedia Commons. Autores em creditos.html</small>' : '') + '</div></div>';
      else m = visto ? '<div class="foto"><div class="tela">' + foto(g.im) + '</div><div class="ao"><p class="sub">Sumiu:</p><p class="nome' + (g.pal.length > 14 ? ' longo' : '') + '">' + esc(g.pal) + '</p>' + lado + '<small' + (g.im && g.im.slice(0, 2) === 'd:' ? ' hidden' : '') + '>Foto: Wikimedia Commons. Autores em creditos.html</small></div></div>' :
        g.f === 'carrega' ? '<div class="meio">' + lado + '</div>' : '<h2 class="ordem">' + (g.f === 'decora' ? 'Decorem ' + GRUPOS[g.gr][1] + '!' : GRUPOS[g.gr][2] + ' sumiu?') + '</h2><div class="grade g' + g.fs.length + '">' + g.fs.map(function (u) { return '<div>' + (g.f !== 'decora' && u === g.im ? '' : foto(u) + '<b' + (g.nm[u].length > 15 ? ' class="mini"' : '') + '>' + esc(g.nm[u]) + '</b>') + '</div>'; }).filter(function (x) { return x !== '<div></div>'; }).join('') + '</div>' + (lado || rel);
    } else if (j === 'geo') {
      if (g.f === 'carrega') m = '<div class="meio"><p class="sub">' + (falhas > 3 ? 'Não consegui buscar a bandeira. Confira a internet da TV. Tentando de novo…' : 'Buscando a bandeira…') + '</p></div>';
      else {
        var soma = g.fez.reduce(function (a, b) { return a + b; }, 0);
        m = '<ol class="trilha">' + ['Continente', 'País', 'Capital', 'Curiosidade'].map(function (x, i) { var f = g.fez[i]; return '<li class="' + (f === undefined ? (i === g.n - 1 ? 'agora' : '') : f ? 'fez' : 'nao') + '">' + x + ' <b>' + (f === undefined ? i + 1 : f ? '+' + f : '0') + '</b></li>'; }).join('') + '</ol><div class="mundo"><div class="pano">' + foto(g.im, 500) + '</div><div><p class="sub">' + (g.f === 'res' ? '<b class="vale">' + esc(resultado()) + '</b>' : esc(S.nomes[g.time]) + ', é com você!') + '</p><h1 class="frase' + (g.q.length > 48 ? ' miuda' : '') + '">' + esc(g.q) + '</h1></div></div>' + alternativas(g.f === 'res') + (g.f === 'res' ? '<p class="sub curio">' + esc((g.k ? g.k + ' ' : '') + (g.n === 4 ? S.nomes[g.time] + ' fez ' + soma + ' de 10 pontos com esta bandeira.' : '')) + '</p>' : rel);
      }
    } else if (j === 'quiz') {
      m = '<p class="sub">' + (g.f === 'res' ? '<b class="vale">' + esc(resultado()) + '</b>' : '<b class="vale">' + (g.n === 1 ? 'Vale 2 pontos' : 'Vale 1 ponto') + '</b> ' + (g.n === 1 ? esc(S.nomes[g.vez]) + ', é com você!' : esc(S.nomes[g.vez]) + ', roube a pergunta!')) + '</p><h1 class="frase' + (g.q.length > 75 ? ' miuda' : '') + '">' + esc(g.q) + '</h1>' + alternativas(g.f === 'res') + (g.f === 'res' ? '<p class="sub curio">' + esc(g.k || '') + '</p>' : rel);
    } else if (g.f === 'res') {
      m = '<div class="meio"><h1>' + esc(resultado()) + '</h1>' + (j === 'verdade' ? '<p class="sub"><b>' + (g.v ? 'É verdade!' : 'É mentira!') + '</b> ' + g.e + '</p><p class="sub frase">' + g.q + '</p>' : g.rev ? segredo() : P.mostraEx() ? exemplos() : '') + '</div>';
    } else if (j === 'pistas') {
      m = '<ol class="pistas">' + g.p.map(function (x, i) { var v = i < g.n || g.rev; return '<li class="' + (v ? '' : 'oculta') + (i === g.n - 1 && g.f === 'vale' ? ' nova' : '') + '"><b>' + (3 - i) + '</b><span>' + (v ? x : 'Vale ' + (3 - i) + (i === 2 ? ' ponto' : ' pontos')) + '</span></li>'; }).join('') + '</ol>' + (g.rev ? '<h1 class="resposta' + (g.pal.length > 18 ? ' longa' : '') + '">' + g.pal + '</h1>' : '') + rel;
    } else if (j === 'mimica') {
      m = '<div class="lado"><div class="arte">' + ARTE.mimica + '</div><div>' + (g.f === 'chama' ? '<h1>Vez de ' + esc(S.nomes[g.time]) + '</h1><p class="sub">O apresentador mostra a palavra no celular só para ' + esc(S.nomes[g.time]) + ', que faz a mímica para os outros.</p>' : g.rev ? '<p class="sub">Tempo esgotado! A palavra era:</p>' + segredo() : '<h1 class="quem">Adivinhem a mímica de ' + esc(S.nomes[g.time]) + '!</h1><p class="dica"><small>Dica</small>' + g.tipo + '</p>' + rel) + '</div></div>';
    } else if (j === 'verdade') m = '<div class="lado"><div class="arte">' + ARTE.verdade + '</div><div><p class="sub">' + esc(S.nomes[g.time]) + ', é verdade ou mentira?</p><h1 class="frase">' + g.q + '</h1>' + rel + '</div></div>';
    else {
      m = '<div class="lado letra"><div class="ficha">' + g.letra + '</div><div>' + (g.f === 'acabou' ? '' : '<p class="sub">Diga bem alto:</p>') + '<h1' + (g.tema.length > 24 ? ' class="frase"' : '') + '>' + g.tema + '</h1>' + (P.mostraEx() ? '' : '<p class="sub com">que comece com a letra <b>' + g.letra + '</b></p>') + (P.mostraEx() ? exemplos() : rel) + '</div></div>';
      nota = 'Quem gritou primeiro?';
    }
    var caiu = P.falta() ? '<b class="nota larga">Celular do apresentador sem contato. Reabra a página nele ou use o código ' + S.cod + '.</b>' : '';
    return topo() + '<main>' + m + '</main><footer>' + (manda ? '<span>O apresentador comanda pelo celular</span>' : caiu || (nota && g.f !== 'res' ? '<b class="nota">' + nota + '</b>' : '')) + (manda || caiu ? '' : bts(function (x) { return x.a !== 'ajuste' && x.c !== 'pausa' && x.a !== 'resp'; })) + '<i class="vao"></i>' + sai() + '</footer>';
  }
  function fim() {
    var r = S.g.pts.map(function (x, i) { return { i: i, x: x }; }).sort(function (a, b) { return b.x - a.x; }), m = Math.max(1, r[0].x), e = r[1].x === r[0].x;
    return '<main class="final"><h1>' + (e ? 'Deu empate!' : esc(S.nomes[r[0].i]) + ' venceu!') + '</h1>' + r.map(function (t) { return '<div class="res"><span>' + esc(S.nomes[t.i]) + '</span><div><i class="t' + t.i + '" style="width:' + (t.x / m * 100) + '%"></i></div><b>' + t.x + '</b></div>'; }).join('') + '</main><footer>' + bts(function () { return true; }) + '</footer>';
  }
  function andar() {
    var g = S.g, mudo = document.getElementById('mudo'), calado = !(ctx && ctx.state === 'running');
    if (mudo) mudo.style.display = calado ? 'block' : 'none';
    if (S.tela === 'jogo' && S.jogo === 'foto') desenhar();
    if (S.tela !== 'jogo' || !g || !(g.fim || g.par)) return;
    var va = document.getElementById('vale'), le = document.getElementById('letras'), t;
    if (va) { t = P.valor() === 1 ? 'Vale 1 ponto' : 'Vale ' + P.valor() + ' pontos'; if (va.textContent !== t) va.textContent = t; }
    if (le) { t = letras(); if (t !== postas) { postas = t; le.innerHTML = t; } }
    var r = g.par || Math.max(0, g.fim - Date.now()), e = document.getElementById('seg'), b = document.getElementById('barra'), s = Math.ceil(r / 1000);
    if (b) b.style.width = r / g.dur * 100 + '%';
    if (e) { e.textContent = s; e.className = s <= 5 ? 'fimzinho' : ''; }
    if (s !== seg) { seg = s; if (g.f === 'vale' && !g.par && s <= 10 && s > 0) som(s <= 5 ? 'tique' : 'tic'); }
  }
  function pintar() {
    acs = P.acoes();
    var h = S.tela === 'inicio' ? inicio() : S.tela === 'ajuste' ? ajuste() : S.tela === 'nomes' ? nomes() : S.tela === 'fim' ? fim() : partida();
    buscar();
    if (h === ultimo) return;
    ultimo = h; seg = -1; foco = ''; postas = '';
    var f = document.activeElement, k = f && f.dataset && f.dataset.a ? [f.dataset.a, f.dataset.v] : [], j = S.jogo;
    document.body.className = 'j-' + j + ' t-' + S.tela + ' n' + S.nomes.length + (S.nomes.length > 4 ? ' muitos' : '') + (S.g ? ' f-' + S.g.f : '');
    app.innerHTML = h + '<div id="mudo">Som desligado. Aperte qualquer botão do controle para ligar.</div>';
    var campo = document.getElementById('nome'), tk = f && f.dataset ? f.dataset.k : '', noCampo = f && f.id === 'nome';
    if (campo) campo.value = digitado;
    var bs = [].slice.call(app.querySelectorAll('button'));
    var alvo = S.tela === 'nomes' && campo ? (noCampo ? campo : bs.filter(function (b) { return b.dataset.k === (tk && tk !== 'ok' ? tk : 'A'); })[0]) : S.tela === 'inicio' ? bs.filter(function (b) { return b.dataset.v === j; })[0] : bs.filter(function (b) { return b.dataset.a === k[0] && b.dataset.v === k[1] && k[0] !== 'ajuste' && k[0] !== 'pausar'; })[0] || app.querySelector('button.op') || app.querySelector('.forte') || app.querySelector('footer button:not([data-a=ajuste])');
    mostra(j); if (alvo) alvo.focus({ preventScroll: true });
    if (j === 'foto') desenhar(true);
    andar();
    if (S.tela !== 'inicio' && !(history.state && history.state.dentro)) try { history.pushState({ dentro: 1 }, ''); } catch (e) {}
  }

  app.addEventListener('click', function (e) { var t = e.target.closest('[data-k]'); if (t) { ligarSom(); tecla(t.dataset.k); return; } var b = e.target.closest('[data-a]'); if (b) agir(b.dataset.a, b.dataset.v); });
  function destaque(e) { var b = e.target.closest && e.target.closest('[data-a=jogo]'); if (b) mostra(b.dataset.v); }
  app.addEventListener('focusin', destaque); app.addEventListener('mouseover', destaque);
  addEventListener('popstate', function () { agir('atras'); });
  addEventListener('keydown', function (e) {
    ligarSom();
    var campo = document.getElementById('nome'), nele = campo && document.activeElement === campo;
    if (campo) {
      if (nele && e.keyCode === 13) { e.preventDefault(); tecla('ok'); return; }
      if (nele && (e.keyCode === 37 || e.keyCode === 39)) return;
      if (!nele && !e.ctrlKey && !e.metaKey && !e.altKey && ((e.key && e.key.length === 1 && e.key !== ' ') || e.keyCode === 8 || e.key === 'Dead')) campo.focus();
    }
    if (e.keyCode === 461 || e.keyCode === 10009 || e.keyCode === 27) { if (S.tela !== 'inicio') { e.preventDefault(); agir('atras'); } return; }
    var d = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] }[e.keyCode]; if (!d) return;
    e.preventDefault();
    var bs = [].slice.call(app.querySelectorAll('button')), at = document.activeElement, melhor, m = 1e9;
    if (bs.indexOf(at) < 0 && !nele) return bs[0] && bs[0].focus();
    var r = at.getBoundingClientRect();
    bs.forEach(function (b) { // botão mais próximo na direção da seta
      if (b === at) return;
      var q = b.getBoundingClientRect(), x = (q.left + q.right - r.left - r.right) / 2, y = (q.top + q.bottom - r.top - r.bottom) / 2, f = x * d[0] + y * d[1], l = Math.abs(x * d[1]) + Math.abs(y * d[0]);
      if (d[0] && l > r.height / 2) return;
      if (f > 8 && f + l < m) { m = f + l; melhor = b; }
    });
    if (melhor) melhor.focus();
  });
  app.addEventListener('input', function (e) { if (e.target.id === 'nome') digitado = e.target.value; });
  addEventListener('pointerdown', ligarSom);
  ligarSom(); conectar(); pintar();
}
