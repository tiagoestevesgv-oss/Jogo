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
