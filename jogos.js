// Regras. A tela da TV é a dona do estado (S), que é JSON puro: dá para recarregar no meio do jogo.
// Ninguém se cadastra: quem está com o controle (ou o celular do apresentador) marca os pontos.
var ORDEM = ['quiz', 'geo', 'foto', 'pistas', 'mimica', 'verdade', 'letra', 'sumiu', 'maluca'];
var JOGOS = {
  quiz: { nome: 'Quiz', curto: 'Perguntas com alternativas. Uma delas é bem maluca!',
    como: ['Cada pergunta é para um participante. Leia bem alto.', 'Ele escolhe uma das alternativas. Acertou, 2 pontos.', 'Errou ou o tempo acabou? O próximo tenta roubar a pergunta por 1 ponto.'] },
  geo: { nome: 'Volta ao Mundo', curto: 'De que país é essa bandeira? Descubra o continente, o país e a capital.',
    como: ['Cada bandeira é de um participante. São 4 perguntas, com 30 segundos cada.', 'Continente vale 1 ponto, país vale 2, capital vale 3 e a curiosidade vale 4.', 'Errou uma? Continue: as outras perguntas ainda valem pontos.'] },
  pistas: { nome: '3 Pistas', cel: true, curto: 'Descubra o que é. Quanto menos pistas, mais pontos.',
    como: ['A TV mostra uma pista de cada vez, da mais difícil para a mais fácil.', 'Quem souber grita. O apresentador confere a resposta escondida no celular dele.', 'Acertou na 1ª pista vale 3 pontos, na 2ª vale 2 e na 3ª vale 1. Errou? O jogo continua.'] },
  mimica: { nome: 'Mímica', cel: true, curto: 'Uma pessoa atua em silêncio e os outros adivinham.',
    como: ['O apresentador mostra a palavra no celular dele só para quem vai atuar.', 'Quem atua não fala, não faz som e não mexe os lábios.', 'Alguém acertou a tempo? Quem adivinhou ganha 1 ponto, e quem atuou também.'] },
  verdade: { nome: 'Verdade ou Mentira?', curto: 'A frase é verdadeira ou inventada? Você decide.',
    como: ['A TV mostra uma frase para o participante da vez.', 'Ele responde sozinho: verdade ou mentira?', 'A TV confere na hora e conta o porquê. Acertou, 1 ponto.'] },
  letra: { nome: 'Solta a Letra', curto: 'Grite primeiro uma palavra com a letra que saiu.',
    como: ['A TV mostra o que falar e uma letra. Por exemplo: um animal com a letra G.', 'Todo mundo joga junto. Quem grita primeiro uma palavra certa, como gato, ganha.', 'Ficou em dúvida? Pause o tempo, confira e dê o ponto a quem gritou primeiro.'] },
  foto: { nome: 'Imagem Secreta', curto: 'A imagem aparece aos poucos. Descubra o que é antes de todo mundo.',
    como: ['Uma foto escondida vai aparecendo durante 1 minuto.', 'Quem souber grita. Pause, ouça e aperte Ver resposta. Quem controla pelo celular já vê a resposta antes.', 'Acertar nos primeiros 25 segundos vale 3 pontos. Depois vale 2, e no final vale 1.'] },
  sumiu: { nome: 'O que Sumiu?', curto: 'Decore os animais, as bandeiras e as comidas. Um deles vai desaparecer.',
    como: ['A TV mostra animais, bandeiras, comidas ou objetos por alguns segundos. Decore todos.', 'Eles trocam de lugar e um some.', 'Grite o nome do que sumiu. Aperte Ver resposta e dê 1 ponto a quem acertou primeiro.'] },
  maluca: { nome: 'Letras Malucas', curto: 'As letras estão fora de ordem. Que palavra é essa?',
    como: ['A TV mostra uma dica e uma palavra com as letras misturadas.', 'Quem descobrir grita. Com o passar do tempo, algumas letras vão para o lugar certo.', 'Aperte Ver resposta para conferir e dê 1 ponto a quem acertou primeiro.'] }
};
var NIVEIS = { f: { nome: 'Fácil' }, m: { nome: 'Médio' }, d: { nome: 'Difícil' } };
var MAXIMO = 8; // participantes
var DURACAO = { nomes: ['Curta', 'Normal', 'Longa'], letra: [8, 12, 20], quiz: [3, 5, 8], geo: [1, 2, 4], foto: [5, 10, 15], sumiu: [5, 10, 15], maluca: [8, 12, 20], pistas: [6, 10, 15], mimica: [2, 3, 5], verdade: [2, 3, 5] };
var POR_TIME = { quiz: 1, geo: 1, mimica: 1, verdade: 1 }; // nestes, a duração conta as vezes de cada participante
var GRITA = { foto: 1, sumiu: 1, maluca: 1 }; // a TV guarda a resposta: Ver resposta e depois o ponto
var ROUBO = 20, OPCOES = { f: 3, m: 4, d: 4 }; // Quiz: segundos para quem tenta roubar e número de alternativas
var DECORAR = 12, QUANTAS = { f: 6, m: 8, d: 12 }; // O que Sumiu?: segundos para decorar e número de fotos
var TEMPO = { geo: { f: 30, m: 30, d: 30 }, quiz: { f: 35, m: 35, d: 35 }, foto: { f: 60, m: 60, d: 60 }, sumiu: { f: 35, m: 35, d: 35 }, maluca: { f: 45, m: 45, d: 45 }, letra: { f: 35, m: 35, d: 35 }, pistas: { f: 35, m: 35, d: 35 }, mimica: { f: 45, m: 45, d: 45 }, verdade: { f: 35, m: 35, d: 35 } }; // segundos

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
function semAcento(x) { return x.normalize ? x.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : x.replace(/[áàâã]/gi, 'a').replace(/[éê]/gi, 'e').replace(/í/gi, 'i').replace(/[óôõ]/gi, 'o').replace(/ú/gi, 'u').replace(/ç/gi, 'c'); }
function porLetra(l) { var o = {}; l.split(',').forEach(function (p) { var c = semAcento(p.charAt(0)).toUpperCase(); (o[c] = o[c] || []).push(p); }); return o; }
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
    var P = PALAVRAS, X = EXTRA[n], visto = {}, vez = 0;
    function novo(jogo, x) { var k = jogo + x.toLowerCase(); if (visto[k]) return false; return visto[k] = true; }
    function pista(tipo, dica, r) {
      if (n === 'f' || !novo('p', r)) return; // as do Fácil foram escritas uma a uma, em dicas.js
      var l = r.replace(/[^0-9A-Za-zÀ-ÿ]/g, ''), w = r.split(' ').length;
      P.pistas[n].push({ r: r, p: [tipo + primeira(l, w, vez), dica, ultima(r, l, w, vez)] }); vez++;
    }
    function primeira(l, w, i) { // a primeira pista muda de jeito para não ficar sempre igual
      var c = l.charAt(Math.floor(l.length / 2)).toUpperCase();
      return ['', w > 1 ? ', com ' + w + ' palavras' : ', com ' + l.length + ' letras', '. Meu nome começa com ' + (/^[aeiouà-ü]/i.test(l) ? 'vogal' : 'consoante'), '. No meio do meu nome tem a letra ' + c][i % 4];
    }
    function ultima(r, l, w, i) {
      var op = ['Começo com ' + l.charAt(0).toUpperCase() + ' e termino com ' + l.charAt(l.length - 1).toUpperCase()];
      if (w === 1 && l.length > 5) op.push('Meu nome começa com “' + l.slice(0, 3).toUpperCase() + '”', 'Meu nome termina com “' + l.slice(-3).toUpperCase() + '”');
      if (r.length < 15 && l.length > 3) op.push('Complete: ' + r.toUpperCase().split(' ').map(function (p) { return p.split('').map(function (x, k) { return k % 2 && /[0-9A-Za-zÀ-ÿ]/.test(x) ? '_' : x; }).join(' '); }).join('   '));
      if (w > 1) op.push('Minhas iniciais: ' + r.split(' ').filter(function (x) { return /^[0-9A-ZÀ-Ý]/.test(x) || x.length > 3; }).map(function (x) { return x.charAt(0).toUpperCase(); }).join('. ') + '.');
      return op[Math.floor(i * 7 / 3) % op.length];
    }
    function tema(t, l, ok) { if ((ok || !VAGO.test(t)) && novo('l', t)) P.letra[n].push(l ? t + ':' + l : t); }
    P.pistas[n].forEach(function (c) { novo('p', c.r); });
    if (n === 'f') DICAS_F.forEach(function (x) { var i = x.indexOf('='), r = x.slice(0, i); if (novo('p', r)) P.pistas.f.push({ r: r, p: x.slice(i + 1).split('|') }); });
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
    if (n === 'f') { // comandos claros, em letra-facil.js; e só fatos que criança de 6 anos entende
      P.letra.f = Object.keys(LETRA_F).map(function (t) { return t + ':' + Object.keys(porLetra(LETRA_F[t])).join(''); });
      P.verdade.f = P.verdade.f.filter(function (c) { return !c.m || !(/^(\$ é a capital|O estado \$ fica|A sigla do estado|\$ fica no estado|\$ é muito ligado à cultura|A língua mais falada)/.test(c.m) || (c.m === '$ fica #' && /América|Europa|África|Ásia|Oceania/.test(c.x[1])) || c.x[0] === 'camelos'); });
    }
  });
})();
// Fotos: FOTOS[nivel] = [[tipo, 'nome=arquivo|nome=arquivo']]. O Médio e o Difícil também usam as do nível anterior.
// No Fácil entram ainda letras, números, formas e cores, desenhados na hora: 'd:tipo:valor'.
var CORES = { vermelho: '#e3263e', azul: '#1f6fe0', amarelo: '#ffd23f', verde: '#1c9a4b', laranja: '#ff8a1f', rosa: '#ff7fb6', roxo: '#7a2bd0', marrom: '#7b4a21', preto: '#1b1b1f', branco: '#ffffff', cinza: '#9a9aa5', bege: '#e8d3a9' };
var FORMAS = { 'Círculo': '<circle cx="150" cy="120" r="85"/>', 'Quadrado': '<path d="M70 40h160v160H70z"/>', 'Triângulo': '<path d="M150 30l100 175H50z"/>', 'Retângulo': '<path d="M35 65h230v110H35z"/>', 'Estrela': '<path d="M150 22l28 65 71 6-54 47 17 69-62-37-62 37 17-69-54-47 71-6z"/>', 'Coração': '<path d="M150 208C70 150 45 120 45 85c0-55 75-68 105-18 30-50 105-37 105 18 0 35-25 65-105 123z"/>', 'Losango': '<path d="M150 25l80 95-80 95-80-95z"/>', 'Meia-lua': '<path d="M185 28a95 95 0 1 0 0 184 78 78 0 0 1 0-184z"/>', 'Cruz': '<path d="M120 30h60v60h60v60h-60v60h-60v-60H60V90h60z"/>', 'Seta': '<path d="M40 95h120V45l105 75-105 75v-50H40z"/>', 'Oval': '<ellipse cx="150" cy="120" rx="115" ry="72"/>', 'Espiral': '<path d="M150 120c0-14 22-14 22 6s-40 24-44-6 34-54 64-26 14 90-46 88-90-60-62-112 100-54 134-20" fill="none" stroke-width="16" stroke-linecap="round"/>' };
function desenho(u) {
  var p = u.split(':'), v = p[2], c = ['#e3263e', '#1f6fe0', '#1c9a4b', '#7a2bd0', '#ff7a1f'][(v.charCodeAt(0) + v.length) % 5], d;
  if (p[1] === 'c') d = '<path d="M60 130C40 60 110 20 160 35c60-20 110 30 90 85 20 60-50 100-100 80-50 20-90-20-90-70z" fill="' + CORES[v] + '" stroke="#20123a" stroke-width="' + (v === 'branco' ? 5 : 0) + '"/>';
  else if (p[1] === 'f') d = '<g fill="' + c + '" stroke="' + (v === 'Espiral' ? c : 'none') + '">' + FORMAS[v] + '</g>';
  else d = '<text x="150" y="192" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="' + (v.length > 1 ? 180 : 205) + '" fill="' + c + '">' + v + '</text>';
  return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="720" viewBox="0 0 300 240"><path d="M0 0h300v240H0z" fill="#fff"/>' + d + '</svg>');
}
// Temas do O que Sumiu?: [tipos de foto, 'Decorem ...', 'Que ... sumiu?', peso no sorteio]
var GRUPOS = [
  [/^(Animal|Raça|Cachorro ou gato|Dinossauro)$/, 'os animais', 'Que animal', 6], [/^Bandeira$/, 'as bandeiras', 'Que bandeira', 5], [/^Comida$/, 'as comidas', 'Que comida', 3],
  [/^(Objeto|Objeto ou ciência)$/, 'os objetos', 'Que objeto', 3], [/^Transporte$/, 'os meios de transporte', 'Que transporte', 2], [/^(Natureza|Planta)$/, 'as coisas da natureza', 'O que', 2],
  [/^(Lugar|Lugar famoso|Lugar do Brasil|Capital)$/, 'os lugares', 'Que lugar', 2], [/^Letra$/, 'as letras', 'Que letra', 2], [/^Número$/, 'os números', 'Que número', 2], [/^Forma$/, 'as formas', 'Que forma', 1.5], [/^Cor$/, 'as cores', 'Que cor', 1.5],
  [/^Esporte$/, 'os esportes', 'Que esporte', 1], [/^Música$/, 'os instrumentos', 'Que instrumento', 1], [/^Roupa$/, 'as roupas', 'Que roupa', 1], [/^Obra de arte$/, 'as obras de arte', 'Que obra', 1]
];
(function () {
  PALAVRAS.foto = {}; PALAVRAS.sumiu = {}; PALAVRAS.maluca = {};
  var antes = [], visto = {}, des = [], i;
  for (i = 0; i < 26; i++) des.push(['Letra', 'Letra ' + String.fromCharCode(65 + i), 'd:l:' + String.fromCharCode(65 + i)]);
  for (i = 0; i <= 20; i++) des.push(['Número', 'Número ' + i, 'd:n:' + i]);
  Object.keys(FORMAS).forEach(function (f) { des.push(['Forma', f, 'd:f:' + f]); });
  des = des.map(function (x) { return { t: x[0], r: x[1], u: x[2] }; });
  function comGrupo(l) { return l.filter(function (c) { for (var k = 0; k < GRUPOS.length; k++) if (GRUPOS[k][0].test(c.t)) { c.g = k; return true; } return false; }); }
  ['f', 'm', 'd'].forEach(function (n) {
    var l = [];
    FOTOS[n].forEach(function (g) { g[1].split('|').forEach(function (x) {
      var i = x.indexOf('='), c = { r: x.slice(0, i), u: x.slice(i + 1), t: g[0] };
      if (visto[c.r.toLowerCase()]) return; visto[c.r.toLowerCase()] = 1; l.push(c);
    }); });
    PALAVRAS.foto[n] = l.concat(antes); if (n !== 'f') PALAVRAS.foto[n].proprias = l.length; antes = PALAVRAS.foto[n];
    PALAVRAS.sumiu[n] = comGrupo(n === 'f' ? l.concat(des, Object.keys(CORES).map(function (x) { return { t: 'Cor', r: x.charAt(0).toUpperCase() + x.slice(1), u: 'd:c:' + x }; })) : PALAVRAS.foto[n]);
    if (n === 'f') PALAVRAS.foto.f = l.concat(des); // letras e números só no Fácil
    PALAVRAS.maluca[n] = [];
    EMBARALHA[n].forEach(function (g) { g[1].split('|').forEach(function (x) { PALAVRAS.maluca[n].push({ t: g[0], r: x }); }); });
  });
})();
// Quiz: as perguntas escritas à mão vêm primeiro na lista (saem mais vezes); as outras nascem dos fatos do Verdade ou Mentira.
(function () {
  function baixa(x) { return x.replace(/^(O|A|Os|As|Um|Uma) /, function (a) { return a.toLowerCase(); }).replace(/,$/, ''); }
  function alta(x) { return x.replace(/^(["“]?)(.)/, function (_, a, b) { return a + b.toUpperCase(); }); }
  function palavras(x) { return semAcento(x).toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 4; }); }
  function parecidas(a, b) { var p = palavras(b); return palavras(a).some(function (w) { return p.indexOf(w) >= 0; }); }
  PALAVRAS.quiz = {};
  Object.keys(NIVEIS).forEach(function (n) {
    var l = QUIZ_MAO[n].map(function (x) { var a = x.indexOf('='), b = x.indexOf('#'), o = x.slice(a + 1, b).split('~'); return { q: x.slice(0, a), c: o[0], w: o.slice(1), k: x.slice(b + 1) }; }), grupos = {}, visto = {};
    l.proprias = l.length;
    PALAVRAS.verdade[n].forEach(function (c) { if (c.m) (grupos[c.m] = grupos[c.m] || []).push(c.x); });
    MOLDES[n].forEach(function (m) {
      var tira = m[3] ? new RegExp(m[3], 'i') : null;
      function limpa(x) { x = x.replace(/,$/, ''); return alta(tira ? x.replace(tira, '') : x); }
      (grupos[m[0]] || []).forEach(function (x) {
        var q = alta(m[1].replace('$', function () { return /contrário/.test(m[0]) ? x[0].toLowerCase() : /“\$”/.test(m[1]) ? x[0] : baixa(x[0]); }).replace('#', function () { return x[1]; })), c = limpa(x[m[2]]), w = [], outro = 1 - m[2], pior = [];
        if (/^Entre/.test(m[0])) w = x[0].split(/, | e /).filter(function (y) { return y !== x[1]; }).map(limpa);
        else if (parecidas(q, c) || x[0] === 'A Antártida') return;
        else if (!/^\d+( |$)/.test(c)) grupos[m[0]].forEach(function (y) {
          var o = limpa(y[m[2]]);
          if (y[outro] === x[outro] || o === c || w.indexOf(o) >= 0 || pior.indexOf(o) >= 0 || (/conhecid/.test(m[0]) && /voar|rápido|forte/.test(o)) || (/Nas histórias/.test(m[0]) && /fundo do mar/i.test(o))) return;
          if (parecidas(o, c) || (outro === 1 && parecidas(y[1], x[1]))) pior.push(o); else w.push(o);
        });
        if (m[2] === 1 && x[2] && w.length && !/^Entre/.test(m[0])) { w = w.filter(function (y) { return y !== limpa(x[2]); }); w.certeira = limpa(x[2]); }
        var falta = OPCOES[n] - 1 - w.length - (w.certeira ? 1 : 0) - (m[4] ? 1 : 0);
        if (w.length && falta > 0) w = w.concat(pior.slice(0, falta));
        if ((!w.length && !/^\d/.test(c)) || (w.length && falta > pior.length) || visto[q + c]) return;
        visto[q + c] = 1; l.push({ q: q, c: c, w: w, b: m[4], k: '' });
      });
    });
    PALAVRAS.quiz[n] = l;
  });
})();
// Sorteia as alternativas: { q, op: [...], ok: posição da certa }
function perguntar(c, n) {
  var quer = OPCOES[n] - 1, w = [], l = mistura(c.w.slice()), num = /^(\d+)(.*)$/.exec(c.c), v, d;
  if (c.k) w = c.w.slice();
  else if (num && !c.w.length) {
    v = +num[1]; d = v > 1000 ? [3, 7, 12, 18, 25] : v > 60 ? [2, 5, 10, 20, 12] : v > 20 ? [1, 2, 5, 10] : v > 5 ? [1, 2, 3] : [1, 2, 3, 4];
    d = mistura(d.concat(d.map(function (x) { return -x; }))).filter(function (x) { return v + x > (num[2] ? 1 : 0) && (v < 1901 || v + x < 2026); });
    w = d.slice(0, quer).map(function (x) { return v + x + num[2]; });
  } else {
    if (c.w.certeira) w.push(c.w.certeira);
    while (l.length && w.length < quer) w.push(l.pop());
    if (c.b && (w.length < quer || Math.random() < .5)) w[Math.min(w.length, quer - 1)] = c.b;
  }
  l = mistura([c.c].concat(w)); return { q: c.q, op: l, ok: l.indexOf(c.c) };
}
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
  function tira(chave, l, serve) { // serve: só entre as cartas que passarem neste filtro
    var u = S.usadas[chave] || (S.usadas[chave] = []), livres = [];
    var ja = {}, i; for (i = 0; i < u.length; i++) ja[u[i]] = 1;
    for (i = 0; i < l.length; i++) if (!ja[i] && (!serve || serve(l[i]))) livres.push(i);
    // No Médio e no Difícil, a maior parte das fotos é a do próprio nível; no Quiz, a maior parte é a das perguntas escritas à mão
    var suas = l.proprias && Math.random() < .7 ? livres.filter(function (k) { return k < l.proprias; }) : []; if (suas.length) livres = suas;
    if (!livres.length) { livres = l.map(function (_, k) { return k; }); u.length = 0; }
    var x = livres[Math.floor(Math.random() * livres.length)];
    u.push(x); return l[x];
  }
  function relogio(f, s) { var g = S.g; g.f = f; g.par = 0; g.dur = s * 1000; g.fim = s ? agora() + s * 1000 : 0; }
  // O que Sumiu?: primeiro o tema da rodada (animais, bandeiras...), depois a foto que vai sumir. Não repete o tema da rodada anterior.
  function cartaTema() {
    var l = PALAVRAS.sumiu[S.nivel], k = 'sumiu' + S.nivel, u = S.usadas[k] || [], ja = {}, cont = {}, op = [], soma = 0, i, r;
    for (i = 0; i < u.length; i++) ja[u[i]] = 1;
    for (i = 0; i < l.length; i++) { r = cont[l[i].g] = cont[l[i].g] || [0, 0]; r[0]++; if (!ja[i]) r[1]++; }
    Object.keys(cont).forEach(function (g) { if (cont[g][0] >= QUANTAS[S.nivel] && cont[g][1]) op.push(+g); });
    if (op.length > 1) op = op.filter(function (g) { return g !== S.g.gr; });
    if (!op.length) return tira(k, l);
    op.forEach(function (g) { soma += GRUPOS[g][3]; }); r = Math.random() * soma;
    for (i = 0; i < op.length - 1; i++) { r -= GRUPOS[op[i]][3]; if (r < 0) break; }
    return tira(k, l, function (c) { return c.g === op[i]; });
  }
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
    if (S.jogo === 'quiz') { c = carta(); g.k = c.k; c = perguntar(c, S.nivel); g.q = c.q; g.op = c.op; g.ok = c.ok; g.fora = []; g.n = 1; g.vez = g.time; relogio('vale', tempo()); }
    if (S.jogo === 'geo') { bandeira(); return; }
    if (S.jogo === 'verdade') { c = frase(carta()); g.q = c.q; g.v = c.v; g.e = c.e; relogio('vale', tempo()); }
    if (S.jogo === 'pistas') { c = carta(); g.pal = c.r; g.p = c.p; g.n = 1; relogio('vale', tempo()); }
    if (S.jogo === 'letra') { sortearTema(); relogio('vale', tempo()); }
    if (GRITA[S.jogo]) { novaGrita(); return; }
    som('inicio');
  }
  // As brincadeiras com foto esperam a imagem chegar: a TV avisa com pronta(true) e só então o tempo corre.
  function novaGrita() {
    var g = S.g, j = S.jogo, c = j === 'sumiu' ? cartaTema() : carta(), l, i, v;
    g.pal = c.r; g.tipo = c.t; g.im = g.modo = g.ord = 0; g.fs = [];
    if (j === 'maluca') {
      l = c.r.split('').map(function (_, k) { return k; });
      for (i = 0; i < 30; i++) { mistura(l); if (l.every(function (k, p) { return c.r.charAt(k).toLowerCase() !== c.r.charAt(p).toLowerCase(); })) break; }
      while (l.map(function (k) { return c.r.charAt(k); }).join('').toLowerCase() === c.r.toLowerCase()) mistura(l);
      g.ord = l; relogio('vale', tempo()); som('inicio'); return;
    }
    if (j === 'foto') { g.im = c.u; g.modo = (g.rod - 1) % 3; g.ord = 1 + Math.floor(Math.random() * 1e6); }
    else {
      g.gr = c.g; v = mistura(PALAVRAS.sumiu[S.nivel].filter(function (x) { return x.g === c.g && x !== c; }));
      l = [c].concat(v.slice(0, QUANTAS[S.nivel] - 1));
      g.im = c.u; g.fs = mistura(l.map(function (x) { return x.u; })); g.nm = {}; l.forEach(function (x) { g.nm[x.u] = /^d:[ln]/.test(x.u) ? '' : x.r.replace(/^Bandeira d[aoe]s? /, ''); });
    }
    relogio('carrega', 0);
  }
  // Volta ao Mundo: um país só volta depois de todos os outros do nível, e sempre com outra curiosidade.
  function bandeira() {
    var g = S.g, l = GEO.lista[S.nivel], k = 'geo' + S.nivel, u = S.usadas[k] || (S.usadas[k] = []), ja = {}, vezes = {}, livres = {}, menos = 1e9, op = [], i, p, c, mao;
    for (i = 0; i < u.length; i++) { ja[u[i]] = 1; p = l[u[i]].p; vezes[p] = (vezes[p] || 0) + 1; }
    for (i = 0; i < l.length; i++) if (!ja[i]) (livres[l[i].p] = livres[l[i].p] || []).push(i);
    Object.keys(livres).forEach(function (x) { var n = vezes[x] || 0; if (n < menos) { menos = n; op = []; } if (n === menos) op.push(x); });
    if (!op.length) { u.length = 0; return bandeira(); }
    if (op.length > 1) op = op.filter(function (x) { return +x !== g.pa; });
    p = op[Math.floor(Math.random() * op.length)]; op = livres[p];
    if (S.nivel === 'f') { c = op.filter(function (x) { return !/^(com|lug|cid)$/.test(l[x].t); }); if (c.length) op = c; } // no Fácil, nomes difíceis ficam por último
    mao = op.filter(function (x) { return l[x].t === 'mao'; });
    if (mao.length && Math.random() < .7) op = mao;
    else { c = l[op[Math.floor(Math.random() * op.length)]].t; mao = {}; op.forEach(function (x) { mao[l[x].t] = 1; }); c = Object.keys(mao); c = c[Math.floor(Math.random() * c.length)]; op = op.filter(function (x) { return l[x].t === c; }); } // primeiro o assunto, depois a pergunta
    i = op[Math.floor(Math.random() * op.length)]; u.push(i);
    g.pa = +p; g.cu = i; g.im = GEO.paises[p].u; g.n = 0; g.fez = []; g.fora = []; relogio('carrega', 0);
  }
  function etapa(n) {
    var g = S.g, x = n < 4 ? GEO.etapa(g.pa, n, S.nivel) : GEO.curiosidade(GEO.lista[S.nivel][g.cu], S.nivel);
    g.n = n; g.q = x.q; g.op = x.op; g.ok = x.ok; g.k = x.k; g.fora = []; g.ganhou = -1; g.vale = 0; relogio('vale', tempo()); som(n === 1 ? 'inicio' : 'pista');
  }
  function proxima() { if (S.jogo === 'geo' && S.g.n < 4) etapa(S.g.n + 1); else rodada(); }
  function pronta(ok) {
    var g = S.g; if (!g || g.f !== 'carrega') return false;
    if (S.jogo === 'geo') { if (ok) etapa(1); else bandeira(); return true; }
    if (!ok) novaGrita();
    else { if (S.jogo === 'foto') relogio('vale', tempo()); else relogio('decora', DECORAR); som('inicio'); }
    return true;
  }
  function sumir() { S.g.fs = mistura(S.g.fs.slice()); relogio('vale', tempo()); som('revela'); }
  // Quanto do tempo já passou (0 a 1). Na Imagem Secreta, decide o quanto aparece e quantos pontos vale.
  function passou() { var g = S.g, r = g.par || (g.fim ? Math.max(0, g.fim - agora()) : 0); return g.f === 'carrega' ? 0 : g.f !== 'vale' || !g.dur ? 1 : 1 - Math.min(1, r / g.dur); }
  function valor() { var p; if (S.jogo === 'pistas') return 4 - S.g.n; if (S.jogo === 'quiz') return 3 - S.g.n; if (S.jogo === 'geo') return S.g.n; if (S.jogo !== 'foto') return 1; p = passou(); return S.g.rev ? S.g.pv : p * tempo() < 25 ? 3 : p * tempo() < 45 ? 2 : 1; }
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
    g.ex = []; l = ((S.nivel === 'f' ? porLetra(LETRA_F[g.tema]) : EXEMPLOS.de(g.tema))[g.letra] || []).slice();
    while (l.length && g.ex.length < 10) g.ex.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]);
    g.tema = (g.tema.charAt(0).toUpperCase() + g.tema.slice(1)).replace(/^Palavra sobre /, 'Palavra que lembra ');
  }
  function ponto(t, v) {
    var g = S.g, ex = S.jogo === 'letra' && t < 0 && g.f !== 'acabou'; g.ganhou = t; g.verEx = ex; g.vale = v; if (t >= 0) { g.pts[t] += v; if (S.jogo === 'mimica') g.pts[g.time] += v; } // na Mímica, quem atuou também ganha
    som(t >= 0 ? 'certo' : 'errado'); relogio('res', S.jogo !== 'letra' ? 0 : ex ? 12 : 5);
  }
  // Quiz: errou ou acabou o tempo na primeira vez, o próximo participante tenta por 1 ponto.
  function responder(i) {
    var g = S.g; if (i >= 0) g.fora.push(i);
    if (S.jogo === 'geo') { if (i === g.ok) g.fora = []; g.fez.push(i === g.ok ? g.n : 0); ponto(i === g.ok ? g.time : -1, i === g.ok ? g.n : 0); if (g.n < 4) relogio('res', 5); return; } // segue sozinho para a próxima pergunta
    if (i === g.ok) { g.fora.pop(); ponto(g.vez, valor()); }
    else if (g.n === 1) { g.n = 2; g.vez = (g.vez + 1) % S.nomes.length; relogio('vale', ROUBO); som('errado'); }
    else ponto(-1, 0);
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
        b('seguir', j !== 'geo' ? 'Próxima' : g.n < 4 ? 'Próxima pergunta' : g.rod < total() ? 'Próxima bandeira' : 'Ver o resultado', 'forte');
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
      } else if (j === 'geo' && g.f === 'carrega') { /* esperando a bandeira */ }
      else if (j === 'quiz' || j === 'geo') { g.op.forEach(function (x, i) { if (g.fora.indexOf(i) < 0) b('resp', 'ABCD'.charAt(i) + ') ' + x, 'op o' + i, i); }); pausa(); }
      else if (j === 'verdade') { pausa(); b('palpite', 'Verdade', 'sim', 1); b('palpite', 'Mentira', 'nao', 0); }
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
    else if (a === 'seguir') proxima();
    else if (a === 'pausar') { g.par = Math.max(1, g.fim - agora()); g.fim = 0; som('pausa'); }
    else if (a === 'continuar') { g.fim = agora() + g.par; g.par = 0; som('volta'); }
    else if (a === 'trocar') { if (S.jogo === 'letra') { sortearTema(); relogio('vale', tempo()); } else palavra(); som('pista'); }
    else if (a === 'pista') maisPista();
    else if (a === 'mus') S.mus = S.mus === false;
    else if (a === 'sumir') sumir();
    else if (a === 'revelar') { g.pv = valor(); g.rev = true; if (g.f !== 'res') relogio('acabou', 0); som('revela'); }
    else if (a === 'atuar') { relogio('vale', tempo()); som('inicio'); }
    else if (a === 'resp') responder(+v);
    else if (a === 'palpite') { g.palpite = v; ponto((v === '1') === g.v ? g.time : -1, 1); }
    else if (a === 'ponto') { v = +v; g.vale = valor(); if (GRITA[S.jogo]) g.rev = true; ponto(v, g.vale); }
    return true;
  }

  function tique() {
    var g = S.g;
    if (S.tela !== 'jogo' || !g || !g.fim || agora() < g.fim) return false;
    if (g.f === 'res') proxima();
    else if (g.f === 'decora') sumir();
    else if (S.jogo === 'pistas' && g.n < 3) maisPista();
    else if (S.jogo === 'quiz' || S.jogo === 'geo') responder(-1);
    else { relogio('acabou', 0); som('acabou'); } // quem conduz decide se valeu
    return true;
  }
  return { agir: agir, tique: tique, acoes: acoes, total: total, falta: falta, mostraEx: mostraEx, pronta: pronta, passou: passou, valor: valor };
}
