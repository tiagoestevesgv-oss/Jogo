// Regras dos jogos. A TV é a dona do estado (S), que é JSON puro: dá para recarregar a página no meio.
var TIMES = ['Azul', 'Rosa', 'Verde', 'Roxo', 'Laranja'];
var JOGOS = {
  letra: { nome: 'Solta a Letra!', min: 2, max: 12, times: 0,
    curto: 'Aperte uma letra sua e grite uma palavra da categoria.',
    como: ['Leia a categoria na TV e ache uma palavra com uma das suas letras.', 'Toque na letra antes dos outros e grite em 5 segundos.', 'A turma vota. Valeu: menos uma carta. Não valeu: mais uma. Quem zerar vence.'] },
  mimica: { nome: 'Mímica', min: 4, max: 16, times: 2,
    curto: 'Atue sem abrir a boca e faça seu time adivinhar.',
    como: ['Só quem atua vê a palavra, no próprio celular.', 'Nada de falar, fazer som ou mexer os lábios.', 'Acerto vale 10, pular custa 2. O outro time pode contestar.'] },
  batata: { nome: 'Batata Quente', min: 4, max: 16, times: 5,
    curto: 'Descreva, acerte e passe a batata antes que ela exploda.',
    como: ['Descreva a palavra do celular sem dizer ela nem parte dela.', 'Seu time acertou? A batata pula para o próximo time.', 'Acerto vale 10, pular custa 2. Explodiu na sua mão: menos 10.'] }
};
var OPCOES = {
  letra: { cartas: [3, 5, 7] },
  mimica: { rodadas: [2, 3, 5], tempo: [45, 60, 90] },
  batata: { rodadas: [3, 5, 7], tempo: [45, 60, 90], times: [2, 3, 4, 5] }
};
var LETRAS = 'AAABBCCCDDEEFFGGIJLLMMMNOPPPRRSSSTTTV'.split('');

function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }

function Partida(S, som) {
  function agora() { return Date.now(); }
  function jog(id) { return S.js.filter(function (p) { return p.id === id; })[0]; }
  function ligados() { return S.js.filter(function (p) { return p.on; }); }
  function doTime(t) { return S.js.filter(function (p) { return p.t === t; }); }
  function chefe() { return ligados()[0] || S.js[0]; }
  function nTimes() {
    if (S.jogo === 'mimica') return 2;
    if (S.jogo === 'batata') return Math.max(2, Math.min(S.cfg.batata.times, Math.floor(S.js.length / 2)));
    return 0;
  }
  function menorTime() {
    var n = nTimes() || 2, m = 0;
    for (var i = 1; i < n; i++) if (doTime(i).length < doTime(m).length) m = i;
    return m;
  }
  function dividir(embaralha) {
    var n = nTimes(), l = S.js.slice();
    if (!n) return;
    if (embaralha) l.sort(function () { return Math.random() - 0.5; });
    l.forEach(function (p, i) { p.t = i % n; });
  }
  function semRepetir(chave, lista) {
    var u = S.usadas[chave] || (S.usadas[chave] = []);
    var livre = lista.filter(function (x) { return u.indexOf(x) < 0; });
    if (!livre.length) { u.length = 0; livre = lista; }
    var x = sorteia(livre); u.push(x); return x;
  }
  function palavra() {
    var g = S.g, cat = sorteia(Object.keys(PALAVRAS[S.jogo]));
    g.cat = cat; g.pal = semRepetir(S.jogo + cat, PALAVRAS[S.jogo][cat]);
  }

  // ---------- comum ----------
  function falta() {
    var j = JOGOS[S.jogo], n = ligados().length;
    if (n < j.min) return n ? 'Faltam ' + (j.min - n) + ' para começar' : 'Entrem pelo celular';
    if (n > j.max) return 'No máximo ' + j.max + ' jogadores';
    for (var t = 0; t < nTimes(); t++) {
      if (doTime(t).filter(function (p) { return p.on; }).length < 2) return 'Cada time precisa de 2';
    }
    return '';
  }
  function comecar() {
    if (falta()) return;
    S.fase = 'jogo';
    if (S.jogo === 'letra') {
      S.g = { f: 'livre', maos: {}, esp: {}, fim: 0 };
      S.js.forEach(function (p) { S.g.maos[p.id] = mao(S.cfg.letra.cartas); });
      novaCategoria();
    } else {
      S.g = { pts: [], vez: {}, rod: 1, time: 0, n: nTimes() };
      for (var i = 0; i < S.g.n; i++) { S.g.pts.push(0); S.g.vez[i] = 0; }
      S.g.time = Math.floor(Math.random() * S.g.n); S.g.primeiro = S.g.time;
      preparar();
    }
    som('inicio');
  }
  function acabar() { S.fase = 'fim'; som('fim'); }

  // ---------- Solta a Letra ----------
  function mao(n) {
    var m = [], tent = 0;
    while (m.length < n) { var l = sorteia(LETRAS); if (m.indexOf(l) < 0 || tent++ > 60) m.push(l); }
    return m.sort();
  }
  function novaCategoria() {
    S.g.cat = semRepetir('categorias', PALAVRAS.categorias);
    S.g.f = 'livre'; S.g.dur = 25000; S.g.fim = agora() + 25000;
  }
  function votantes() { return ligados().filter(function (p) { return p.id !== S.g.quem; }); }
  function apurar(forca) {
    var g = S.g, sim = 0, nao = 0;
    for (var k in g.votos) if (g.votos[k]) sim++; else nao++;
    if (!forca && votantes().some(function (p) { return !(p.id in g.votos); })) return;
    var ok = g.valeu = sim >= nao, m = g.maos[g.quem];
    if (ok) m.splice(m.indexOf(g.letra), 1);
    else { m.push(sorteia(LETRAS)); m.sort(); g.esp[g.quem] = agora() + 3000 + 5000; }
    g.f = 'res'; g.dur = 3000; g.fim = agora() + 3000;
    som(ok ? 'certo' : 'errado');
  }

  // ---------- times ----------
  function preparar() {
    var g = S.g, l = doTime(g.time), i;
    for (i = 0; i < l.length; i++) {
      var p = l[(g.vez[g.time] + i) % l.length];
      if (p.on) { g.quem = p.id; g.vez[g.time] = (g.vez[g.time] + i + 1) % l.length; break; }
    }
    if (i === l.length && l.length) g.quem = l[0].id;
    g.f = 'pronto'; g.fim = 0; g.pal = ''; g.acertos = []; g.ult = null;
  }
  function proximoTime() { S.g.time = (S.g.time + 1) % S.g.n; }
  function fimDaVez() {
    var g = S.g; g.f = 'placar'; g.dur = 7000; g.fim = agora() + 7000; g.ult = null;
  }
  function seguir() {
    var g = S.g;
    if (S.jogo === 'mimica') {
      proximoTime();
      if (g.time === g.primeiro) g.rod++;
    } else g.rod++;
    if (g.rod > S.cfg[S.jogo].rodadas) return acabar();
    preparar();
  }

  // ---------- ações vindas dos celulares e do controle da TV (p = null) ----------
  function agir(p, a, v) {
    var g = S.g, manda = !p || p === chefe(), minha = p && g && g.quem === p.id;
    if (a === 'jogo' && manda && S.fase !== 'jogo' && JOGOS.hasOwnProperty(v)) {
      S.jogo = v; S.fase = 'sala'; if (nTimes()) dividir();
    } else if (a === 'cfg' && manda && S.fase === 'sala' && OPCOES[S.jogo].hasOwnProperty(v)) {
      var o = OPCOES[S.jogo][v], c = S.cfg[S.jogo];
      c[v] = o[(o.indexOf(c[v]) + 1) % o.length];
      if (v === 'times') dividir();
    } else if (a === 'sortear' && manda && S.fase === 'sala') dividir(true);
    else if (a === 'trocar' && p && S.fase === 'sala' && nTimes()) p.t = (p.t + 1) % nTimes();
    else if (a === 'comecar' && manda && S.fase !== 'jogo') comecar();
    else if (a === 'sala' && manda) { S.fase = 'sala'; S.g = null; }
    else if (S.fase !== 'jogo') return;
    else if (a === 'pularvez' && manda) {
      if (S.jogo === 'letra') novaCategoria();
      else if (g.f === 'pronto') preparar();
      else if (g.f === 'placar') seguir();
      else { g.salvo = true; fimDaVez(); }
    } else if (S.jogo === 'letra') {
      if (!p) return;
      if (a === 'letra' && g.f === 'livre' && (g.maos[p.id] || []).indexOf(v) >= 0 && agora() >= (g.esp[p.id] || 0)) {
        g.f = 'grito'; g.quem = p.id; g.letra = v; g.votos = {}; g.dur = 5000; g.fim = agora() + 5000; som('toque');
      } else if (a === 'voto' && (g.f === 'grito' || g.f === 'voto') && !minha) { g.votos[p.id] = !!v; apurar(); }
    } else if (a === 'pronto' && minha && g.f === 'pronto') {
      g.f = 'vez'; g.dur = S.cfg[S.jogo].tempo * 1000; g.fim = agora() + g.dur; palavra(); som('inicio');
    } else if (a === 'certo' && minha && g.f === 'vez' && v === g.pal) {
      g.pts[g.time] += 10; g.acertos.push(g.pal); som('certo');
      if (S.jogo === 'mimica') { g.ult = { pal: g.pal, ate: agora() + 6000 }; palavra(); }
      else if (g.fim - agora() <= 5000) { g.salvo = true; fimDaVez(); }
      else {
        var fim = g.fim, dur = g.dur, ac = g.acertos;
        proximoTime(); preparar(); g.f = 'vez'; g.fim = fim; g.dur = dur; g.acertos = ac; palavra();
      }
    } else if (a === 'pular' && minha && g.f === 'vez' && v === g.pal) { g.pts[g.time] -= 2; palavra(); som('errado'); }
    else if (a === 'contestar' && S.jogo === 'mimica' && p && p.t !== g.time && g.ult && g.ult.pal === v) {
      g.pts[g.time] -= 10; g.acertos.splice(g.acertos.lastIndexOf(v), 1); g.ult = null; som('errado');
    }
  }

  // Avança o que depende do relógio. Devolve true se algo mudou.
  function tique() {
    var g = S.g, t = agora();
    if (S.fase !== 'jogo' || !g) return false;
    if (g.ult && t > g.ult.ate) { g.ult = null; return true; }
    if (!g.fim || t < g.fim) return false;
    if (S.jogo === 'letra') {
      if (g.f === 'livre') novaCategoria();
      else if (g.f === 'grito') { g.f = 'voto'; g.dur = 12000; g.fim = t + 12000; som('toque'); apurar(); }
      else if (g.f === 'voto') apurar(true);
      else if (g.valeu && !g.maos[g.quem].length) acabar();
      else novaCategoria();
    } else if (g.f === 'vez') {
      g.salvo = false;
      if (S.jogo === 'batata') { g.pts[g.time] -= 10; som('bum'); } else som('errado');
      var ult = g.ult; fimDaVez(); g.ult = ult;
    } else if (g.f === 'placar') { if (S.jogo === 'batata' && !g.salvo) { /* quem explodiu recomeça */ } else if (S.jogo === 'batata') proximoTime(); seguir(); }
    return true;
  }

  function entrou(p) {
    p.t = menorTime();
    if (S.fase === 'jogo' && S.jogo === 'letra' && !S.g.maos[p.id]) S.g.maos[p.id] = mao(S.cfg.letra.cartas);
  }

  // O que cada celular pode ver (as palavras secretas nunca vão para quem adivinha).
  function visao(p) {
    var g = S.g, b = chefe(), v = { eu: { n: p.n, c: p.c, t: p.t }, chefe: p === b, nomeChefe: b ? b.n : '', fase: S.fase, jogo: S.jogo, n: ligados().length };
    if (S.fase === 'sala') { v.cfg = S.cfg[S.jogo]; v.falta = falta(); v.times = nTimes(); }
    if (S.fase === 'fim') v.rank = ranking();
    if (S.fase !== 'jogo') return v;
    var q = jog(g.quem) || { n: '?', c: 0, t: 0 };
    v.f = g.f; v.resta = g.fim ? Math.max(0, g.fim - agora()) : 0; v.dur = g.dur;
    v.quem = { n: q.n, c: q.c }; v.sou = g.quem === p.id;
    if (S.jogo === 'letra') {
      v.cat = g.cat; v.mao = g.maos[p.id] || []; v.espera = Math.max(0, (g.esp[p.id] || 0) - agora());
      if (g.f !== 'livre') { v.letra = g.letra; v.voto = g.votos[p.id]; v.valeu = g.valeu; }
    } else {
      v.time = g.time; v.pts = g.pts; v.rod = g.rod; v.rods = S.cfg[S.jogo].rodadas; v.salvo = g.salvo;
      if (g.f === 'vez' && (v.sou || p.t !== g.time)) { v.pal = g.pal; v.pcat = g.cat; }
      if (g.ult && p.t !== g.time) v.cont = g.ult.pal;
    }
    return v;
  }
  function ranking() {
    if (!S.g) return [];
    if (S.jogo === 'letra') return S.js.map(function (p) { return { n: p.n, c: p.c, v: (S.g.maos[p.id] || []).length }; }).sort(function (a, b) { return a.v - b.v; });
    return S.g.pts.map(function (x, i) { return { n: 'Time ' + TIMES[i], t: i, v: x }; }).sort(function (a, b) { return b.v - a.v; });
  }
  return { agir: agir, tique: tique, visao: visao, entrou: entrou, falta: falta, nTimes: nTimes, doTime: doTime, jog: jog, chefe: chefe, ranking: ranking, ligados: ligados };
}
if (typeof module !== 'undefined') module.exports = { Partida: Partida };
