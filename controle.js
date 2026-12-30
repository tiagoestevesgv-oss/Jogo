// Celular do apresentador: comanda a TV e guarda a palavra secreta.
function abrirControle(cod) {
  var app = document.getElementById('app'), rede, V, em = 0, ultimo = '', pend, seq = 0, ctx, id = '', some;
  try { id = localStorage.getItem('algazarra-apr') || ''; } catch (e) {}
  if (!/^[a-z0-9]{6,20}$/.test(id)) { id = (Math.random().toString(36) + 'abcdefgh').slice(2, 14); try { localStorage.setItem('algazarra-apr', id); } catch (e) {} }
  document.documentElement.className = 'mao'; document.body.className = 'j-pistas';
  function entrada(erro) {
    if (rede) { rede.fechar(); rede = null; } V = null; ultimo = '';
    app.innerHTML = '<main class="entrada"><p class="marca">Algazarra</p><form><label for="cod">Código que está na TV</label><input id="cod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(cod) + '"><p class="erro" role="alert">' + (erro || '') + '</p><button class="forte">Ser o apresentador</button></form><p>Sem TV por perto?</p><button data-a="aqui" class="leve">Usar esta tela como TV</button><p><a href="creditos.html">Autores das fotos</a></p></main>';
  }
  function ligar() {
    app.innerHTML = '<main class="entrada"><h1>Conectando à TV…</h1></main>';
    try { history.replaceState(null, '', location.pathname + '#' + cod); } catch (e) {}
    var r = rede = Rede(Sala.servidor(cod), Sala.cel(cod, id), function (m) {
      if (r !== rede) return;
      if (m.som) { if (ctx) tocar(ctx, m.som); return; }
      if (m.ocupado) { V = { ocupado: 1 }; pend = null; em = Date.now(); return pintar(); }
      if (!Array.isArray(m.b)) return;
      V = m; em = Date.now(); if (pend && m.ack >= pend.s) pend = null; pintar();
    }, function (x) { if (r === rede) { if (x) oi(); pintar(); } });
    setTimeout(function () { if (r === rede && !V) entrada('Não achei a TV ' + cod + '. Confira o código na tela inicial.'); }, 14000);
    acesa();
  }
  function acesa() { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(null, function () {}); }
  function oi() { if (!(V && V.ocupado)) rede.enviar(Sala.tv(cod), { id: id, oi: 1 }); }
  function pintar() {
    if (!V || !rede) return;
    var h;
    if (V.ocupado) h = '<main class="entrada"><h1>Já existe um apresentador</h1><p>Só um celular por vez vê as respostas.</p><button data-a="assumir" class="forte">Assumir no lugar dele</button></main>';
    else h = '<main>' + (Date.now() - em > 11000 ? '<p class="caiu">Sem contato com a TV, tentando de novo…</p>' : '') + (V.resta ? '<p class="conta"><b id="seg"></b>' + (V.par ? ' pausado' : ' segundos') + '</p>' : '') + '<h1>' + esc(V.t) + '</h1>' + (V.dica ? '<p class="dica">' + esc(V.dica) + '</p>' : '') +
      (V.nomes ? '<form class="add">' + (V.nomes.length ? '<p>' + V.nomes.map(function (x, i) { return '<span class="t' + i + '">' + esc(x) + '</span>'; }).join(' ') + '</p>' : '') + (V.nomes.length < V.max ? '<label for="nome">Nome do participante</label><input id="nome" maxlength="12" autocomplete="off" spellcheck="false"><p class="erro" role="alert"></p><button class="claro">Adicionar</button>' : '<p>Já são ' + V.max + ', o máximo.</p>') + '</form>' : '') +
      (V.seg ? '<button class="segura" data-ver="1"><small>Toque para ver a resposta</small><b>' + esc(V.seg) + '</b></button>' : '') +
      '<div class="botoes">' + V.b.map(function (x) { return '<button data-a="' + esc(x.a) + '" data-v="' + esc(x.v) + '" class="' + esc(x.c) + '">' + esc(x.t) + (x.a === 'ponto' && /^t\d/.test(x.c) ? ' acertou' : '') + '</button>'; }).join('') + '</div></main>';
    if (h !== ultimo) {
      var c = document.getElementById('nome'), txt = c ? c.value : '', nele = c && document.activeElement === c;
      ultimo = h; app.innerHTML = h; c = document.getElementById('nome'); if (c) { c.value = txt; if (nele) c.focus(); }
      if (JOGOS.hasOwnProperty(V.jogo)) document.body.className = 'j-' + V.jogo; }
    contar();
  }
  function contar() { var e = document.getElementById('seg'); if (e && V && V.resta) e.textContent = Math.ceil(Math.max(0, V.resta - (V.par ? 0 : Date.now() - em)) / 1000); }
  function agir(a, v) {
    if (pend) return;
    seq = Math.max(seq + 1, Date.now()); pend = { id: id, s: seq, a: a, v: v, tela: V.tela, em: Date.now() };
    rede.enviar(Sala.tv(cod), pend); if (navigator.vibrate) navigator.vibrate(30);
  }
  function somar() {
    var c = document.getElementById('nome'), v = c.value.replace(/\s+/g, ' ').replace(/^ | $/g, ''), er = app.querySelector('.erro');
    if (pend) return;
    if (!v) { er.textContent = 'Escreva um nome primeiro.'; return; }
    if (V.nomes.some(function (x) { return x.toLowerCase() === v.toLowerCase(); })) { er.textContent = 'Esse nome já está na lista.'; return; }
    c.value = ''; er.textContent = ''; agir('add', v);
  }
  app.addEventListener('submit', function (e) { e.preventDefault(); if (e.target.className === 'add') return somar(); var c = document.getElementById('cod').value.trim().toUpperCase(); if (!Sala.valida(c)) { app.querySelector('.erro').textContent = 'O código tem 5 letras, sem I nem O.'; return; } cod = c; ligar(); });
  app.addEventListener('click', function (e) {
    var A = window.AudioContext || window.webkitAudioContext;
    if (A) { if (!ctx) ctx = new A(); if (ctx.state === 'suspended') ctx.resume(); }
    var s = e.target.closest('[data-ver]'), b = e.target.closest('[data-a]');
    if (s) { // mostra e esconde sozinha depois de 4 segundos
      clearTimeout(some); s.classList.toggle('ver');
      if (s.classList.contains('ver')) some = setTimeout(function () { s.classList.remove('ver'); }, 4000);
      return;
    }
    if (!b) return;
    if (b.dataset.a === 'aqui') { location.hash = 'TV'; return; }
    agir(b.dataset.a, b.dataset.v);
  });
  setInterval(contar, 200);
  setInterval(function () { if (rede && pend) { if (Date.now() - pend.em > 4000) pend = null; else rede.enviar(Sala.tv(cod), pend); } }, 700);
  setInterval(function () { if (rede) { oi(); pintar(); } }, 4000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && rede) { rede.acordar(); oi(); acesa(); } });
  if (cod) ligar(); else entrada();
}
