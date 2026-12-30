// Conversa entre TV e celulares: cliente MQTT 3.1.1 mínimo sobre WebSocket (QoS 0).
// Usa servidores públicos gratuitos; a 1ª letra do código da sala diz qual deles.
(function (raiz) {
  var ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  var SERVIDORES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  var enc = new TextEncoder(), dec = new TextDecoder();

  function pacote(tipo, partes) {
    var n = 0, i;
    for (i = 0; i < partes.length; i++) n += partes[i].length;
    var cab = [tipo], r = n;
    do { var b = r % 128; r = Math.floor(r / 128); cab.push(r ? b | 128 : b); } while (r);
    var u = new Uint8Array(cab.length + n), p = cab.length;
    u.set(cab);
    for (i = 0; i < partes.length; i++) { u.set(partes[i], p); p += partes[i].length; }
    return u;
  }
  function texto(s) {
    var b = enc.encode(s), u = new Uint8Array(b.length + 2);
    u[0] = b.length >> 8; u[1] = b.length & 255; u.set(b, 2);
    return u;
  }

  // aoMudar(true|false) avisa conexão; reconecta sozinho até fechar().
  function Rede(servidor, topico, aoReceber, aoMudar) {
    var ws, pronto = false, fim = false, buf = new Uint8Array(0), ping, espera, visto = 0;
    function abrir() {
      if (fim) return;
      clearTimeout(espera);
      buf = new Uint8Array(0);
      var w = ws = new WebSocket(SERVIDORES[servidor], 'mqtt');
      w.binaryType = 'arraybuffer';
      espera = setTimeout(function () { if (!pronto && w === ws) cair(w); }, 8000);
      w.onopen = function () {
        var id = 'alg' + Math.random().toString(36).slice(2, 14);
        w.send(pacote(0x10, [texto('MQTT'), [4, 2, 0, 30], texto(id)]));
      };
      w.onmessage = function (e) { if (w === ws) { visto = Date.now(); ler(new Uint8Array(e.data)); } };
      w.onclose = w.onerror = function () { if (w === ws) cair(w); };
    }
    function cair(w) {
      ws = null; clearInterval(ping); clearTimeout(espera);
      try { w.close(); } catch (e) {}
      if (pronto) { pronto = false; }
      aoMudar(false);
      if (!fim) espera = setTimeout(abrir, 1200);
    }
    function ler(novo) {
      var u = new Uint8Array(buf.length + novo.length);
      u.set(buf); u.set(novo, buf.length); buf = u;
      while (buf.length > 1) {
        var n = 0, m = 1, i = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128);
        if (buf.length < i + n) return;
        var tipo = buf[0] >> 4, corpo = buf.slice(i, i + n);
        buf = buf.slice(i + n);
        if (tipo === 2) {
          if (corpo[1]) return cair(ws);
          ws.send(pacote(0x82, [[0, 1], texto(topico), [0]]));
        } else if (tipo === 9) {
          pronto = true; clearTimeout(espera);
          ping = setInterval(vigiar, 10000);
          aoMudar(true);
        } else if (tipo === 3) {
          var t = (corpo[0] << 8) + corpo[1], msg;
          try { msg = JSON.parse(dec.decode(corpo.slice(2 + t))); } catch (e) { continue; }
          if (msg && typeof msg === 'object') aoReceber(msg);
        }
      }
    }
    function vigiar() {
      if (Date.now() - visto > 25000) return cair(ws);
      ws.send(pacote(0xC0, []));
    }
    abrir();
    return {
      enviar: function (top, obj) {
        if (pronto && ws && ws.readyState === 1) ws.send(pacote(0x30, [texto(top), enc.encode(JSON.stringify(obj))]));
      },
      acordar: function () { if (!pronto || Date.now() - visto > 12000) { if (ws) cair(ws); clearTimeout(espera); abrir(); } },
      fechar: function () { fim = true; clearTimeout(espera); if (ws) cair(ws); }
    };
  }

  raiz.Rede = Rede;
  raiz.Sala = {
    ABC: ABC, total: SERVIDORES.length,
    nova: function (srv) {
      var s = '', ops = [];
      for (var i = 0; i < ABC.length; i++) if (i % SERVIDORES.length === srv) ops.push(ABC[i]);
      s = ops[Math.floor(Math.random() * ops.length)];
      while (s.length < 5) s += ABC[Math.floor(Math.random() * ABC.length)];
      return s;
    },
    servidor: function (cod) { return ABC.indexOf(cod[0]) % SERVIDORES.length; },
    valida: function (c) { return /^[A-HJ-NP-Z]{5}$/.test(c); },
    tv: function (c) { return 'algazarra-v2/' + c + '/tv'; },
    cel: function (c, id) { return 'algazarra-v2/' + c + '/c/' + id; }
  };
})(typeof window === 'undefined' ? globalThis : window);
