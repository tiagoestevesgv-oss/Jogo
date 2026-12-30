// Regras. A tela da TV é a dona do estado (S), que é JSON puro: dá para recarregar no meio do jogo.
// Ninguém se cadastra: quem está com o controle marca os pontos.
var ORDEM = ['batata', 'pistas', 'mimica', 'letra'];
var JOGOS = {
  batata: { nome: 'Batata Quente', curto: 'Fale uma coisa do tema e passe adiante antes de explodir.',
    como: ['Façam uma roda e peguem um objeto macio para ser a batata.', 'Quem está com ela fala algo do tema e passa. Não vale repetir.', 'Ninguém sabe quando ela explode. Quem estiver segurando paga a prenda!'] },
  pistas: { nome: '3 Pistas', curto: 'Descubra o que é. Quanto menos pistas, mais pontos.',
    como: ['A TV mostra uma pista de cada vez, da mais difícil para a mais fácil.', 'O time que souber grita a resposta. Cada time tem um chute por pista.', 'Acertou na 1ª pista vale 3 pontos, na 2ª vale 2 e na 3ª vale 1.'] },
  mimica: { nome: 'Mímica', curto: 'Uma pessoa atua em silêncio e o time adivinha.',
    como: ['O time escolhe quem vai atuar. Os outros fecham os olhos.', 'A palavra aparece na TV por alguns segundos e some.', 'Um som avisa que já pode olhar. Acertou antes do tempo, 1 ponto.'] },
  letra: { nome: 'Solta a Letra', curto: 'Grite primeiro uma palavra com a letra que saiu.',
    como: ['A TV mostra um tema e uma letra.', 'Todo mundo joga ao mesmo tempo: grite uma palavra que comece com ela.', 'O time de quem gritou primeiro leva o ponto.'] }
};
var NIVEIS = { f: { nome: 'Fácil', idade: 'Crianças a partir de 7 anos' }, m: { nome: 'Médio', idade: 'Acima de 14 anos' }, d: { nome: 'Difícil', idade: 'Adultos, 18 anos ou mais' } };
var TIMES = ['Azul', 'Vermelho', 'Verde', 'Amarelo'];
var DURACAO = { nomes: ['Curta', 'Normal', 'Longa'], letra: [8, 12, 20], pistas: [6, 10, 15], mimica: [3, 5, 8] }; // na mímica, vezes por time
var TEMPO = { letra: { f: 25, m: 15, d: 12 }, pistas: { f: 25, m: 20, d: 20 }, mimica: { f: 90, m: 60, d: 60 }, olhar: { f: 8, m: 6, d: 6 }, bomba: { f: [25, 55], m: [20, 45], d: [15, 40] } };

function novoEstado() { return { cod: '', tela: 'inicio', jogo: 'batata', nivel: 'f', times: 2, dur: 1, g: null, usadas: {} }; }

function Jogo(S, som, temCel) {
  function agora() { return Date.now(); }
  function tira(chave, l) {
    var u = S.usadas[chave] || (S.usadas[chave] = []), livres = [];
    for (var i = 0; i < l.length; i++) if (u.indexOf(i) < 0) livres.push(i);
    if (!livres.length) { livres = l.map(function (_, k) { return k; }); u.length = 0; }
    var x = livres[Math.floor(Math.random() * livres.length)];
    u.push(x); return l[x];
  }
  function sorteia(t) { return t.charAt(Math.floor(Math.random() * t.length)); }
  function relogio(f, s) { S.g.f = f; S.g.dur = s * 1000; S.g.fim = s ? agora() + s * 1000 : 0; }
  function carta() { return tira(S.jogo + S.nivel, PALAVRAS[S.jogo][S.nivel]); }
  function total() { return DURACAO[S.jogo][S.dur] * (S.jogo === 'mimica' ? S.times : 1); }
  function letraNova() {
    var g = S.g, l; do { l = sorteia(g.letras); } while (l === g.letra && g.letras.length > 1); g.letra = l;
  }

  function comecar() {
    S.tela = 'jogo'; S.g = { rod: 0, pts: [], fim: 0 };
    for (var i = 0; i < S.times; i++) S.g.pts.push(0);
    rodada(); som('inicio');
  }
  function rodada() {
    var g = S.g;
    if (S.jogo !== 'batata' && g.rod >= total()) { S.tela = 'fim'; g.fim = 0; som('fim'); return; }
    g.rod++; g.ganhou = -1;
    if (S.jogo === 'batata') { g.tema = carta(); relogio('tema', 0); }
    if (S.jogo === 'mimica') { g.time = (g.rod - 1) % S.times; g.pal = carta(); relogio('chama', 0); }
    if (S.jogo === 'pistas') { var c = carta(); g.r = c.r; g.p = c.p; g.n = 1; relogio('pista', TEMPO.pistas[S.nivel]); }
    if (S.jogo === 'letra') { sortearTema(); relogio('vale', TEMPO.letra[S.nivel]); }
  }
  function sortearTema() { var c = carta().split(':'); S.g.tema = c[0]; S.g.letras = c[1] || 'ABCDEFGLMPRSTV'; S.g.letra = ''; letraNova(); }
  function ponto(t, v) {
    var g = S.g; g.ganhou = t; g.vale = v; if (t >= 0) g.pts[t] += v;
    som(t >= 0 ? 'certo' : 'errado'); relogio('res', S.jogo === 'mimica' ? 0 : 4);
  }
  function maisPista() { S.g.n++; relogio('pista', TEMPO.pistas[S.nivel]); som('toque'); }

  // Botões que valem agora. A TV e o celular mostram esta mesma lista.
  function acoes() {
    var g = S.g, j = S.jogo, l = [];
    function b(a, t, cls, v) { l.push({ a: a, t: t, c: cls || '', v: v === undefined ? '' : String(v) }); }
    function timesB(txt) { for (var i = 0; i < S.times; i++) b('ponto', txt + TIMES[i], 't' + i, i); }
    if (S.tela === 'inicio') ORDEM.forEach(function (k) { b('jogo', JOGOS[k].nome, 'j-' + k, k); });
    else if (S.tela === 'ajuste') {
      Object.keys(NIVEIS).forEach(function (n) { b('nivel', NIVEIS[n].nome, 'nivel' + (n === S.nivel ? ' sel' : ''), n); });
      if (j !== 'batata') { b('dur', 'Partida: ' + DURACAO.nomes[S.dur], 'leve'); b('times', 'Times: ' + S.times, 'leve'); }
      b('comecar', 'Começar', 'forte'); b('voltar', 'Outro jogo', 'leve');
    } else if (S.tela === 'fim') { b('comecar', 'Jogar de novo', 'forte'); b('ajuste', 'Mudar nível', 'leve'); b('inicio', 'Outro jogo', 'leve'); }
    else {
      if (j === 'batata') {
        if (g.f === 'tema') { b('valendo', 'Valendo!', 'forte'); b('trocar', 'Trocar tema', 'leve'); }
        else if (g.f === 'bum') { b('seguir', 'Próxima rodada', 'forte'); b('prenda', 'Outra prenda', 'leve'); }
      } else if (j === 'pistas') {
        if (g.f === 'pista') { if (g.n < 3) b('pista', 'Mais uma pista', 'forte'); b('resposta', 'Ver a resposta', g.n < 3 ? 'claro' : 'forte'); }
        else if (g.f === 'resp') { timesB(''); b('ponto', 'Ninguém', 'claro', -1); }
      } else if (j === 'mimica') {
        if (g.f === 'chama') { b('mostrar', temCel() ? 'Começar o tempo' : 'Mostrar a palavra', 'forte'); b('trocar', 'Trocar palavra', 'leve'); }
        else if (g.f === 'ver') b('escondi', 'Já vi, esconder', 'forte');
        else if (g.f === 'vez') { b('ponto', 'Acertou!', 'forte', g.time); b('ponto', 'Desistir', 'claro', -1); }
      } else if (g.f === 'vale' || g.f === 'tempo') { timesB(''); b('ponto', 'Ninguém', 'claro', -1); b('trocar', 'Trocar', 'leve'); }
      if (g.f === 'res') b('seguir', 'Próxima', 'forte');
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
    else if (a === 'times') S.times = S.times % 4 + 1 < 2 ? 2 : S.times % 4 + 1;
    else if (a === 'comecar') comecar();
    else if (a === 'voltar' || a === 'inicio') { S.tela = 'inicio'; S.g = null; }
    else if (a === 'ajuste') { S.tela = 'ajuste'; S.g = null; }
    else if (a === 'seguir') rodada();
    else if (a === 'trocar') {
      if (S.jogo === 'letra') { sortearTema(); relogio('vale', TEMPO.letra[S.nivel]); }
      else if (S.jogo === 'mimica') g.pal = carta(); else g.tema = carta();
    } else if (a === 'valendo') { var b = TEMPO.bomba[S.nivel]; relogio('corre', b[0] + Math.random() * (b[1] - b[0])); som('inicio'); }
    else if (a === 'prenda') g.prenda = tira('prendas' + S.nivel, PALAVRAS.prendas[S.nivel]);
    else if (a === 'pista') maisPista();
    else if (a === 'resposta') { relogio('resp', 0); som('toque'); }
    else if (a === 'mostrar') { if (temCel()) atuar(); else relogio('ver', TEMPO.olhar[S.nivel]); }
    else if (a === 'escondi') atuar();
    else if (a === 'ponto') ponto(+v, S.jogo === 'pistas' ? 4 - g.n : 1);
    return true;
  }
  function atuar() { relogio('vez', TEMPO.mimica[S.nivel]); som('abrir'); }

  function tique() {
    var g = S.g;
    if (S.tela !== 'jogo' || !g || !g.fim || agora() < g.fim) return false;
    if (g.f === 'corre') { g.prenda = tira('prendas' + S.nivel, PALAVRAS.prendas[S.nivel]); relogio('bum', 0); som('bum'); }
    else if (g.f === 'pista') { if (g.n < 3) maisPista(); else { relogio('resp', 0); som('errado'); } }
    else if (g.f === 'ver') atuar();
    else if (g.f === 'vez') ponto(-1, 0);
    else if (g.f === 'vale') { relogio('tempo', 0); som('errado'); }
    else if (g.f === 'res') rodada();
    return true;
  }
  return { agir: agir, tique: tique, acoes: acoes, total: total };
}
