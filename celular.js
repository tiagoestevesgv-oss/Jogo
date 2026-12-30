function abrirCelular(cod) {
  var app = document.getElementById('app'), rede, no = false, V, em = 0, ultimo = '', pend, seq = 0, trava;
  document.documentElement.className = 'cel';
  function ler(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function por(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var j = /[?&]j=(\w+)/.exec(location.search), sufixo = j ? '-' + j[1] : ''; // ?j=2 simula outro jogador no mesmo navegador
  var id = ler('algazarra-id' + sufixo), nome = ler('algazarra-nome' + sufixo);
  if (!/^[a-z0-9]{6,20}$/.test(id)) { id = (Math.random().toString(36) + 'abcdef').slice(2, 14); por('algazarra-id' + sufixo, id); }

  function entrada(erro) {
    if (rede) { rede.fechar(); rede = null; }
    V = null; ultimo = ''; document.body.className = 'fase-sala';
    app.innerHTML = bandeirinhas() + '<main class="entrada"><h1>Algazarra</h1><form><label for="cod">Código que está na TV</label><input id="cod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(cod) + '">' +
      '<label for="nome">Seu nome</label><input id="nome" maxlength="12" autocomplete="nickname" value="' + esc(nome) + '"><p class="erro" role="alert">' + (erro || '') + '</p><button class="grande">Entrar</button></form>' +
      '<p>Ainda não abriu na TV? Entre em <b>' + esc(location.href.split(/[?#]/)[0].replace(/^https?:\/\//, '').replace(/index\.html$/, '').replace(/\/$/, '')) + '</b> pelo navegador dela.</p><button data-a="virartv" class="leve">Usar esta tela como TV</button></main>';
    document.getElementById(cod ? 'nome' : 'cod').focus();
  }
  function erro(t) { app.querySelector('.erro').textContent = t; }
  app.addEventListener('submit', function (e) {
    e.preventDefault();
    var c = document.getElementById('cod').value.trim().toUpperCase(), n = document.getElementById('nome').value.trim();
    if (!Sala.valida(c)) return erro('O código tem 5 letras, sem I nem O.');
    if (!n) return erro('Escreva seu nome para a turma saber quem é.');
    cod = c; nome = n; por('algazarra-nome' + sufixo, n); ligar();
  });

  function ligar() {
    ultimo = ''; V = null; app.innerHTML = '<main class="espera"><h2>Entrando na sala ' + cod + '…</h2></main>';
    try { history.replaceState(null, '', location.pathname + location.search + '#' + cod); } catch (e) {}
    var r = rede = Rede(Sala.servidor(cod), Sala.cel(cod, id), function (m) { if (r === rede) receber(m); }, function (x) { if (r === rede) { no = x; if (x) oi(); pintar(); } });
    setTimeout(function () { if (r === rede && !V) entrada('Não achei a sala ' + cod + '. Confira o código na TV.'); }, 14000);
    acesa();
  }
  function oi() { rede.enviar(Sala.tv(cod), { id: id, n: nome, oi: 1 }); }
  function receber(m) {
    if (m.cheia) return entrada('A sala está cheia (16 pessoas).');
    em = Date.now(); if (pend && m.ack >= pend.s) pend = null;
    var antes = V; V = m;
    if (navigator.vibrate && m.sou && (!antes || !antes.sou) && m.f !== 'livre') navigator.vibrate(200);
    pintar();
  }
  // Cada toque é reenviado até a TV confirmar que recebeu.
  function agir(a, v) {
    if (pend) return;
    seq = Math.max(seq + 1, Date.now()); pend = { id: id, n: nome, s: seq, a: a, v: v, em: Date.now() };
    rede.enviar(Sala.tv(cod), pend);
  }
  setInterval(function () {
    if (!rede) return;
    if (pend) { if (Date.now() - pend.em > 5000) pend = null; else rede.enviar(Sala.tv(cod), pend); }
  }, 700);
  setInterval(function () { if (rede) { oi(); pintar(); } }, 4000);
  setInterval(relogio, 200);
  function acesa() { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(function (t) { trava = t; }, function () {}); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && rede) { rede.acordar(); oi(); acesa(); } });

  function resta(k) { return Math.max(0, (V[k] || 0) - (Date.now() - em)); }
  function relogio() {
    if (!V || V.fase !== 'jogo') return;
    var s = document.getElementById('seg'), b = document.getElementById('barra'), w = document.getElementById('esp');
    if (s) s.textContent = Math.ceil(resta('resta') / 1000);
    if (b) b.style.width = resta('resta') / V.dur * 100 + '%';
    if (w) { var e = Math.ceil(resta('espera') / 1000); w.textContent = e ? 'Espere ' + e + ' s' : 'Toque só quando já tiver a palavra'; app.querySelector('.minhas').classList.toggle('presa', e > 0); }
  }
  function botao(a, t, cls, v) { return '<button data-a="' + a + '"' + (v !== undefined ? ' data-v="' + esc(v) + '"' : '') + ' class="' + (cls || '') + '">' + t + '</button>'; }

  function sala() {
    var c = V.chefe, nomes = { cartas: 'Cartas', rodadas: 'Rodadas', tempo: 'Segundos', times: 'Times' };
    return '<h2>' + JOGOS[V.jogo].nome + '</h2><div class="arte">' + ARTE[V.jogo] + '</div><ol class="regras">' + JOGOS[V.jogo].como.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
      (V.times ? botao('trocar', 'Você está no time <b>' + TIMES[V.eu.t] + '</b>. Trocar', 'leve') : '') +
      (c ? '<div class="acoes">' + Object.keys(JOGOS).filter(function (k) { return k !== V.jogo; }).map(function (k) { return botao('jogo', JOGOS[k].nome, 'leve', k); }).join('') + Object.keys(V.cfg).map(function (k) { return botao('cfg', nomes[k] + ': <b>' + V.cfg[k] + '</b>', 'leve', k); }).join('') + (V.times ? botao('sortear', 'Sortear times', 'leve') : '') + '</div>' +
        '<div class="pe">' + botao('comecar', V.falta || 'Começar', 'grande' + (V.falta ? ' ainda' : '')) + '</div>' : '<p class="aviso">' + (V.falta || esc(V.nomeChefe) + ' começa o jogo') + '</p>');
  }
  function letra() {
    if (V.f === 'livre') return '<h2>' + esc(V.cat) + '</h2><div class="trilho"><i id="barra"></i></div><div class="minhas">' + V.mao.map(function (l) { return botao('letra', l, 'carta', l); }).join('') + '</div><p id="esp" class="aviso"></p>';
    var t = '<p class="aviso">' + esc(V.cat) + '</p><div class="carta gig">' + esc(V.letra) + '</div>';
    if (V.f === 'res') return t + '<h2>' + (V.valeu ? 'Valeu!' : 'Não valeu!') + '</h2><p class="aviso">' + (V.sou ? (V.valeu ? 'Uma carta a menos.' : 'Você pegou mais uma carta.') : esc(V.quem.n) + ' tem uma carta ' + (V.valeu ? 'a menos.' : 'a mais.')) + '</p>';
    if (V.sou) return t + (V.f === 'grito' ? '<h2>Grite agora!</h2><div id="seg" class="seg"></div>' : '<h2>A turma está votando</h2>');
    if (V.voto !== undefined) return t + '<h2>Voto dado</h2><p class="aviso">Esperando os outros.</p>';
    return t + '<h2>A palavra de ' + esc(V.quem.n) + ' vale?</h2><div class="pe dois">' + botao('voto', 'Não vale', 'nao', '') + botao('voto', 'Vale', 'sim', 1) + '</div>';
  }
  function times() {
    var meu = V.eu.t === V.time, h = '<p class="aviso">Rodada ' + V.rod + ' de ' + V.rods + ' · ' + V.pts.map(function (x, i) { return TIMES[i] + ' ' + x; }).join(' · ') + '</p>';
    if (V.f === 'pronto') return h + (V.sou ? '<h2>É a sua vez</h2><div class="arte">' + ARTE[V.jogo] + '</div><p class="aviso">Esconda a tela do seu time. O tempo corre quando você tocar.</p><div class="pe">' + botao('pronto', 'Começar', 'grande') + '</div>' : '<h2>Vez de ' + esc(V.quem.n) + '</h2><p class="aviso">' + (meu ? 'É o seu time! Preparem-se para adivinhar.' : 'O time ' + TIMES[V.time] + ' vai jogar.') + '</p>');
    if (V.f === 'placar') return h + '<h2>' + (V.jogo === 'mimica' ? 'Tempo!' : V.salvo ? 'Ufa! Ninguém perdeu' : 'BUM! Time ' + TIMES[V.time] + ' perde 10') + '</h2>' + contesta();
    h += '<div id="seg" class="seg"></div>';
    if (V.sou) return h + '<div class="papel"><small>' + esc(V.pcat) + '</small><b>' + esc(V.pal) + '</b></div><p class="aviso">' + (V.jogo === 'mimica' ? 'Sem falar e sem fazer som.' : 'Não diga a palavra nem parte dela.') + '</p><div class="pe dois">' + botao('pular', 'Pular −2', 'nao', V.pal) + botao('certo', 'Acertou +10', 'sim', V.pal) + '</div>';
    if (meu) return h + '<h2>Adivinhe em voz alta!</h2><p class="aviso">' + esc(V.quem.n) + (V.jogo === 'mimica' ? ' está atuando.' : ' está dando as dicas.') + '</p>';
    return h + '<h2>Psiu, não ajude</h2><div class="papel espia" tabindex="0"><small>Segure para espiar</small><b>' + esc(V.pal) + '</b></div>' + contesta();
  }
  function contesta() { return V.cont ? '<div class="pe">' + botao('contestar', 'Contestar “' + esc(V.cont) + '”', 'nao', V.cont) + '</div>' : ''; }
  function fim() {
    return '<h2>' + (V.rank[1] && V.rank[1].v === V.rank[0].v ? 'Empate!' : esc(V.rank[0].n) + ' venceu!') + '</h2><ol class="rank">' + V.rank.map(function (x) { return '<li><span>' + esc(x.n) + '</span><b>' + x.v + '</b></li>'; }).join('') + '</ol>' +
      (V.chefe ? '<div class="pe">' + botao('comecar', 'Jogar de novo', 'grande') + botao('sala', 'Trocar de jogo', 'leve') + '</div>' : '');
  }
  function pintar() {
    if (!V || !rede) return;
    var h = '<header>' + bola(V.eu) + '<b>' + esc(V.eu.n) + '</b>' + (V.fase === 'jogo' && V.chefe ? botao('pularvez', V.jogo === 'letra' ? 'Trocar' : 'Pular vez', 'mini') + botao('sala', 'Encerrar', 'mini') : botao('sair', 'Sair', 'mini')) + '</header>' +
      (!no || Date.now() - em > 11000 ? '<div class="caiu">Sem contato com a TV, tentando de novo…</div>' : '') +
      '<main>' + (V.fase === 'sala' ? sala() : V.fase === 'fim' ? fim() : V.jogo === 'letra' ? letra() : times()) + '</main>';
    if (h !== ultimo) { ultimo = h; document.body.className = 'fase-' + V.fase + ' g-' + V.jogo + (V.sou ? ' sou' : ''); app.innerHTML = h; }
    relogio();
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.dataset.a;
    if (a === 'virartv') { location.hash = 'TV'; return; }
    if (a === 'sair') { rede.enviar(Sala.tv(cod), { id: id, a: 'sair' }); return entrada(); }
    b.classList.add('foi'); setTimeout(function () { b.classList.remove('foi'); }, 1500);
    agir(a, b.dataset.v);
  });
  app.addEventListener('contextmenu', function (e) { if (e.target.closest('.espia')) e.preventDefault(); });
  if (cod && nome) ligar(); else entrada();
}
