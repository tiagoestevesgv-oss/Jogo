// Sinais sonoros, usados pela TV e pelo celular: [nota, quando, duração, tipo]
var SONS = {
  inicio: [[523, 0, .12], [659, .12, .12], [784, .24, .3]],
  pista: [[988, 0, .1], [1319, .1, .3]],
  tic: [[900, 0, .06]], tique: [[1250, 0, .12, 'square']],
  pausa: [[660, 0, .12], [440, .13, .22]], volta: [[440, 0, .12], [660, .13, .22]],
  revela: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1047, .3, .4]],
  certo: [[659, 0, .12], [784, .12, .12], [1047, .24, .12], [1319, .36, .45]],
  errado: [[233, 0, .25, 'sawtooth'], [175, .25, .5, 'sawtooth']],
  acabou: [[330, 0, .22, 'square'], [330, .3, .22, 'square'], [330, .6, .7, 'square']],
  fim: [[523, 0, .15], [523, .17, .1], [659, .3, .15], [784, .45, .15], [1047, .6, .3], [784, .9, .15], [1047, 1.05, .8]]
};
function tocar(ctx, n) {
  (SONS.hasOwnProperty(n) ? SONS[n] : []).forEach(function (x) {
    var o = ctx.createOscillator(), g = ctx.createGain(), q = ctx.currentTime + x[1] + .01, v = x[3] ? .28 : .6;
    o.type = x[3] || 'triangle'; o.frequency.value = x[0];
    g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + x[2]);
    o.connect(g); g.connect(ctx.destination); o.start(q); o.stop(q + x[2]);
  });
}

// Música de fundo, composta aqui mesmo e tocada nota por nota (não usa arquivo).
// b = batidas por minuto, k = nota de base, m = 1 tom menor, a = acorde de cada compasso (grau da escala),
// t = melodia (graus da escala, 8 por compasso; ponto = silêncio), o = timbre, r = ritmo (x bumbo, o caixa, - chocalho)
var MUSICAS = {
  menu: { b: 104, k: 60, a: [0, 5, 3, 4], t: '4.2.4.7.|5.4.2...|3.5.7.5.|4.3.1...|4.2.4.7.|9.7.5...|3.5.4.3.|1.4.7...', o: 'triangle', r: 'x-o-x-o-' },
  geo: { b: 104, k: 62, a: [0, 4, 5, 3], t: '4.4.5.7.|8.7.5.4.|2.4.5.7.|5...4...|4.4.5.7.|9.8.7.5.|4.5.4.2.|0.......', o: 'triangle', r: 'x--ox-o-' },
  quiz: { b: 112, k: 64, a: [0, 3, 1, 4], t: '0.2.4.2.|5.4.2...|1.3.5.3.|4...6...|7.4.7.4.|5.7.5.3.|1.3.5.8.|7.6.4...', o: 'triangle', r: 'x-o-x-oo' },
  foto: { b: 92, k: 57, m: 1, a: [0, 3, 0, 4], t: '0.2.4...|5.4.3...|2.0.2.4.|1...4...|7.4.2...|3.5.7...|4.2.0...|1.3.4...', o: 'triangle', r: 'x---o---' },
  pistas: { b: 100, k: 62, m: 1, a: [0, 0, 5, 4], t: '0.0.24..|0.0.42..|5.7.5...|4.6.4...|0.0.24..|7.6.4...|5.4.2...|1.2.4...', o: 'square', r: 'x-.ox-o-' },
  mimica: { b: 126, k: 65, a: [0, 4, 0, 4], t: '4.24.2.0|1.31.3..|4.24.2.4|6.4.1...|7.57.5.4|3.13.4..|2.42.4.7|4.1.0...', o: 'triangle', r: 'x.o.x.o.' },
  verdade: { b: 96, k: 55, m: 1, a: [0, 5, 3, 4], t: '0..2..4.|5..4..2.|3..5..7.|6..4..1.|7..4..2.|5..7..5.|3..2..3.|4..6..4.', o: 'triangle', r: 'x..x..o-' },
  letra: { b: 132, k: 60, a: [0, 3, 4, 0], t: '0.24.42.|3.57.53.|4.68.64.|7...4...|7.42.24.|5.35.75.|8.64.46.|7...0...', o: 'square', r: 'x-o-xxo-' },
  sumiu: { b: 88, k: 67, a: [0, 5, 1, 4], t: '7...4...|5...2...|3...5...|4.......|7...9...|7...5...|3...1...|4.......', o: 'sine', r: 'x---o---' },
  maluca: { b: 118, k: 58, a: [0, 1, 4, 0], t: '0.4.2.5.|1.5.3.6.|4.1.6.4.|7.4.2.0.|2.5.4.7.|6.3.5.1.|4.6.8.6.|7.0.7...', o: 'square', r: 'x-o-.xo-' }
};
function Musica(ctx) {
  var saida = ctx.createGain(), nome = '', passo = 0, prox = 0, chiado = ctx.createBuffer(1, 2205, 22050), d = chiado.getChannelData(0), i;
  for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  saida.gain.value = 0; saida.connect(ctx.destination);
  function nota(f, q, dur, v, tipo, ate) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, q); if (ate) o.frequency.exponentialRampToValueAtTime(ate, q + dur);
    g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + dur);
    o.connect(g); g.connect(saida); o.start(q); o.stop(q + dur + .02);
  }
  function sopro(q, dur, v) {
    var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = chiado;
    g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + dur); s.connect(g); g.connect(saida); s.start(q); s.stop(q + dur);
  }
  function altura(m, grau) { var e = m.m ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]; return 440 * Math.pow(2, (m.k + e[grau % 7] + 12 * Math.floor(grau / 7) - 69) / 12); }
  // Chamada 10 vezes por segundo: agenda as próximas notas. Sem nome, a música some aos poucos.
  return function (n, rapido, volume) {
    var agora = ctx.currentTime;
    saida.gain.setTargetAtTime(n ? volume || .16 : 0, agora, n ? .25 : .08);
    if (!n) { nome = ''; return; }
    if (n !== nome) { nome = n; passo = 0; prox = agora + .15; }
    if (prox < agora) prox = agora + .05;
    var m = MUSICAS[n], linhas = m.t.split('|'), t = 30 / (m.b * (rapido ? 1.25 : 1));
    while (prox < agora + .4) {
      var c = Math.floor(passo / 8), p = passo % 8, a = m.a[c % m.a.length], x = linhas[c % linhas.length].charAt(p), r = m.r.charAt(p);
      if (x !== '.' && x !== '') nota(altura(m, +x + 7), prox, t * 1.8, m.o === 'square' ? .16 : .42, m.o);
      if (p === 0 || p === 4) nota(altura(m, a) / 2, prox, t * 3, .5, 'triangle');
      if (p === 2 || p === 6) { nota(altura(m, a + 2), prox, t * 1.2, .13, 'triangle'); nota(altura(m, a + 4), prox, t * 1.2, .13, 'triangle'); }
      if (r === 'x') nota(120, prox, .13, .6, 'sine', 45); else if (r === 'o') sopro(prox, .09, .22); else if (r === '-') sopro(prox, .03, .1);
      passo++; prox += t;
    }
  };
}
