// Regras. A tela da TV é a dona do estado (S), que é JSON puro: dá para recarregar no meio do jogo.
// Ninguém se cadastra: quem está com o controle (ou o celular do apresentador) marca os pontos.
var ORDEM = ['foto', 'pistas', 'mimica', 'verdade', 'letra', 'sumiu', 'maluca'];
var JOGOS = {
  pistas: { nome: '3 Pistas', cel: true, curto: 'Descubra o que é. Quanto menos pistas, mais pontos.',
    como: ['A TV mostra uma pista de cada vez, da mais difícil para a mais fácil.', 'Quem souber grita. O apresentador confere a resposta escondida no celular dele.', 'Acertou na 1ª pista vale 3 pontos, na 2ª vale 2 e na 3ª vale 1. Errou? O jogo continua.'] },
  mimica: { nome: 'Mímica', cel: true, curto: 'Uma pessoa atua em silêncio e os outros adivinham.',
    como: ['O apresentador mostra a palavra no celular dele só para quem vai atuar.', 'Quem atua não fala, não faz som e não mexe os lábios.', 'Alguém acertou a tempo? Quem adivinhou ganha 1 ponto, e quem atuou também.'] },
  verdade: { nome: 'Verdade ou Mentira?', curto: 'A frase é verdadeira ou inventada? Você decide.',
    como: ['A TV mostra uma frase para o participante da vez.', 'Ele responde sozinho: verdade ou mentira?', 'A TV confere na hora e conta o porquê. Acertou, 1 ponto.'] },
  letra: { nome: 'Solta a Letra', curto: 'Grite primeiro uma palavra com a letra que saiu.',
    como: ['A TV mostra um tema e uma letra.', 'Todo mundo joga junto: grite uma palavra que comece com ela.', 'Ficou em dúvida? Pause o tempo, confira e dê o ponto a quem gritou primeiro.'] },
  foto: { nome: 'Imagem Secreta', curto: 'A imagem aparece aos poucos. Descubra o que é antes de todo mundo.',
    como: ['Uma foto escondida vai aparecendo durante 1 minuto.', 'Quem souber grita. Pause, ouça e aperte Ver resposta. Quem controla pelo celular já vê a resposta antes.', 'Acertar nos primeiros 25 segundos vale 3 pontos. Depois vale 2, e no final vale 1.'] },
  sumiu: { nome: 'O que Sumiu?', curto: 'Decore as fotos. Uma delas vai desaparecer.',
    como: ['A TV mostra várias fotos por alguns segundos. Decore todas.', 'Elas trocam de lugar e uma some.', 'Grite qual sumiu. Aperte Ver resposta e dê 1 ponto a quem acertou primeiro.'] },
  maluca: { nome: 'Letras Malucas', curto: 'As letras estão fora de ordem. Que palavra é essa?',
    como: ['A TV mostra uma dica e uma palavra com as letras misturadas.', 'Quem descobrir grita. Com o passar do tempo, algumas letras vão para o lugar certo.', 'Aperte Ver resposta para conferir e dê 1 ponto a quem acertou primeiro.'] }
};
var NIVEIS = { f: { nome: 'Fácil' }, m: { nome: 'Médio' }, d: { nome: 'Difícil' } };
var MAXIMO = 8; // participantes
var DURACAO = { nomes: ['Curta', 'Normal', 'Longa'], letra: [8, 12, 20], foto: [5, 10, 15], sumiu: [5, 10, 15], maluca: [8, 12, 20], pistas: [6, 10, 15], mimica: [2, 3, 5], verdade: [2, 3, 5] };
var POR_TIME = { mimica: 1, verdade: 1 }; // nestes, a duração conta as vezes de cada participante
var GRITA = { foto: 1, sumiu: 1, maluca: 1 }; // a TV guarda a resposta: Ver resposta e depois o ponto
var DECORAR = 12, QUANTAS = { f: 6, m: 8, d: 12 }; // O que Sumiu?: segundos para decorar e número de fotos
var TEMPO = { foto: { f: 60, m: 60, d: 60 }, sumiu: { f: 35, m: 35, d: 35 }, maluca: { f: 45, m: 45, d: 45 }, letra: { f: 35, m: 35, d: 35 }, pistas: { f: 35, m: 35, d: 35 }, mimica: { f: 45, m: 45, d: 45 }, verdade: { f: 35, m: 35, d: 35 } }; // segundos

// Fatos que também viram carta do 3 Pistas: modelo do fato -> [tipo, dica, qual parte é a resposta (0 assunto, 1 resposta)]
var CARTAS = {
  'A capital $ é #': ['Sou uma capital', 'Sou a capital $', 1],
  'O autor ou a autora de “$” é #': ['Sou um livro ou uma peça', 'Sou obra de #', 0],
  'O diretor de “$” é #': ['Sou um filme', 'Fui dirigido por #', 0],
  'Quem compôs “$” foi #': ['Sou uma música ou uma ópera', 'Sou obra de #', 0],
  'O símbolo químico $ é #': ['Sou um elemento químico', 'Meu símbolo é #', 0],
  'O país que tem $ é #': ['Sou um lugar famoso', 'Fico em #', 0],
  'O medo $ se chama #': ['Sou um medo', 'Sou o medo $', 1],
  'O médico que cuida $ é o #': ['Sou um médico', 'Cuido $', 1],
  'Na mitologia grega, $ é #': ['Sou da mitologia grega', 'Sou #', 0],
  'A palavra “$” quer dizer #': ['Sou uma palavra difícil', 'Quero dizer: #', 0],
  'O filhote $ se chama #': ['Sou um filhote', 'Sou o filhote $', 1],
  'Um grupo de $ se chama #': ['Sou um grupo', 'Sou um grupo de $', 1],
  'A moeda $ é #': ['Sou uma moeda', 'Sou o dinheiro $', 1],
  'O contrário de $ é #': ['Sou uma palavra', 'Sou o contrário de $', 1],
  'O feminino de $ é #': ['Sou uma palavra feminina', 'Meu masculino é $', 1]
};
var LETRA_TODOS = {};
// Junta o conteúdo extra, sem repetir nada dentro do mesmo nível.
(function () {
  function preenche(m, x) { return m.replace('$', function () { return x[0]; }).replace('#', function () { return x[1]; }); }
  function separa(x) { // 'assunto=certo~falso' ou só 'certo~falso'
    var i = x.lastIndexOf('='), r = x.slice(i + 1).split('~');
    return [i < 0 ? r[0] : x.slice(0, i), r[0], r[1]];
  }
  // Temas antigos que dependem de opinião ficam de fora: só vale o que dá para conferir na hora.
  var VAGO = new RegExp('^Coisa que (o|a|não|combina|lembra|dá|irrita|faz|parece|todo|só|atrapalha|ninguém|estraga|melhora|mãe|pai|irmão|professor|assusta|cansa|vicia|adulto|tira|envelhece|criança|acaba|some|aumenta|custa|valoriza|demora|cheira|é cara|dói|coça|arde|anda|some|brilha|suja|corre|cresce)( |$)' +
    '|^Coisa que se (bebe ou come|diz|fala|esconde|promete|esquece|perde|faz|pede|inventa|finge|sonha|deseja|sente|ganha|empresta|aprende|conta|leva|deixa|evita|adia|troca|quer|espera|procura|jura|apaga)( |$)' +
    '|^Coisa (em que|estranha|maior|menor|bonita|feia|nojenta|engraçada|gostosa|cara|barata|nova|velha|fofa|grande|pequena|comprida|pesada|leve|rápida|lenta|silenciosa|barulhenta|fedida|de menino|de velório|de banheiro público|da cozinha da avó)( |$)' +
    '|^(Presente|Nome para|Nome (antigo|que|de (gente|tia))|Adjetivo|Sentimento|Motivo|Desculpa|Qualidade|Defeito|Estado de|Mentira|Mania|Medo|Castigo|Assunto|Pergunta|Cantada|Apelido|Superstição|Conta para|Pecado|Título|Moda|Expressão|Aparelho|Lugar (que|onde|para)|Cidade para|Prato para|Palavra (que (o|a|resume|só|engana|impressiona|saiu)|de quem|difícil|do Enem)|Ingrediente (caro|de cozinha chique)|Comida (de fim|que (era|lembra|divide|nem|demora|criança))|Profissão (que (não|exige|dá|ninguém|todo)|antiga))( |$)' +
    '|queria|estranh|gosta|fofinho|dá medo|curto|comprido|em cinco minutos|Animal pequeno|Bicho grande|corre rápido|anda devagar|inventad' +
    '|^Palavra (bonita|engraçada|feia|fofa|chique|que (todo|vira))|começa a festa|^Nome de (tio|boneca|robô|pirata|monstro|cavalo|peixe|papagaio|ursinho|amigo|professor|princesa)|^Lugar (barulhento|silencioso|frio|quente|com fila|aonde|histórico)' +
    '|^Profissão (divertida|perigosa|do futuro|que (a |ganha))|que divide|que avó|num encontro|engorda|gases|que mora|^Verbo que cansa|que se dá |por apego|exibir|nunca se usa|sem ler|sonega|terceiriza|^Cidade cara|de hospital$|de domingo|dentes grandes|que mancha|dormir melhor|entrevista|Coisa (áspera|lisa|dura|mole|macia)$');
  Object.keys(NIVEIS).forEach(function (n) {
    var P = PALAVRAS, X = EXTRA[n], visto = {};
    function novo(jogo, x) { var k = jogo + x.toLowerCase(); if (visto[k]) return false; return visto[k] = true; }
    function pista(tipo, dica, r) {
      if (!novo('p', r)) return;
      var l = r.replace(/[^0-9A-Za-zÀ-ÿ]/g, ''), w = r.split(' ').length;
      P.pistas[n].push({ r: r, p: [tipo + (w > 1 ? ', com ' + w + ' palavras' : ', com ' + l.length + ' letras'), dica, 'Começo com ' + l.charAt(0).toUpperCase() + ' e termino com ' + l.charAt(l.length - 1).toUpperCase()] });
    }
    function tema(t, l, ok) { if ((ok || !VAGO.test(t)) && novo('l', t)) P.letra[n].push(l ? t + ':' + l : t); }
    P.pistas[n].forEach(function (c) { novo('p', c.r); });
    MIMICA[n].forEach(function (g) { g[1].split('|').forEach(function (x) { if (novo('m', x)) P.mimica[n].push({ t: g[0], p: x }); }); });
    P.letra[n] = P.letra[n].filter(function (c) { return !VAGO.test(c.split(':')[0]); });
    P.letra[n].forEach(function (c) { novo('l', c.split(':')[0]); });

    MAIS_PISTAS[n].concat(X.pistas).forEach(function (g) {
      var l = g[1].split('|').map(function (x) { var c = x.split('='); return [c[1], c[0]]; });
      l.forEach(function (c) { pista(g[0], c[0], c[1]); });
    });
    FATOS[n].concat(X.fatos, FRASES[n]).forEach(function (g) {
      var l = g[1].split('|').map(separa), c = CARTAS[g[0]];
      l.forEach(function (x) {
        if (novo('v', g[0] + x[0])) P.verdade[n].push({ m: g[0], x: x, l: l });
        if (!c) return;
        var r = x[c[2]].replace(/^(o|a|os|as|do|da|de) /, '');
        var dica = preenche(c[1], x).replace(/em o(s?) /, 'no$1 ').replace('em a ', 'na ');
        if (/ (cáfila|camelos)/.test(x.join(' ')) || r === 'trás') return; // difícil ou esquisito demais
        if (r.split(' ').some(function (w) { return w.length > 4 && dica.indexOf(w) >= 0; })) return; // entregaria a resposta
        pista(c[0], dica, r.charAt(0).toUpperCase() + r.slice(1));
      });
    });
    MAIS_LETRA[n].split('|').forEach(function (x) { x = x.split(':'); tema(x[0], x[1]); });
    MAIS_TEMAS[n].forEach(function (g) { g[1].split('|').forEach(function (x) { tema(x, g[0]); }); });
    X.temas.concat(TEMAS[n]).forEach(function (g) {
      var l = g[1].split('|');
      g[0].forEach(function (t) { l.forEach(function (x) { tema(t.replace('$', x).replace('de o ', 'do ').replace('de a ', 'da '), g[2] || 'ABCDEFLMPRST', TEMAS[n].indexOf(g) >= 0); }); });
    });
    // Só entra no jogo o tema que tem letra com 5 exemplos ou mais (LETRAS_ vem de exemplos.js).
    LETRA_TODOS[n] = P.letra[n].map(function (x) { return x.split(':')[0]; });
    P.letra[n] = LETRA_TODOS[n].filter(function (t) { return LETRAS_[t]; }).map(function (t) { return t + ':' + LETRAS_[t]; });
  });
})();
// Fotos: FOTOS[nivel] = [[tipo, 'nome=arquivo|nome=arquivo']]. O Médio e o Difícil também usam as do nível anterior.
(function () {
  PALAVRAS.foto = {}; PALAVRAS.sumiu = {}; PALAVRAS.maluca = {};
  var antes = [], visto = {}, coisas = [];
  ['f', 'm', 'd'].forEach(function (n) {
    var l = [];
    FOTOS[n].forEach(function (g) { g[1].split('|').forEach(function (x) {
      var i = x.indexOf('='), c = { r: x.slice(0, i), u: x.slice(i + 1), t: g[0] };
      if (visto[c.r.toLowerCase()]) return; visto[c.r.toLowerCase()] = 1; l.push(c);
      if (n === 'f' && !/^(Natureza|Lugar|Cachorro ou gato|Dinossauro)$/.test(g[0])) coisas.push(c);
    }); });
    PALAVRAS.foto[n] = l.concat(antes); if (n !== 'f') PALAVRAS.foto[n].proprias = l.length; antes = PALAVRAS.foto[n]; PALAVRAS.sumiu[n] = coisas;
    PALAVRAS.maluca[n] = [];
    EMBARALHA[n].forEach(function (g) { g[1].split('|').forEach(function (x) { PALAVRAS.maluca[n].push({ t: g[0], r: x }); }); });
  });
})();
function mistura(l) { for (var i = l.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[k]; l[k] = x; } return l; }
// Um fato vira frase verdadeira ou mentirosa na hora do sorteio.
function frase(c) {
  if (!c.m) return c;
  function monta(r) { return c.m.replace('$', function () { return c.x[0]; }).replace('#', function () { return r; }); }
  var certo = c.x[1], n, o;
  if (Math.random() < .5) return { q: monta(certo), v: true, e: '' };
  if (c.x[2]) n = c.x[2];
  else if (/^\d+$/.test(certo)) {
    n = +certo; o = n > 1000 ? 3 + Math.floor(Math.random() * 12) : 1 + Math.floor(Math.random() * 2);
    n = String(n > 1900 || (n > 2 && Math.random() < .5) ? n - o : n + o);
  } else { o = c.l.filter(function (x) { return x[1] !== certo; }); n = o[Math.floor(Math.random() * o.length)][1]; }
  return { q: monta(n), v: false, e: 'O certo é: ' + monta(certo) };
}

function novoEstado() { return { cod: '', tela: 'inicio', jogo: ORDEM[0], nivel: 'f', nomes: [], dur: 1, g: null, usadas: {} }; }

function Jogo(S, som, temCel) {
  function agora() { return Date.now(); }
  function tira(chave, l) {
    var u = S.usadas[chave] || (S.usadas[chave] = []), livres = [];
    var ja = {}, i; for (i = 0; i < u.length; i++) ja[u[i]] = 1;
    for (i = 0; i < l.length; i++) if (!ja[i]) livres.push(i);
    // No Médio e no Difícil, a maior parte das fotos é a do próprio nível
    var suas = l.proprias && Math.random() < .7 ? livres.filter(function (k) { return k < l.proprias; }) : []; if (suas.length) livres = suas;
    if (!livres.length) { livres = l.map(function (_, k) { return k; }); u.length = 0; }
    var x = livres[Math.floor(Math.random() * livres.length)];
    u.push(x); return l[x];
  }
  function relogio(f, s) { var g = S.g; g.f = f; g.par = 0; g.dur = s * 1000; g.fim = s ? agora() + s * 1000 : 0; }
  function carta() { return tira(S.jogo + S.nivel, PALAVRAS[S.jogo][S.nivel]); }
  function tempo() { return TEMPO[S.jogo][S.nivel]; }
  function total() { return DURACAO[S.jogo][S.dur] * (POR_TIME[S.jogo] ? S.nomes.length : 1); }
  function falta() { return !!JOGOS[S.jogo].cel && !temCel(); }

  function comecar() {
    S.tela = 'jogo'; S.g = { rod: 0, pts: [], fim: 0, par: 0 };
    for (var i = 0; i < S.nomes.length; i++) S.g.pts.push(0);
    rodada();
  }
  function rodada() {
    var g = S.g, c;
    if (g.rod >= total()) { S.tela = 'fim'; g.fim = 0; som('fim'); return; }
    g.rod++; g.ganhou = -1; g.vale = 0; g.ex = []; g.rev = false; g.time = (g.rod - 1) % S.nomes.length;
    if (S.jogo === 'mimica') { palavra(); relogio('chama', 0); }
    if (S.jogo === 'verdade') { c = frase(carta()); g.q = c.q; g.v = c.v; g.e = c.e; relogio('vale', tempo()); }
    if (S.jogo === 'pistas') { c = carta(); g.pal = c.r; g.p = c.p; g.n = 1; relogio('vale', tempo()); }
    if (S.jogo === 'letra') { sortearTema(); relogio('vale', tempo()); }
    if (GRITA[S.jogo]) { novaGrita(); return; }
    som('inicio');
  }
  // As brincadeiras com foto esperam a imagem chegar: a TV avisa com pronta(true) e só então o tempo corre.
  function novaGrita() {
    var g = S.g, c = carta(), j = S.jogo, l, i;
    g.pal = c.r; g.tipo = c.t; g.im = g.modo = g.ord = 0; g.fs = [];
    if (j === 'maluca') {
      l = c.r.split('').map(function (_, k) { return k; });
      for (i = 0; i < 30; i++) { mistura(l); if (l.every(function (k, p) { return c.r.charAt(k).toLowerCase() !== c.r.charAt(p).toLowerCase(); })) break; }
      while (l.map(function (k) { return c.r.charAt(k); }).join('').toLowerCase() === c.r.toLowerCase()) mistura(l);
      g.ord = l; relogio('vale', tempo()); som('inicio'); return;
    }
    if (j === 'foto') { g.im = c.u; g.modo = (g.rod - 1) % 3; g.ord = 1 + Math.floor(Math.random() * 1e6); }
    else {
      l = [c]; var nomes = [c.r];
      while (l.length < QUANTAS[S.nivel]) { i = PALAVRAS.sumiu[S.nivel][Math.floor(Math.random() * PALAVRAS.sumiu[S.nivel].length)]; if (nomes.indexOf(i.r) < 0) { nomes.push(i.r); l.push(i); } }
      g.im = c.u; g.fs = mistura(l.map(function (x) { return x.u; }));
    }
    relogio('carrega', 0);
  }
  function pronta(ok) {
    var g = S.g; if (!g || g.f !== 'carrega') return false;
    if (!ok) novaGrita();
    else { if (S.jogo === 'foto') relogio('vale', tempo()); else relogio('decora', DECORAR); som('inicio'); }
    return true;
  }
  function sumir() { S.g.fs = mistura(S.g.fs.slice()); relogio('vale', tempo()); som('revela'); }
  // Quanto do tempo já passou (0 a 1). Na Imagem Secreta, decide o quanto aparece e quantos pontos vale.
  function passou() { var g = S.g, r = g.par || (g.fim ? Math.max(0, g.fim - agora()) : 0); return g.f === 'carrega' ? 0 : g.f !== 'vale' || !g.dur ? 1 : 1 - Math.min(1, r / g.dur); }
  function valor() { var p; if (S.jogo === 'pistas') return 4 - S.g.n; if (S.jogo !== 'foto') return 1; p = passou(); return S.g.rev ? S.g.pv : p * tempo() < 25 ? 3 : p * tempo() < 45 ? 2 : 1; }
  function palavra() { var c = carta(); S.g.pal = c.p; S.g.tipo = c.t; }
  // Um tema só volta depois de todos os outros, e sempre com uma letra que ainda não saiu com ele.
  function sortearTema() {
    var g = S.g, l = PALAVRAS.letra[S.nivel], k = 'letra' + S.nivel, u = S.usadas[k] || (S.usadas[k] = []), vezes = {}, ja = {}, menos = 99, op = [], i, n, c;
    for (i = 0; i < u.length; i++) { ja[u[i]] = 1; n = parseInt(u[i], 10); vezes[n] = (vezes[n] || 0) + 1; }
    for (i = 0; i < l.length; i++) {
      n = vezes[i] || 0;
      if (n >= l[i].split(':')[1].length) continue;
      if (n < menos) { menos = n; op = []; }
      if (n === menos) op.push(i);
    }
    if (!op.length) { u.length = 0; return sortearTema(); }
    i = op[Math.floor(Math.random() * op.length)]; c = l[i].split(':');
    c[1] = c[1].split('').filter(function (x) { return !ja[i + x]; });
    g.tema = c[0]; g.letra = c[1][Math.floor(Math.random() * c[1].length)]; u.push(i + g.letra);
    g.ex = []; l = (EXEMPLOS.de(g.tema)[g.letra] || []).slice();
    while (l.length && g.ex.length < 10) g.ex.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]);
  }
  function ponto(t, v) {
    var g = S.g, ex = S.jogo === 'letra' && t < 0 && g.f !== 'acabou'; g.ganhou = t; g.verEx = ex; g.vale = v; if (t >= 0) { g.pts[t] += v; if (S.jogo === 'mimica') g.pts[g.time] += v; } // na Mímica, quem atuou também ganha
    som(t >= 0 ? 'certo' : 'errado'); relogio('res', S.jogo !== 'letra' ? 0 : ex ? 12 : 5);
  }
  // Exemplos: quando o tempo acaba, ou quando ninguém acerta antes disso.
  function mostraEx() { var g = S.g; return S.jogo === 'letra' && (g.f === 'acabou' || (g.f === 'res' && g.verEx)); }
  function maisPista() { S.g.n++; relogio('vale', tempo()); som('pista'); }

  // Botões que valem agora. A TV e o celular do apresentador mostram esta mesma lista.
  function acoes() {
    var g = S.g, j = S.jogo, l = [];
    function b(a, t, cls, v) { l.push({ a: a, t: t, c: cls || '', v: v === undefined ? '' : String(v) }); }
    function pausa() { if (g.par) b('continuar', 'Continuar', 'pausa'); else if (g.fim) b('pausar', 'Pausar', 'pausa'); }
    function timesB() { for (var i = 0; i < S.nomes.length; i++) if (j !== 'mimica' || i !== g.time) b('ponto', S.nomes[i], 't' + i, i); }
    if (S.tela === 'inicio') ORDEM.forEach(function (k) { b('jogo', JOGOS[k].nome, 'j-' + k, k); });
    else if (S.tela === 'ajuste') {
      Object.keys(NIVEIS).forEach(function (n) { b('nivel', NIVEIS[n].nome, 'nivel' + (n === S.nivel ? ' sel' : ''), n); });
      b('dur', DURACAO.nomes[S.dur] + ': ' + DURACAO[j][S.dur] + (POR_TIME[j] ? ' por pessoa' : ' rodadas'), 'leve'); b('nomes', S.nomes.length < 2 ? 'Adicionar participantes' : 'Participantes: ' + S.nomes.length, S.nomes.length < 2 ? 'forte' : 'leve');
      b('mus', S.mus === false ? 'Música: não' : 'Música: sim', 'leve');
      if (!falta() && S.nomes.length > 1) b('comecar', 'Começar', 'forte');
      b('voltar', 'Outro jogo', 'leve');
    } else if (S.tela === 'nomes') {
      S.nomes.forEach(function (x, i) { b('tirar', 'Tirar ' + x, 'tira', i); });
      b('pronto', S.nomes.length < 2 ? 'Voltar' : 'Pronto', 'forte');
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
        else { pausa(); timesB(); b('ponto', 'Ninguém acertou', 'claro', -1); if (g.f === 'acabou' && !g.rev) b('revelar', 'Mostrar a palavra na TV', 'claro'); }
      } else if (GRITA[j]) {
        if (g.f === 'decora') b('sumir', 'Já decorei', 'forte');
        else if (g.f !== 'carrega') {
          if (!g.rev) { pausa(); b('revelar', 'Ver resposta', 'forte'); }
          if (g.rev || temCel()) { timesB(); b('ponto', 'Ninguém acertou', 'claro', -1); } // com celular, o apresentador já sabe a resposta
        }
      } else if (j === 'verdade') { pausa(); b('palpite', 'Verdade', 'sim', 1); b('palpite', 'Mentira', 'nao', 0); }
      else { pausa(); timesB(); b('ponto', 'Ninguém', 'claro', -1); b('trocar', 'Trocar', 'leve'); }
      b('ajuste', 'Encerrar', 'leve');
    }
    return l;
  }

  function adicionar(v) { // o nome vem do teclado da TV ou do celular
    v = v.replace(/[<>&"]/g, '').replace(/\s+/g, ' ').replace(/^ | $/g, '').slice(0, 12).replace(/ $/, '');
    if ((S.tela !== 'nomes' && S.tela !== 'ajuste') || !v || S.nomes.length >= MAXIMO || S.nomes.some(function (x) { return x.toLowerCase() === v.toLowerCase(); })) return false;
    S.nomes.push(v.charAt(0).toUpperCase() + v.slice(1)); return true;
  }
  function agir(a, v) {
    v = v === undefined || v === null ? '' : String(v);
    if (a === 'atras') { // tecla Voltar do controle
      if (S.tela === 'inicio') return false;
      a = S.tela === 'ajuste' ? 'inicio' : 'ajuste';
    } else if (a === 'add') return adicionar(v);
    else if (!acoes().some(function (x) { return x.a === a && x.v === v; })) return false;
    var g = S.g;
    if (a === 'jogo') { S.jogo = v; S.tela = 'ajuste'; }
    else if (a === 'nivel') S.nivel = v;
    else if (a === 'dur') S.dur = (S.dur + 1) % 3;
    else if (a === 'nomes') S.tela = 'nomes';
    else if (a === 'tirar') S.nomes.splice(+v, 1);
    else if (a === 'pronto') S.tela = 'ajuste';
    else if (a === 'comecar') comecar();
    else if (a === 'voltar' || a === 'inicio') { S.tela = 'inicio'; S.g = null; }
    else if (a === 'ajuste') { S.tela = 'ajuste'; S.g = null; }
    else if (a === 'seguir') rodada();
    else if (a === 'pausar') { g.par = Math.max(1, g.fim - agora()); g.fim = 0; som('pausa'); }
    else if (a === 'continuar') { g.fim = agora() + g.par; g.par = 0; som('volta'); }
    else if (a === 'trocar') { if (S.jogo === 'letra') { sortearTema(); relogio('vale', tempo()); } else palavra(); som('pista'); }
    else if (a === 'pista') maisPista();
    else if (a === 'mus') S.mus = S.mus === false;
    else if (a === 'sumir') sumir();
    else if (a === 'revelar') { g.pv = valor(); g.rev = true; if (g.f !== 'res') relogio('acabou', 0); som('revela'); }
    else if (a === 'atuar') { relogio('vale', tempo()); som('inicio'); }
    else if (a === 'palpite') { g.palpite = v; ponto((v === '1') === g.v ? g.time : -1, 1); }
    else if (a === 'ponto') { v = +v; g.vale = valor(); if (GRITA[S.jogo]) g.rev = true; ponto(v, g.vale); }
    return true;
  }

  function tique() {
    var g = S.g;
    if (S.tela !== 'jogo' || !g || !g.fim || agora() < g.fim) return false;
    if (g.f === 'res') rodada();
    else if (g.f === 'decora') sumir();
    else if (S.jogo === 'pistas' && g.n < 3) maisPista();
    else { relogio('acabou', 0); som('acabou'); } // quem conduz decide se valeu
    return true;
  }
  return { agir: agir, tique: tique, acoes: acoes, total: total, falta: falta, mostraEx: mostraEx, pronta: pronta, passou: passou, valor: valor };
}
