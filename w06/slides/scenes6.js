/* Week 6 scenes. The generic part is from Week 5. "gen" is the default for every content slide:
   - a forward click runs the operation boxes of that step (.opbox[data-k=step]); data-src lists the data-a keys whose numbers fly into the slots (empty = no source);
   - CSS transitions (.grow, .wipe, data-show) only play on a forward click: otherwise the slide gets .inst and jumps to the final state.
   - [data-wait] on a data-show / data-only item: on a forward click it appears only after the step's boxes are worked out.
   Custom scenes call gen first, then add their own motion. */
(function(){
  var S = EngsAnim.scenes, u = EngsAnim.u;
  u.geo = function(sl, key){ var el = u.q(sl, key || 'geo'); var g = JSON.parse(el.dataset.geo);
    g.X = function(x){ return g.px0 + (x - g.xa) / (g.xb - g.xa) * g.pw; };
    g.Y = function(y){ return g.py0 + g.ph - Math.min(y, g.ymx * 1.04) / g.ymx * g.ph; };
    g.iX = function(px){ return g.xa + (px - g.px0) / g.pw * (g.xb - g.xa); }; return g; };
  // path of f from a to b; close = area down to the axis
  u.fpath = function(g, f, a, b, close, n){ n = n || 160; var d = '';
    for(var i = 0; i <= n; i++){ var x = a + (b - a) * i / n; d += (i ? ' L' : 'M') + g.X(x).toFixed(1) + ',' + g.Y(f(x)).toFixed(1); }
    return close ? d + ' L' + g.X(b).toFixed(1) + ',' + g.Y(0).toFixed(1) + ' L' + g.X(a).toFixed(1) + ',' + g.Y(0).toFixed(1) + ' Z' : d; };
  u.sb = function(P){ return function(x){ return u.pdf(x, 7, 1) * P; }; };      // sea bass score
  u.ss = function(P){ return function(x){ return u.pdf(x, 4, 1) * (1 - P); }; }; // salmon score
  // total mistakes (per fish) of the rule "sea bass when x > t"
  u.errAt = function(t, P){ return P * u.cdf(t, 7, 1) + (1 - P) * (1 - u.cdf(t, 4, 1)); };

  S.gen = async function(sl, s, prev, X){
    var f = u.fwd(s, prev, X);
    sl.classList.toggle('inst', !f);
    if(!f){ void sl.offsetWidth; }
    u.settle(sl);
    if(!f) return;
    var boxes = sl.querySelectorAll('.opbox[data-k="' + s + '"]');
    // every box of this step waits empty for its turn (settle() above wrote all final values: a later box would show its result,
    // then reset and count again); a [data-wait] item of this step (the sentence or bar that states the result) comes after the last box
    boxes.forEach(function(b){ b.querySelectorAll('.slot,.res').forEach(function(e){ e.style.opacity = 0; }); });
    var late = boxes.length ? [].filter.call(sl.querySelectorAll('[data-wait].on'), function(el){ return u.first(el) === s; }) : [];
    late.forEach(function(el){ el.classList.remove('on'); });
    for(var i = 0; i < boxes.length; i++){
      var b = boxes[i], keys = (b.dataset.src || '').split(','), pairs = [];
      b.querySelectorAll('.slot').forEach(function(_, j){ var k = (keys[j] || '').trim(); pairs.push([k ? u.q(sl, k) : null, j]); });
      await X.sleep(+(b.dataset.delay || 350)); if(!X.alive()) return;
      await u.calc(X, b, pairs); if(!X.alive()) return;
    }
    if(late.length){ await X.sleep(250); if(X.alive()) late.forEach(function(el){ el.classList.add('on'); }); }
  };
  // the first step at which an element is shown (data-show="n", data-only="n", "a-b" or "1,4")
  u.first = function(el){ return el.dataset.show !== undefined ? +el.dataset.show : +String(el.dataset.only).split(/[-,]/)[0]; };

})();

/* ---------- Week 6 cartoon scenes (trial). Each scene: S.gen for the band and the data-show items, then draw(final state of
   the step); on a forward click by one, draw the previous step and play the motion of this one. Data come in data-cfg (Python). */
(function(){
  var S = EngsAnim.scenes, u = EngsAnim.u, T = Toon;
  function base(sl){ var svg = sl.querySelector('svg.toon'); if(!svg) return null;
    if(!sl._t){ sl._t = {svg: svg, cfg: JSON.parse(svg.dataset.cfg), dyn: T.el('g', {'class': 'dyn'}, svg)}; }
    return sl._t; }
  function clear(t){ while(t.dyn.firstChild) t.dyn.removeChild(t.dyn.firstChild); }
  function q(sl, k){ return u.q(sl, k); }
  function setTxt(sl, k, v){ var e = q(sl, k); if(e) e.textContent = v; }
  function stampOff(sl, k){ var e = q(sl, k || 'stamp'); if(e){ e.getAnimations && e.getAnimations().forEach(function(a){ a.cancel(); }); e.style.opacity = 0; } }

  /* ===== 6.1 the vote: steps 0 ten fish, 1 the new fish swims in, 2 k = 1, 3 k = 3, 4 k = 5 ===== */
  function voteGeo(c){ var U = c.U, X0 = c.X0, Y0 = c.Y0; return {px: function(x){ return X0 + (x - c.xr[0]) * U; }, py: function(y){ return Y0 - (y - c.yr[0]) * U; }}; }
  function voteOrder(c){ return c.fish.map(function(f, i){ return {f: f, i: i, d: Math.hypot(f[0] - c.q[0], f[1] - c.q[1])}; }).sort(function(a, b){ return a.d - b.d; }); }
  function voteDraw(sl, t, s){
    var c = t.cfg, G = voteGeo(c), ord = voteOrder(c); clear(t);
    var rings = T.el('g', {}, t.dyn), ropes = T.el('g', {}, t.dyn), fishes = T.el('g', {}, t.dyn), bubs = T.el('g', {}, t.dyn);
    t.rings = rings; t.ropes = ropes; t.bubs = bubs;
    t.F = c.fish.map(function(f){ return T.fish(fishes, G.px(f[0]), G.py(f[1]), f[2], 0.9); });
    t.Q = null; q(sl, 'trayB').innerHTML = ''; q(sl, 'trayS').innerHTML = ''; setTxt(sl, 'nB', 0); setTxt(sl, 'nS', 0); stampOff(sl);
    setTxt(sl, 'kbig', s >= 2 ? 'k = ' + c.ks[s - 2] : 'k = ?');
    if(s >= 1){ t.Q = T.fish(fishes, G.px(c.q[0]), G.py(c.q[1]), 'n', 1.25); T.bubble(bubs, G.px(c.q[0]), G.py(c.q[1]) - 18, '?', '#14233b'); t.F.forEach(function(f){ f.look(G.px(c.q[0]), G.py(c.q[1])); }); }
    if(s >= 2){ var k = c.ks[s - 2], cnt = {b: 0, s: 0};
      T.el('circle', {cx: G.px(c.q[0]), cy: G.py(c.q[1]), r: ord[k - 1].d * c.U + 22, 'class': 'tring'}, rings);
      ord.slice(0, k).forEach(function(o){ rope(t, G, c, o); T.bubble(bubs, G.px(o.f[0]), G.py(o.f[1]) - 14, c.names[o.f[2]] + '!', T.COL[o.f[2]], {size: 20});
        cnt[o.f[2]]++; q(sl, o.f[2] === 'b' ? 'trayB' : 'trayS').appendChild(T.token(o.f[2])); });
      setTxt(sl, 'nB', cnt.b); setTxt(sl, 'nS', cnt.s); var w = cnt.b > cnt.s ? 'b' : 's';
      T.stamp(q(sl, 'stamp'), c.names[w].toUpperCase(), T.COL[w], false); t.Q.fill(w === 'b' ? '#cfe0ef' : '#fbd9cd'); }
  }
  function rope(t, G, c, o, anim){ var x1 = G.px(c.q[0]), y1 = G.py(c.q[1]), x2 = G.px(o.f[0]), y2 = G.py(o.f[1]);
    var l = T.el('line', {x1: x1, y1: y1, x2: x2, y2: y2, 'class': 'trope'}, t.ropes);
    var lb = T.el('text', {x: x1 + (x2 - x1) * 0.45 + 8, y: y1 + (y2 - y1) * 0.45 + 22, 'class': 'tdist'}, t.ropes); lb.textContent = o.d.toFixed(2);
    return {l: l, lb: lb, x1: x1, y1: y1, x2: x2, y2: y2}; }
  S.vote = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg, G = voteGeo(c), ord = voteOrder(c);
    var fwd = u.fwd(s, prev, X); voteDraw(sl, t, fwd ? s - 1 : s); if(!fwd) return;
    if(s === 1){ T.say(X, 'swim'); t.Q = T.fish(t.F[0].g.parentNode, G.px(c.q[0]), G.py(c.q[1]), 'n', 1.25);
      var x1 = G.px(c.q[0]), y1 = G.py(c.q[1]);
      await X.frames(1200, function(p){ t.Q.place(x1 - 380 * (1 - p), y1 + 120 * (1 - p) - 90 * Math.sin(p * Math.PI)); }); if(!X.alive()) return;
      T.say(X, 'boing'); T.bubble(t.bubs, x1, y1 - 18, '?', '#14233b', {animate: true}); t.F.forEach(function(f){ f.look(x1, y1); }); return; }
    var k = c.ks[s - 2], kp = s > 2 ? c.ks[s - 3] : 0; if(s === 2) while(t.bubs.firstChild) t.bubs.removeChild(t.bubs.firstChild);
    setTxt(sl, 'kbig', 'k = ' + k);
    var ring = t.rings.querySelector('circle') || T.el('circle', {cx: G.px(c.q[0]), cy: G.py(c.q[1]), r: 0, 'class': 'tring'}, t.rings), r0 = +ring.getAttribute('r'), r1 = ord[k - 1].d * c.U + 22;
    T.say(X, 'ping'); await X.frames(800, function(p){ ring.setAttribute('r', r0 + (r1 - r0) * p); }); if(!X.alive()) return;
    var cnt = {b: +q(sl, 'nB').textContent, s: +q(sl, 'nS').textContent};
    for(var i = kp; i < k; i++){ var o = ord[i], R = rope(t, G, c, o); R.l.setAttribute('x2', R.x1); R.l.setAttribute('y2', R.y1); R.lb.style.opacity = 0; T.say(X, 'pop', i);
      await X.frames(380, function(p){ R.l.setAttribute('x2', R.x1 + (R.x2 - R.x1) * p); R.l.setAttribute('y2', R.y1 + (R.y2 - R.y1) * p); }); if(!X.alive()) return;
      R.lb.style.opacity = 1; var f = t.F[o.i]; f.hop(); T.bubble(t.bubs, R.x2, R.y2 - 14, c.names[o.f[2]] + '!', T.COL[o.f[2]], {size: 20, animate: true});
      await T.fly(X, sl, f.g, q(sl, o.f[2] === 'b' ? 'trayB' : 'trayS'), o.f[2]); if(!X.alive()) return;
      cnt[o.f[2]]++; setTxt(sl, 'nB', cnt.b); setTxt(sl, 'nS', cnt.s); await X.sleep(120); }
    var w = cnt.b > cnt.s ? 'b' : 's', pc = {b: 0, s: 0}; if(kp) ord.slice(0, kp).forEach(function(o){ pc[o.f[2]]++; });
    var pw = kp ? (pc.b > pc.s ? 'b' : 's') : null;
    if(pw && pw === w){ T.say(X, 'hmm'); T.wobble(q(sl, 'stamp')); return; }
    if(pw){ T.say(X, 'drum'); stampOff(sl); await X.sleep(650); if(!X.alive()) return; }
    T.say(X, 'stamp'); T.stamp(q(sl, 'stamp'), c.names[w].toUpperCase(), T.COL[w], true); t.Q.fill(w === 'b' ? '#cfe0ef' : '#fbd9cd'); t.Q.hop();
    await X.sleep(260); T.say(X, 'cheer');
  };

  /* ===== 6.1 scale: 0 width in cm, 1 width in mm (the picture stretches up and down), 2 z-scores ===== */
  function stretchPos(c, mode, f){ var C = c.C;
    if(mode === 0) return [C[0] + (f[0] - c.q[0]) * c.U, C[1] - (f[1] - c.q[1]) * c.U];
    if(mode === 1) return [C[0] + (f[0] - c.q[0]) * c.U, C[1] - (f[1] - c.q[1]) * 10 * c.U];
    return [C[0] + (f[3] - c.zq[0]) * c.UZ, C[1] - (f[4] - c.zq[1]) * c.UZ]; }
  function nearest(c, mode){ var best = null; c.fish.forEach(function(f, i){
    var d = mode === 0 ? Math.hypot(f[0] - c.q[0], f[1] - c.q[1]) : mode === 1 ? Math.hypot(f[0] - c.q[0], 10 * (f[1] - c.q[1])) : Math.hypot(f[3] - c.zq[0], f[4] - c.zq[1]);
    if(!best || d < best.d) best = {i: i, d: d}; }); return best; }
  function stretchDraw(sl, t, mode){ var c = t.cfg; clear(t);
    var lab = T.el('text', {x: 20, y: 34, 'class': 'tunit'}, t.dyn); lab.textContent = c.units[mode];
    var rings = T.el('g', {}, t.dyn), fishes = T.el('g', {}, t.dyn), bubs = T.el('g', {}, t.dyn); t.bubs = bubs; t.rings = rings;
    t.F = c.fish.map(function(f){ var p = stretchPos(c, mode, f); return T.fish(fishes, p[0], p[1], f[2], 0.85); });
    t.Q = T.fish(fishes, c.C[0], c.C[1], 'n', 1.15); t.F.forEach(function(f){ f.look(c.C[0], c.C[1]); });
    var nb = nearest(c, mode), unit = mode === 2 ? c.UZ : c.U, fn = c.fish[nb.i];
    t.ring = T.el('circle', {cx: c.C[0], cy: c.C[1], r: nb.d * unit + 22, 'class': 'tring'}, rings);
    var p = stretchPos(c, mode, fn); T.bubble(bubs, p[0], p[1] - 14, 'nearest: ' + c.names[fn[2]], T.COL[fn[2]], {size: 20});
    t.Q.fill(fn[2] === 'b' ? '#cfe0ef' : '#fbd9cd'); }
  S.stretch = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg, mode = Math.min(s, 2);
    var fwd = u.fwd(s, prev, X) && s <= 2; stretchDraw(sl, t, fwd ? s - 1 : mode); if(!fwd) return;
    var a = s - 1, b = s; while(t.bubs.firstChild) t.bubs.removeChild(t.bubs.firstChild);
    T.say(X, b === 1 ? 'stretch' : 'shrink'); var lab = t.dyn.querySelector('.tunit'); lab.textContent = c.units[b];
    var nb0 = nearest(c, a), nb1 = nearest(c, b), u0 = a === 2 ? c.UZ : c.U, u1 = b === 2 ? c.UZ : c.U;
    await X.frames(1500, function(p){ c.fish.forEach(function(f, i){ var A = stretchPos(c, a, f), B = stretchPos(c, b, f); t.F[i].place(A[0] + (B[0] - A[0]) * p, A[1] + (B[1] - A[1]) * p); });
      t.ring.setAttribute('r', (nb0.d * u0 + 22) * (1 - p) + (nb1.d * u1 + 22) * p); }); if(!X.alive()) return;
    var fn = c.fish[nb1.i], P = stretchPos(c, b, fn); t.F[nb1.i].hop(); T.say(X, 'pop', 2);
    T.bubble(t.bubs, P[0], P[1] - 14, 'nearest: ' + c.names[fn[2]], T.COL[fn[2]], {size: 20, animate: true}); t.Q.fill(fn[2] === 'b' ? '#cfe0ef' : '#fbd9cd');
  };

  /* ===== 6.2 the circle grows until it holds k fish (step cfg.step); the inside counter ticks ===== */
  S.growring = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg, ring = q(sl, 'gring'), cnt = q(sl, 'gcount');
    var ds = c.d.slice().sort(function(a, b){ return a - b; }), rEnd = ds[c.k - 1] * c.U + 18;
    function inside(r){ return ds.filter(function(d){ return d * c.U + 18 <= r + 0.5; }).length; }
    if(!(u.fwd(s, prev, X) && s === c.step)){ ring.setAttribute('r', s >= c.step ? rEnd : 0); if(cnt) cnt.textContent = s >= c.step ? c.k : 0; return; }
    var last = 0; await X.frames(2200, function(p){ var r = rEnd * p; ring.setAttribute('r', r); var n = inside(r); if(n !== last){ last = n; if(cnt) cnt.textContent = n; T.say(X, 'pop', n); } });
    if(X.alive()) T.say(X, 'ding');
  };

  /* ===== 6.3 k = 1 on its own training data: 1 every training fish shouts "me!", 3 the validation points arrive; wrong ones turn red ===== */
  S.selfvote = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg;
    var tr = [].slice.call(sl.querySelectorAll('.trn')), va = [].slice.call(sl.querySelectorAll('.val')), cnt = q(sl, 'vwrong');
    clear(t); va.forEach(function(p){ p.classList.toggle('bad', s >= c.valstep && p.dataset.w === '1'); });
    if(cnt) cnt.textContent = s >= c.valstep ? c.wrong : 0;
    if(s >= c.mestep){ c.me.forEach(function(i){ var p = tr[i]; T.bubble(t.dyn, +p.getAttribute('cx'), +p.getAttribute('cy') - 6, 'me!', p.dataset.k === 'b' ? T.COL.b : T.COL.s, {size: 18}); }); }
    if(!u.fwd(s, prev, X)) return;
    if(s === c.mestep){ clear(t); for(var j = 0; j < c.me.length; j++){ var p = tr[c.me[j]]; T.say(X, 'pop', j);
        T.bubble(t.dyn, +p.getAttribute('cx'), +p.getAttribute('cy') - 6, 'me!', p.dataset.k === 'b' ? T.COL.b : T.COL.s, {size: 18, animate: true}); await X.sleep(170); if(!X.alive()) return; } }
    if(s === c.valstep){ va.forEach(function(p){ p.classList.remove('bad'); }); if(cnt) cnt.textContent = 0; await X.sleep(700); if(!X.alive()) return;
      var bad = va.filter(function(p){ return p.dataset.w === '1'; }), n = 0;
      for(var i = 0; i < bad.length; i++){ bad[i].classList.add('bad'); n++; if(cnt) cnt.textContent = n; T.say(X, 'buzz'); await X.sleep(90); if(!X.alive()) return; } }
  };

  /* ===== 6.4 the lottery: 1 the drum turns and one split falls on the axis, 2 nineteen more ===== */
  S.lottery = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg, drum = q(sl, 'drum');
    function draw(n){ clear(t); var stack = {};
      for(var i = 0; i < n; i++){ var v = c.v[i], h = stack[v] = (stack[v] || 0) + 1;
        T.el('circle', {cx: c.X0 + (v - c.xa) * c.U, cy: c.Y0 - 14 - (h - 1) * 30, r: 13, fill: i === 0 ? '#e4734f' : '#1d5c8c', stroke: '#fff', 'stroke-width': 2}, t.dyn); } }
    var n = s >= c.all ? c.v.length : s >= c.one ? 1 : 0;
    if(!(u.fwd(s, prev, X) && (s === c.one || s === c.all))){ draw(n); return; }
    var from = s === c.one ? 0 : 1, to = s === c.one ? 1 : c.v.length; draw(from);
    T.say(X, 'rattle'); if(drum && drum.animate) drum.animate([{transform: 'rotate(0)'}, {transform: 'rotate(360deg)'}], {duration: s === c.one ? 900 : 600, iterations: s === c.one ? 1 : 3});
    await X.sleep(s === c.one ? 900 : 300); if(!X.alive()) return;
    for(var i = from; i < to; i++){ draw(i + 1); var b = t.dyn.lastChild; if(b.animate) b.animate([{transform: 'translateY(-160px)', opacity: 0}, {transform: 'translateY(0)', opacity: 1}], {duration: 380, easing: 'cubic-bezier(.5,0,.7,1.4)'});
      T.say(X, s === c.one ? 'ding' : 'tick'); await X.sleep(s === c.one ? 400 : 140); if(!X.alive()) return; }
  };

  /* ===== 6.4 five folds: at step r (1-5) the validation fold of round r hops and its score appears ===== */
  S.folds = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg;
    if(!(u.fwd(s, prev, X) && s >= 1 && s <= 5)) return;
    var cell = q(sl, 'vf' + s); T.say(X, 'whoosh');
    if(cell && cell.animate) cell.animate([{transform: 'translateY(0)'}, {transform: 'translateY(-16px) scale(1.08)'}, {transform: 'translateY(0)'}], {duration: 520, easing: 'ease-out'});
    await X.sleep(420); if(X.alive()) T.say(X, 'ding');
  };

  /* ===== 6.4 the sealed envelope: opens at cfg.open ===== */
  S.envelope = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg, flap = q(sl, 'flap'), card = q(sl, 'card');
    var open = s >= c.open; flap.setAttribute('transform', open ? 'translate(0,' + (2 * c.fy) + ') scale(1,-1)' : ''); card.style.transform = open ? 'translateY(-150px)' : 'translateY(0)'; card.style.opacity = open ? 1 : 0;
    if(!(u.fwd(s, prev, X) && s === c.open)) return;
    flap.setAttribute('transform', ''); card.style.transform = 'translateY(0)'; card.style.opacity = 0; T.say(X, 'paper');
    await X.frames(600, function(p){ var sy = 1 - 2 * p; flap.setAttribute('transform', 'translate(0,' + (c.fy * (1 - sy)) + ') scale(1,' + sy + ')'); }); if(!X.alive()) return;
    card.style.opacity = 1; await X.frames(700, function(p){ card.style.transform = 'translateY(' + (-150 * p) + 'px)'; }); if(X.alive()) T.say(X, 'ding');
  };

  /* ===== 6.5 the chute: 1 the sea bass icons fall into their boxes, 2 the salmon icons ===== */
  S.chute = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg;
    function cellPos(box, j){ var b = c.box[box], col = j % c.cols, row = Math.floor(j / c.cols); return [b[0] + 18 + col * c.dx, b[1] + 22 + row * c.dy]; }
    function icon(box, j, kind){ var p = cellPos(box, j), f = T.fish(t.dyn, p[0], p[1], kind, 0.36, {still: true}); return f; }
    function fill(upto){ clear(t); var groups = [['TP', 'b'], ['FN', 'b'], ['FP', 's'], ['TN', 's']];
      groups.forEach(function(g){ if((g[1] === 'b' && upto >= 1) || (g[1] === 's' && upto >= 2)) for(var j = 0; j < c.n[g[0]]; j++) icon(g[0], j, g[1]); }); }
    var lvl = s >= 2 ? 2 : s >= 1 ? 1 : 0;
    if(!(u.fwd(s, prev, X) && (s === 1 || s === 2))){ fill(lvl); return; }
    fill(s - 1); var order = s === 1 ? [['TP', 'b'], ['FN', 'b']] : [['FP', 's'], ['TN', 's']], all = [];
    order.forEach(function(g){ for(var j = 0; j < c.n[g[0]]; j++) all.push([g[0], j, g[1]]); });
    all.sort(function(){ return Math.random() - 0.5; });
    for(var i = 0; i < all.length; i++){ var a = all[i], f = icon(a[0], a[1], a[2]), p = cellPos(a[0], a[1]);
      if(f.g.animate) f.g.animate([{transform: 'translate(' + c.chute[0] + 'px,' + c.chute[1] + 'px) scale(.36)', opacity: .2}, {transform: 'translate(' + p[0] + 'px,' + p[1] + 'px) scale(.36)', opacity: 1}], {duration: 520, easing: 'cubic-bezier(.4,0,.8,1.2)'});
      if(a[0] === 'FN' || a[0] === 'FP') T.say(X, 'buzz'); else if(i % 4 === 0) T.say(X, 'fall', i);
      await X.sleep(a[0] === 'FN' || a[0] === 'FP' ? 160 : 34); if(!X.alive()) return; }
  };

  /* ===== 6.5 the lazy classifier: 1 A says "healthy" to everyone, 2 the sick fish escape, 3 B checks ===== */
  S.lazy = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg;
    function draw(st){ clear(t);
      c.icons.forEach(function(ic, i){ var f = T.fish(t.dyn, ic[0], ic[1], 'n', 0.42, {still: true, sick: ic[2] === 1, fill: ic[2] === 1 ? '#f3d6cf' : '#ffffff'});
        f.g.setAttribute('data-i', i);
        if(st >= c.bstep){ if(ic[3] === 'TP') ring(ic, '#28724f'); else if(ic[3] === 'FP') ring(ic, '#c98a14'); else if(ic[3] === 'FN') ring(ic, '#c0392b', true); }
        else if(st >= c.miss && ic[2] === 1) ring(ic, '#c0392b', true); });
      var a = q(sl, 'sleepy'); if(a) a.style.opacity = st >= c.astep && st < c.bstep ? 1 : 0;
      var b = q(sl, 'worker'); if(b) b.style.opacity = st >= c.bstep ? 1 : 0; }
    function ring(ic, col, dash){ T.el('circle', {cx: ic[0], cy: ic[1], r: 17, fill: 'none', stroke: col, 'stroke-width': 3.5, 'stroke-dasharray': dash ? '5 4' : ''}, t.dyn); }
    if(!u.fwd(s, prev, X)){ draw(s); return; }
    draw(s - 1);
    if(s === c.astep){ draw(s); T.say(X, 'snore'); var z = q(sl, 'zzz'); if(z && z.animate) z.animate([{opacity: 0, transform: 'translateY(10px)'}, {opacity: 1, transform: 'translateY(-10px)'}], {duration: 1200, iterations: 2}); }
    if(s === c.miss){ draw(s); T.say(X, 'buzz'); }
    if(s === c.bstep){ draw(s); T.say(X, 'ding'); }
  };

  /* ===== 6.7 the race: 1 one sea bass against one salmon on the lightness ruler, 2 nineteen more pairs ===== */
  S.race = async function(sl, s, prev, X){
    S.gen(sl, s, prev, X); var t = base(sl); if(!t) return; var c = t.cfg, tally = q(sl, 'rwins');
    function px(v){ return c.X0 + (v - c.xa) * c.U; }
    function draw(n, keepLast){ clear(t); var w = 0;
      for(var i = 0; i < n; i++){ var p = c.pairs[i], y = c.Y0 + (i % 10) * 0 ; if(p[0] > p[1]) w++; }
      if(n >= 1){ var p = c.pairs[n - 1], fb = T.fish(t.dyn, px(p[0]), c.yb, 'b', 0.9), fs = T.fish(t.dyn, px(p[1]), c.ys, 's', 0.9);
        var win = p[0] > p[1] ? 'b' : 's'; T.bubble(t.dyn, win === 'b' ? px(p[0]) : px(p[1]), (win === 'b' ? c.yb : c.ys) - 14, 'higher lightness!', T.COL[win], {size: 20}); }
      if(tally) tally.textContent = w + ' of ' + n; return w; }
    var n = s >= c.all ? c.pairs.length : s >= c.one ? 1 : 0;
    if(!(u.fwd(s, prev, X) && (s === c.one || s === c.all))){ draw(n); return; }
    var from = s === c.one ? 0 : 1, to = s === c.one ? 1 : c.pairs.length;
    for(var i = from; i < to; i++){ draw(i); clear(t); var p = c.pairs[i];
      var fb = T.fish(t.dyn, px(c.xa), c.yb, 'b', 0.9), fs = T.fish(t.dyn, px(c.xa), c.ys, 's', 0.9); T.say(X, s === c.one ? 'swim' : 'tick');
      await X.frames(s === c.one ? 1100 : 260, function(q2){ fb.place(px(c.xa) + (px(p[0]) - px(c.xa)) * q2, c.yb); fs.place(px(c.xa) + (px(p[1]) - px(c.xa)) * q2, c.ys); });
      if(!X.alive()) return; draw(i + 1); if(s === c.one){ T.say(X, p[0] > p[1] ? 'cheer' : 'buzz'); await X.sleep(400); } }
  };
})();
