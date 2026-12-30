// Celular opcional: repete os botões da TV e guarda a palavra secreta.
function abrirControle(cod) {
  var app = document.getElementById('app'), rede, V, em = 0, ultimo = '', pend, seq = 0, id = (Math.random().toString(36) + 'abcdefgh').slice(2, 14);
  document.documentElement.className = 'mao'; document.body.className = 'j-pistas';
  function entrada(erro) {
    if (rede) { rede.fechar(); rede = null; } V = null; ultimo = '';
    app.innerHTML = '<main class="entrada"><p class="marca">Algazarra</p><button data-a="aqui" class="forte">Jogar nesta tela</button><p>Funciona sem TV: deite o aparelho e deixe onde todos vejam.</p><form><label for="cod">Ou controle a TV com o código dela</label><input id="cod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(cod) + '"><p class="erro" role="alert">' + (erro || '') + '</p><button>Conectar</button></form></main>';
  }
  function ligar() {
    app.innerHTML = '<main class="entrada"><h1>Conectando à TV…</h1></main>';
    try { history.replaceState(null, '', location.pathname + '#' + cod); } catch (e) {}
    var r = rede = Rede(Sala.servidor(cod), Sala.cel(cod, 'todos'), function (m) {
      if (r !== rede || !Array.isArray(m.b)) return;
      V = m; em = Date.now(); if (pend && m.ack && m.ack[id] >= pend.s) pend = null; pintar();
    }, function (x) { if (r === rede) { if (x) oi(); pintar(); } });
    setTimeout(function () { if (r === rede && !V) entrada('Não achei a TV ' + cod + '. Confira o código na tela inicial.'); }, 14000);
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(null, function () {});
  }
  function oi() { rede.enviar(Sala.tv(cod), { id: id, oi: 1 }); }
  function pintar() {
    if (!V || !rede) return;
    var h = '<main>' + (Date.now() - em > 11000 ? '<p class="caiu">Sem contato com a TV, tentando de novo…</p>' : '') + '<h1>' + esc(V.t) + '</h1>' + (V.seg ? '<div class="segura" tabindex="0"><small>Segure para ver a palavra</small><b>' + esc(V.seg) + '</b></div>' : '') +
      '<div class="botoes">' + V.b.map(function (x) { return '<button data-a="' + esc(x.a) + '" data-v="' + esc(x.v) + '" class="' + esc(x.c) + '">' + esc(x.t) + '</button>'; }).join('') + '</div></main>';
    if (h === ultimo) return; ultimo = h; app.innerHTML = h;
    document.body.className = JOGOS.hasOwnProperty(V.jogo) ? 'j-' + V.jogo : 'j-pistas';
  }
  app.addEventListener('submit', function (e) { e.preventDefault(); var c = document.getElementById('cod').value.trim().toUpperCase(); if (!Sala.valida(c)) { app.querySelector('.erro').textContent = 'O código tem 5 letras, sem I nem O.'; return; } cod = c; ligar(); });
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'aqui') { location.hash = 'TV'; return; }
    if (pend) return;
    seq = Math.max(seq + 1, Date.now()); pend = { id: id, s: seq, a: b.dataset.a, v: b.dataset.v, tela: V.tela, em: Date.now() };
    rede.enviar(Sala.tv(cod), pend); if (navigator.vibrate) navigator.vibrate(30);
  });
  app.addEventListener('contextmenu', function (e) { if (e.target.closest('.segura')) e.preventDefault(); });
  setInterval(function () { if (rede && pend) { if (Date.now() - pend.em > 4000) pend = null; else rede.enviar(Sala.tv(cod), pend); } }, 700);
  setInterval(function () { if (rede) { oi(); pintar(); } }, 4000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && rede) { rede.acordar(); oi(); } });
  if (cod) ligar(); else entrada();
}
