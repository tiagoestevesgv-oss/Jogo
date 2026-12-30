// Regras. A tela da TV é a dona do estado (S), que é JSON puro: dá para recarregar no meio do jogo.
// Ninguém se cadastra: quem está com o controle (ou o celular do apresentador) marca os pontos.
var ORDEM = ['pistas', 'mimica', 'verdade', 'letra'];
var JOGOS = {
  pistas: { nome: '3 Pistas', cel: true, curto: 'Descubra o que é. Quanto menos pistas, mais pontos.',
    como: ['A TV mostra uma pista de cada vez, da mais difícil para a mais fácil.', 'O time que souber grita. O apresentador confere a resposta escondida no celular dele.', 'Acertou na 1ª pista vale 3 pontos, na 2ª vale 2 e na 3ª vale 1. Errou? O jogo continua.'] },
  mimica: { nome: 'Mímica', cel: true, curto: 'Uma pessoa atua em silêncio e o time adivinha.',
    como: ['O apresentador mostra a palavra no celular dele só para quem vai atuar.', 'Quem atua não fala, não faz som e não mexe os lábios.', 'O time acertou antes do tempo acabar? Ganha 1 ponto.'] },
  verdade: { nome: 'Verdade ou Mentira?', curto: 'A frase é verdadeira ou inventada? O time decide.',
    como: ['A TV mostra uma frase para o time da vez.', 'O time conversa e responde: verdade ou mentira?', 'A TV confere na hora e conta o porquê. Acertou, 1 ponto.'] },
  letra: { nome: 'Solta a Letra', curto: 'Grite primeiro uma palavra com a letra que saiu.',
    como: ['A TV mostra um tema e uma letra.', 'Todo mundo joga junto: grite uma palavra que comece com ela.', 'Ficou em dúvida? Pause o tempo, confira e dê o ponto ao time que gritou primeiro.'] }
};
var NIVEIS = { f: { nome: 'Fácil' }, m: { nome: 'Médio' }, d: { nome: 'Difícil' } };
var TIMES = ['Azul', 'Vermelho', 'Verde', 'Amarelo'];
var DURACAO = { nomes: ['Curta', 'Normal', 'Longa'], letra: [8, 12, 20], pistas: [6, 10, 15], mimica: [3, 5, 8], verdade: [3, 5, 8] };
var POR_TIME = { mimica: 1, verdade: 1 }; // nestes, a duração conta as vezes de cada time
var TEMPO = { letra: { f: 25, m: 15, d: 12 }, pistas: { f: 30, m: 30, d: 30 }, mimica: { f: 45, m: 45, d: 45 }, verdade: { f: 30, m: 30, d: 30 } }; // segundos

// Junta o conteúdo extra. Sempre no fim das listas, para não bagunçar o que já saiu.
(function () {
  Object.keys(NIVEIS).forEach(function (n) {
    var P = PALAVRAS, M = [];
    MAIS_PISTAS[n].forEach(function (g) {
      g[1].split('|').forEach(function (x) {
        var c = x.split('='), r = c[0], l = r.replace(/[^0-9A-Za-zÀ-ÿ]/g, ''), w = r.split(' ').length;
        P.pistas[n].push({ r: r, p: [g[0] + (w > 1 ? ', com ' + w + ' palavras' : ', com ' + l.length + ' letras'), c[1], 'Começo com ' + l.charAt(0).toUpperCase() + ' e termino com ' + l.charAt(l.length - 1).toUpperCase()] });
        if (g[2]) M.push(r);
      });
    });
    M.concat(MAIS_MIMICA[n].split('|')).forEach(function (x) { if (P.mimica[n].indexOf(x) < 0) P.mimica[n].push(x); });
    P.letra[n] = P.letra[n].concat(MAIS_LETRA[n].split('|'));
    MAIS_TEMAS[n].forEach(function (g) { g[1].split('|').forEach(function (x) { P.letra[n].push(x + ':' + g[0]); }); });
    FATOS[n].forEach(function (g) {
      var l = g[1].split('|').map(function (x) { var i = x.lastIndexOf('='); return [x.slice(0, i), x.slice(i + 1)]; });
      l.forEach(function (x) { P.verdade[n].push({ m: g[0], x: x, l: l }); });
    });
  });
})();
// Um fato vira frase verdadeira ou mentirosa na hora do sorteio.
function frase(c) {
  if (!c.m) return c;
  function monta(r) { return c.m.replace('$', function () { return c.x[0]; }).replace('#', function () { return r; }); }
  var certo = c.x[1], n, o;
  if (Math.random() < .5) return { q: monta(certo), v: true, e: '' };
  if (/^\d+$/.test(certo)) {
    n = +certo; o = n > 1000 ? 3 + Math.floor(Math.random() * 12) : 1 + Math.floor(Math.random() * 2);
    n = String(n > 1900 || (n > 2 && Math.random() < .5) ? n - o : n + o);
  } else { o = c.l.filter(function (x) { return x[1] !== certo; }); n = o[Math.floor(Math.random() * o.length)][1]; }
  return { q: monta(n), v: false, e: 'O certo é: ' + monta(certo) };
}

function novoEstado() { return { cod: '', tela: 'inicio', jogo: 'pistas', nivel: 'f', times: 2, dur: 1, g: null, usadas: {} }; }

function Jogo(S, som, temCel) {
  function agora() { return Date.now(); }
  function tira(chave, l) {
    var u = S.usadas[chave] || (S.usadas[chave] = []), livres = [];
    for (var i = 0; i < l.length; i++) if (u.indexOf(i) < 0) livres.push(i);
    if (!livres.length) { livres = l.map(function (_, k) { return k; }); u.length = 0; }
    var x = livres[Math.floor(Math.random() * livres.length)];
    u.push(x); return l[x];
  }
  function relogio(f, s) { var g = S.g; g.f = f; g.par = 0; g.dur = s * 1000; g.fim = s ? agora() + s * 1000 : 0; }
  function carta() { return tira(S.jogo + S.nivel, PALAVRAS[S.jogo][S.nivel]); }
  function tempo() { return TEMPO[S.jogo][S.nivel]; }
  function total() { return DURACAO[S.jogo][S.dur] * (POR_TIME[S.jogo] ? S.times : 1); }
  function falta() { return !!JOGOS[S.jogo].cel && !temCel(); }

  function comecar() {
    S.tela = 'jogo'; S.g = { rod: 0, pts: [], fim: 0, par: 0 };
    for (var i = 0; i < S.times; i++) S.g.pts.push(0);
    rodada();
  }
  function rodada() {
    var g = S.g, c;
    if (g.rod >= total()) { S.tela = 'fim'; g.fim = 0; som('fim'); return; }
    g.rod++; g.ganhou = -1; g.vale = 0; g.rev = false; g.time = (g.rod - 1) % S.times;
    if (S.jogo === 'mimica') { g.pal = carta(); relogio('chama', 0); }
    if (S.jogo === 'verdade') { c = frase(carta()); g.q = c.q; g.v = c.v; g.e = c.e; relogio('vale', tempo()); }
    if (S.jogo === 'pistas') { c = carta(); g.pal = c.r; g.p = c.p; g.n = 1; relogio('vale', tempo()); }
    if (S.jogo === 'letra') { sortearTema(); relogio('vale', tempo()); }
    som('inicio');
  }
  function sortearTema() {
    var c = carta().split(':'), t = c[1] || 'ABCDEFGLMPRSTV';
    S.g.tema = c[0]; S.g.letra = t.charAt(Math.floor(Math.random() * t.length));
  }
  function ponto(t, v) {
    var g = S.g; g.ganhou = t; g.vale = v; if (t >= 0) g.pts[t] += v;
    som(t >= 0 ? 'certo' : 'errado'); relogio('res', S.jogo === 'letra' ? 5 : 0);
  }
  function maisPista() { S.g.n++; relogio('vale', tempo()); som('pista'); }

  // Botões que valem agora. A TV e o celular do apresentador mostram esta mesma lista.
  function acoes() {
    var g = S.g, j = S.jogo, l = [];
    function b(a, t, cls, v) { l.push({ a: a, t: t, c: cls || '', v: v === undefined ? '' : String(v) }); }
    function pausa() { if (g.par) b('continuar', 'Continuar', 'pausa'); else if (g.fim) b('pausar', 'Pausar', 'pausa'); }
    function timesB() { for (var i = 0; i < S.times; i++) b('ponto', TIMES[i], 't' + i, i); }
    if (S.tela === 'inicio') ORDEM.forEach(function (k) { b('jogo', JOGOS[k].nome, 'j-' + k, k); });
    else if (S.tela === 'ajuste') {
      Object.keys(NIVEIS).forEach(function (n) { b('nivel', NIVEIS[n].nome, 'nivel' + (n === S.nivel ? ' sel' : ''), n); });
      b('dur', DURACAO.nomes[S.dur] + ': ' + DURACAO[j][S.dur] + (POR_TIME[j] ? ' vezes por time' : ' rodadas'), 'leve'); b('times', 'Times: ' + S.times, 'leve');
      if (!falta()) b('comecar', 'Começar', 'forte');
      b('voltar', 'Outro jogo', 'leve');
    } else if (S.tela === 'fim') { if (!falta()) b('comecar', 'Jogar de novo', 'forte'); b('ajuste', 'Mudar nível', 'leve'); b('inicio', 'Outro jogo', 'leve'); }
    else {
      if (g.f === 'res') {
        b('seguir', 'Próxima', 'forte');
        if ((j === 'pistas' || j === 'mimica') && !g.rev) b('revelar', 'Revelar na TV', 'claro');
      } else if (j === 'pistas') {
        pausa();
        if (g.f === 'vale' && g.n < 3) b('pista', 'Próxima pista', 'forte');
        timesB(); b('ponto', 'Ninguém acertou', 'claro', -1);
        if (!g.rev) b('revelar', 'Revelar na TV', 'claro');
      } else if (j === 'mimica') {
        if (g.f === 'chama') { b('atuar', 'Começar o tempo', 'forte'); b('trocar', 'Trocar palavra', 'leve'); }
        else { pausa(); b('ponto', 'Acertou!', 'forte', g.time); b('ponto', 'Não acertou', 'claro', -1); }
      } else if (j === 'verdade') { pausa(); b('palpite', 'Verdade', 'sim', 1); b('palpite', 'Mentira', 'nao', 0); }
      else { pausa(); timesB(); b('ponto', 'Ninguém', 'claro', -1); b('trocar', 'Trocar', 'leve'); }
      b('ajuste', 'Encerrar', 'leve');
    }
    return l;
  }

  function agir(a, v) {
    v = v === undefined || v === null ? '' : String(v);
    if (a === 'atras') { // tecla Voltar do controle
      if (S.tela === 'inicio') return false;
      a = S.tela === 'ajuste' ? 'inicio' : 'ajuste';
    } else if (!acoes().some(function (x) { return x.a === a && x.v === v; })) return false;
    var g = S.g;
    if (a === 'jogo') { S.jogo = v; S.tela = 'ajuste'; }
    else if (a === 'nivel') S.nivel = v;
    else if (a === 'dur') S.dur = (S.dur + 1) % 3;
    else if (a === 'times') S.times = S.times === 4 ? 2 : S.times + 1;
    else if (a === 'comecar') comecar();
    else if (a === 'voltar' || a === 'inicio') { S.tela = 'inicio'; S.g = null; }
    else if (a === 'ajuste') { S.tela = 'ajuste'; S.g = null; }
    else if (a === 'seguir') rodada();
    else if (a === 'pausar') { g.par = Math.max(1, g.fim - agora()); g.fim = 0; som('pausa'); }
    else if (a === 'continuar') { g.fim = agora() + g.par; g.par = 0; som('volta'); }
    else if (a === 'trocar') { if (S.jogo === 'letra') { sortearTema(); relogio('vale', tempo()); } else g.pal = carta(); som('pista'); }
    else if (a === 'pista') maisPista();
    else if (a === 'revelar') { g.rev = true; if (g.f !== 'res') relogio('acabou', 0); som('revela'); }
    else if (a === 'atuar') { relogio('vale', tempo()); som('inicio'); }
    else if (a === 'palpite') { g.palpite = v; ponto((v === '1') === g.v ? g.time : -1, 1); }
    else if (a === 'ponto') ponto(+v, S.jogo === 'pistas' ? 4 - g.n : 1);
    return true;
  }

  function tique() {
    var g = S.g;
    if (S.tela !== 'jogo' || !g || !g.fim || agora() < g.fim) return false;
    if (g.f === 'res') rodada();
    else if (S.jogo === 'pistas' && g.n < 3) maisPista();
    else { relogio('acabou', 0); som('acabou'); } // quem conduz decide se valeu
    return true;
  }
  return { agir: agir, tique: tique, acoes: acoes, total: total, falta: falta };
}
