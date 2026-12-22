/* Prototype: "Three lines we have already met".
   Click 3: Week 4 as it was (lightness only, two normal curves times their priors, one point).
   Click 4: back on the plane of the ten fish, in 3D: one normal hill per class fitted to the fish (shared covariance),
   the surface coloured by the taller hill; where the colour changes lies the straight line. Week 1 and 2 lines stay. */
(function(){
  var S = EngsAnim.scenes, u = EngsAnim.u, NS = 'http://www.w3.org/2000/svg';
  var BAS = [[4.2,20.5],[5.2,19.0],[6.0,21.0],[6.8,19.5],[7.5,20.0]], SAL = [[2.5,16.0],[3.0,19.3],[3.8,16.5],[4.5,18.0],[5.6,17.0]];
  var XA = 1.5, XB = 8.5, YA = 15.5, YB = 22.0, PX0 = 84, PW = 904, PH = 392, BASE = 432;
  var TH = (16.5 - Math.log(1.5)) / 3;                                   // Week 4: x = 5.365
  var d1 = function(x, c){ return c === 'bass' ? 0.6 * u.pdf(x, 7, 1) : 0.4 * u.pdf(x, 4, 1); };
  var H1 = 300 / d1(7, 'bass');
  // the hills: mean of each class, covariance pooled over the two classes (as in LDA)
  function mean(a){ return [a.reduce(function(s, p){ return s + p[0]; }, 0) / a.length, a.reduce(function(s, p){ return s + p[1]; }, 0) / a.length]; }
  var MB = mean(BAS), MS = mean(SAL), C = [0, 0, 0];
  [[BAS, MB], [SAL, MS]].forEach(function(q){ q[0].forEach(function(p){ var a = p[0] - q[1][0], b = p[1] - q[1][1]; C[0] += a * a; C[1] += a * b; C[2] += b * b; }); });
  C = C.map(function(v){ return v / 8; });
  var DET = C[0] * C[2] - C[1] * C[1], IV = [C[2] / DET, -C[1] / DET, C[0] / DET];
  function hill(x, y, m){ var a = x - m[0], b = y - m[1]; return 0.5 * Math.exp(-0.5 * (IV[0] * a * a + 2 * IV[1] * a * b + IV[2] * b * b)) / (2 * Math.PI * Math.sqrt(DET)); }
  var H2 = 225 / hill(MB[0], MB[1], MB);
  var LW = [IV[0] * (MB[0] - MS[0]) + IV[1] * (MB[1] - MS[1]), IV[1] * (MB[0] - MS[0]) + IV[2] * (MB[1] - MS[1])];
  var LW0 = -0.5 * ((MB[0] + MS[0]) * LW[0] + (MB[1] + MS[1]) * LW[1]);
  var ldaW = function(l){ return -(LW0 + LW[0] * l) / LW[1]; };       // width on the line at lightness l
  // views: d depth of the width axis, s shear, k lightness scale; c1 = Week 4 curves, hs = hills, af = fish, a1/a2 = Week 1/2 lines,
  // a4 = Week 4 point, a5 = hill line, ay = width labels
  var ST = [
    {d:1, s:0, k:1, c1:0, hs:0, af:1, a1:0, a2:0, a4:0, a5:0, ay:1},
    {d:1, s:0, k:1, c1:0, hs:0, af:1, a1:1, a2:0, a4:0, a5:0, ay:1},
    {d:1, s:0, k:1, c1:0, hs:0, af:1, a1:1, a2:1, a4:0, a5:0, ay:1},
    {d:0, s:0, k:1, c1:1, hs:0, af:0, a1:0, a2:0, a4:1, a5:0, ay:0},
    {d:.40, s:200, k:.76, c1:0, hs:1, af:1, a1:1, a2:1, a4:0, a5:1, ay:1}
  ];
  function P(l, w, z, v){ var wn = (w - YA) / (YB - YA); return [PX0 + (l - XA) / (XB - XA) * PW * v.k + v.s * wn, BASE - v.d * PH * wn - z]; }
  function el(tag, at, parent){ var e = document.createElementNS(NS, tag); for(var k in at) e.setAttribute(k, at[k]); if(parent) parent.appendChild(e); return e; }
  function pts(a){ return a.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
  function txt(g, x, y, t, at){ var e = el('text', Object.assign({x:x, y:y, 'font-size':24, fill:'#566173'}, at || {}), g); e.textContent = t; return e; }
  function floorLine(g, f, v, at){ var a = []; for(var i = 0; i <= 60; i++){ var l = XA + (XB - XA) * i / 60, w = f(l); if(w >= YA && w <= YB) a.push(P(l, w, 0, v)); }
    return el('polyline', Object.assign({points: pts(a), fill:'none'}, at), g); }
  function draw(svg, v){
    svg.innerHTML = ''; var g = el('g', {}, svg), tilt = Math.min(1, v.s / 200);
    var c = [P(XA,YA,0,v), P(XB,YA,0,v), P(XB,YB,0,v), P(XA,YB,0,v)];
    el('polygon', {points: pts(c), fill:'#f5f7fa', stroke:'#a3adb8', 'stroke-width':1.5, 'fill-opacity': tilt, 'stroke-opacity': tilt}, g);
    el('polyline', {points: pts([c[3], c[0], c[1]]), fill:'none', stroke:'#a3adb8', 'stroke-width':1.5}, g);
    for(var l = 2; l <= 8; l++){ var p = P(l, YA, 0, v); txt(g, p[0], p[1] + 32, l, {'text-anchor':'middle'}); }
    for(var w = 16; w <= 22; w++){ var q = P(XA, w, 0, v); txt(g, q[0] - 12, q[1] + 8, w, {'text-anchor':'end', opacity: v.ay}); }
    var lx = P(XB, YA, 0, v); txt(g, lx[0], lx[1] + 66, 'lightness', {'text-anchor':'end'});
    var wy = P(XA, YB, 0, v); txt(g, wy[0] - 40, wy[1] - 18, 'width (cm)', {opacity: v.ay, 'text-anchor': v.s > 1 ? 'end' : 'start'});
    // floor lines: Week 1, Week 2, and the line under the hills
    floorLine(g, function(l){ return 23 - l; }, v, {stroke:'var(--ink)', 'stroke-width':4, opacity: v.a1});
    floorLine(g, function(l){ return (59.43 - 2.06 * l) / 2.64; }, v, {stroke:'var(--muted)', 'stroke-width':4, 'stroke-dasharray':'9 7', opacity: v.a2});
    floorLine(g, ldaW, v, {stroke:'#28724f', 'stroke-width':5, opacity: v.a5});
    // the fish on the floor
    BAS.forEach(function(f){ var p = P(f[0], f[1], 0, v); el('circle', {cx:p[0], cy:p[1], r:12, fill:'var(--bass)', stroke:'#fff', 'stroke-width':2.5, opacity: v.af}, g); });
    SAL.forEach(function(f){ var p = P(f[0], f[1], 0, v); el('rect', {x:p[0] - 12, y:p[1] - 12, width:24, height:24, rx:3, fill:'var(--salmon)', stroke:'#fff', 'stroke-width':2.5, opacity: v.af}, g); });
    // the hills: surface = the taller of the two, coloured by which one is taller; painted from the back row to the front
    if(v.hs > 0.001){
      var NX = 34, NY = 22, Z = [];
      for(var j = 0; j <= NY; j++){ Z.push([]); for(var i = 0; i <= NX; i++){ var x = XA + (XB - XA) * i / NX, y = YA + (YB - YA) * j / NY, hb = hill(x, y, MB), hsal = hill(x, y, MS);
        Z[j].push({x:x, y:y, z: Math.max(hb, hsal) * H2 * v.hs, b: hb >= hsal}); } }
      for(var j = NY - 1; j >= 0; j--) for(var i = 0; i < NX; i++){
        var q4 = [Z[j][i], Z[j][i + 1], Z[j + 1][i + 1], Z[j + 1][i]], nb = q4.filter(function(o){ return o.b; }).length;
        var zt = (q4[0].z + q4[1].z + q4[2].z + q4[3].z) / (4 * 250), col = nb >= 2 ? '#1d5c8c' : '#e4734f';
        el('polygon', {points: pts(q4.map(function(o){ return P(o.x, o.y, o.z, v); })), fill: col, 'fill-opacity': (0.06 + 0.5 * zt) * v.hs,
          stroke: col, 'stroke-width': 0.8, 'stroke-opacity': 0.35 * v.hs}, g);
      }
      var cr = []; for(var i2 = 0; i2 <= 60; i2++){ var l2 = XA + (XB - XA) * i2 / 60, w2 = ldaW(l2); if(w2 >= YA && w2 <= YB) cr.push(P(l2, w2, hill(l2, w2, MB) * H2 * v.hs, v)); }
      el('polyline', {points: pts(cr), fill:'none', stroke:'#28724f', 'stroke-width':4, opacity: v.a5}, g);   // where the hills meet
      var pb = P(MB[0], MB[1], hill(MB[0], MB[1], MB) * H2 * v.hs, v), ps = P(MS[0], MS[1], hill(MS[0], MS[1], MS) * H2 * v.hs, v);
      txt(g, pb[0] + 18, pb[1] - 10, 'sea bass hill', {fill:'var(--bass)', 'font-weight':700, 'class':'halo', opacity: v.hs});
      txt(g, ps[0] - 18, ps[1] - 10, 'salmon hill', {fill:'var(--salmon-ink)', 'font-weight':700, 'text-anchor':'end', 'class':'halo', opacity: v.hs});
    }
    // Week 4: the two curves on the lightness axis, as in Week 4
    if(v.c1 > 0.001){
      ['sal', 'bass'].forEach(function(cls){
        var col = cls === 'bass' ? 'var(--bass)' : 'var(--salmon)', m = cls === 'bass' ? 7 : 4, a = [];
        for(var j = 0; j <= 80; j++){ var x = XA + (XB - XA) * j / 80; a.push(P(x, YA, d1(x, cls) * H1 * v.c1, v)); }
        el('polygon', {points: pts(a.concat([P(XB, YA, 0, v), P(XA, YA, 0, v)])), fill: col, 'fill-opacity': 0.16 * v.c1}, g);
        el('polyline', {points: pts(a), fill:'none', stroke: col, 'stroke-width':3.5, opacity: v.c1}, g);
      });
      var pb1 = P(7, YA, d1(7, 'bass') * H1 * v.c1, v), ps1 = P(4, YA, d1(4, 'sal') * H1 * v.c1, v);
      txt(g, pb1[0] + 26, pb1[1] + 6, '0.6 × N(7, 1)', {fill:'var(--bass)', 'font-weight':700, opacity: v.c1});
      txt(g, ps1[0] - 26, ps1[1] + 6, '0.4 × N(4, 1)', {fill:'var(--salmon-ink)', 'font-weight':700, 'text-anchor':'end', opacity: v.c1});
      txt(g, PX0 - 12, BASE - 314, 'prior × density', {opacity: v.c1});
      var f0 = P(TH, YA, 0, v), cz = P(TH, YA, d1(TH, 'bass') * H1 * v.c1, v);
      el('line', {x1:f0[0], y1:f0[1], x2:cz[0], y2:cz[1], stroke:'var(--ink)', 'stroke-width':2, 'stroke-dasharray':'6 6', opacity: v.a4}, g);
      el('circle', {cx:f0[0], cy:f0[1], r:9, fill:'#28724f', stroke:'#fff', 'stroke-width':2.5, opacity: v.a4}, g);
      txt(g, cz[0] + 14, cz[1] - 12, 'x = 5.365', {'font-weight':700, fill:'#28724f', 'class':'halo', opacity: v.a4});
    }
    // labels of the floor lines (last, so they sit on top)
    var t1 = P(6.9, 23 - 6.9, 0, v), t2 = P(7.95, (59.43 - 2.06 * 7.95) / 2.64, 0, v), t5 = P(XB, ldaW(XB), 0, v);
    txt(g, t1[0] + 16, t1[1] + 2, 'Week 1', {'font-weight':700, fill:'var(--ink)', 'class':'halo', opacity: v.a1});
    txt(g, t2[0] + 10, t2[1] - 14, 'Week 2', {'font-weight':700, fill:'var(--muted)', 'class':'halo', opacity: v.a2});
    txt(g, t5[0] + 10, t5[1] + 30, 'the hills', {'font-weight':700, fill:'#28724f', 'class':'halo', opacity: v.a5});
  }
  function mix(a, b, t){ var o = {}; for(var k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; }
  S.three4 = async function(sl, s, prev, X){
    if(S.gen) S.gen(sl, s, prev, X);
    var svg = u.q(sl, 'stage'), to = ST[Math.min(s, ST.length - 1)];
    if(!u.fwd(s, prev, X) || s > 4){ draw(svg, to); return; }
    var from = ST[Math.min(prev, ST.length - 1)], ms = s >= 3 ? 2800 : 700;
    await X.frames(ms, function(t){ draw(svg, mix(from, to, t)); });
    if(X.alive()) draw(svg, to);
  };
})();
