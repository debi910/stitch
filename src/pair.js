// Offline WebRTC pairing with a tiny signal string (fits a small QR code).
// Signal = role|ufrag|pwd|fingerprint(base64)|ip:port,ip:port...
(function (root) {
  var CFG = { iceServers: [] };

  function b64(hex) {
    var b = hex.split(':').map(function (h) { return parseInt(h, 16); });
    return btoa(String.fromCharCode.apply(null, b));
  }
  function unb64(s) {
    return atob(s).split('').map(function (c) {
      return ('0' + c.charCodeAt(0).toString(16).toUpperCase()).slice(-2);
    }).join(':');
  }
  function pack(role, sdp) {
    var g = function (re) { var m = sdp.match(re); return m ? m[1].trim() : ''; };
    var cands = [], seen = {};
    sdp.split(/\r?\n/).forEach(function (l) {
      var m = l.match(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/);
      if (m && m[1].indexOf(':') < 0 && !seen[m[1] + m[2]]) { seen[m[1] + m[2]] = 1; cands.push(m[1] + ':' + m[2]); }
    });
    return [role, g(/a=ice-ufrag:(.*)/), g(/a=ice-pwd:(.*)/),
      b64(g(/a=fingerprint:sha-256 (.*)/)), cands.join(',')].join('|');
  }
  function unpack(s) {
    var p = s.split('|');
    if (p.length !== 5 || (p[0] !== 'O' && p[0] !== 'A')) throw new Error('not a Stitch code');
    var lines = ['v=0', 'o=- ' + Date.now() + ' 2 IN IP4 127.0.0.1', 's=-', 't=0 0',
      'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
      'a=ice-ufrag:' + p[1], 'a=ice-pwd:' + p[2],
      'a=fingerprint:sha-256 ' + unb64(p[3]),
      'a=setup:' + (p[0] === 'O' ? 'actpass' : 'active'),
      'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144'];
    (p[4] ? p[4].split(',') : []).forEach(function (c, i) {
      var k = c.lastIndexOf(':');
      lines.push('a=candidate:' + (i + 1) + ' 1 udp ' + (2122260223 - i) + ' ' +
        c.slice(0, k) + ' ' + c.slice(k + 1) + ' typ host generation 0');
    });
    lines.push('a=end-of-candidates');
    return { type: p[0] === 'O' ? 'offer' : 'answer', sdp: lines.join('\r\n') + '\r\n' };
  }
  function gathered(pc) {
    return new Promise(function (res) {
      if (pc.iceGatheringState === 'complete') return res();
      var t = setTimeout(res, 3000);
      pc.addEventListener('icegatheringstatechange', function () {
        if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); }
      });
    });
  }
  function mk() {
    var pc = new RTCPeerConnection(CFG);
    var dc = pc.createDataChannel('s', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 });
    var rel = pc.createDataChannel('r', { negotiated: true, id: 1 });
    return { pc: pc, fast: dc, rel: rel };
  }
  // Host: returns {code, accept(answerCode), conn}
  async function host() {
    var c = mk();
    await c.pc.setLocalDescription(await c.pc.createOffer());
    await gathered(c.pc);
    return { code: pack('O', c.pc.localDescription.sdp), conn: c,
      accept: function (s) { return c.pc.setRemoteDescription(unpack(s)); } };
  }
  // Joiner: given offer code, returns {code, conn}
  async function join(offer) {
    var c = mk();
    await c.pc.setRemoteDescription(unpack(offer));
    await c.pc.setLocalDescription(await c.pc.createAnswer());
    await gathered(c.pc);
    return { code: pack('A', c.pc.localDescription.sdp), conn: c };
  }
  function open(conn) {
    return new Promise(function (res, rej) {
      var n = 0, t = setTimeout(function () { rej(new Error('timeout')); }, 15000);
      [conn.fast, conn.rel].forEach(function (d) {
        if (d.readyState === 'open') n++;
        else d.addEventListener('open', function () { if (++n === 2) { clearTimeout(t); res(conn); } });
      });
      if (n === 2) { clearTimeout(t); res(conn); }
    });
  }
  root.Pair = { host: host, join: join, open: open, pack: pack, unpack: unpack };
})(typeof window !== 'undefined' ? window : globalThis);
