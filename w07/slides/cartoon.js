/* Cartoon engine for the Week 6 decks (trial, 9/11): characters with eyes that bob, look and hop; speech bubbles; vote tokens;
   a stamp; synthesised sound effects (Web Audio, no files). Used by scenes6.js.
   Sound: on by default for students; M toggles it (remembered). In ?present mode the presenter window plays the sounds (it has the
   clicks, so the browser allows audio) and the recording window (?rec&mirror) is silent: OBS records the desktop audio once. Reduced motion: no idle bobbing, no sound. */
(function(){
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COL = {b: '#1d5c8c', s: '#e4734f', n: '#ffffff', a: '#1d5c8c', g: '#28724f', i: '#14233b', r: '#c0392b'};
  function el(tag, attrs, parent){ var e = document.createElementNS(NS, tag); for(var k in attrs) e.setAttribute(k, attrs[k]); if(parent) parent.appendChild(e); return e; }

  // ---------- sound ----------
  var AC = null, muted = false;
  try { muted = localStorage.getItem('engs-mute') === '1'; } catch(e){}
  function silentWindow(){ var c = document.documentElement.classList; return c.contains('mirror') || /[?&]print-pdf/.test(location.search); }
  function ac(){ if(muted || reduce || silentWindow()) return null;
    if(!AC){ try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ AC = null; } }
    if(AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f0, f1, dur, type, vol, delay){ var a = ac(); if(!a) return; var t = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05); }
  function noise(dur, vol, delay, lp){ var a = ac(); if(!a) return; var t = a.currentTime + (delay || 0); var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for(var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var s = a.createBufferSource(); s.buffer = b; var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 900; var g = a.createGain(); g.gain.value = vol || 0.4;
    s.connect(f).connect(g).connect(a.destination); s.start(t); }
  var SFX = {
    swim: function(){ for(var i = 0; i < 5; i++) tone(300 + i * 40, 520 + i * 60, 0.09, 'sine', 0.1, i * 0.11); },
    boing: function(){ tone(180, 620, 0.18, 'triangle', 0.2); tone(620, 240, 0.25, 'triangle', 0.13, 0.18); },
    ping: function(){ tone(1320, 1280, 0.9, 'sine', 0.11); tone(1980, 1900, 0.6, 'sine', 0.04, 0.02); },
    pop: function(i){ i = i || 0; tone(500 + i * 90, 900 + i * 120, 0.08, 'square', 0.06); },
    vote: function(k){ tone(k === 'b' ? 392 : 523, k === 'b' ? 392 : 523, 0.16, 'triangle', 0.18); },
    stamp: function(){ noise(0.18, 0.55, 0, 700); tone(110, 60, 0.2, 'sine', 0.3); },
    cheer: function(){ [523, 659, 784, 1047].forEach(function(f, i){ tone(f, f, 0.22, 'triangle', 0.14, i * 0.09); }); },
    drum: function(){ for(var i = 0; i < 10; i++) noise(0.05, 0.22, i * 0.06, 1600); },
    hmm: function(){ tone(330, 300, 0.25, 'sine', 0.1); tone(300, 280, 0.3, 'sine', 0.1, 0.25); },
    stretch: function(){ tone(160, 520, 0.7, 'sawtooth', 0.05); },
    shrink: function(){ tone(520, 160, 0.6, 'sawtooth', 0.05); },
    buzz: function(){ tone(140, 120, 0.25, 'square', 0.08); },
    ding: function(){ tone(1046, 1046, 0.35, 'sine', 0.14); tone(1568, 1568, 0.3, 'sine', 0.05, 0.02); },
    rattle: function(){ for(var i = 0; i < 8; i++) noise(0.04, 0.18, i * 0.05, 2400); },
    tick: function(){ tone(1800, 1700, 0.03, 'square', 0.04); },
    snore: function(){ noise(0.7, 0.12, 0, 300); tone(90, 70, 0.7, 'sine', 0.06); },
    whoosh: function(){ noise(0.35, 0.25, 0, 3000); },
    paper: function(){ noise(0.25, 0.3, 0, 5000); noise(0.15, 0.2, 0.2, 4000); },
    fall: function(i){ tone(900 - (i % 6) * 60, 300, 0.12, 'sine', 0.05); }
  };
  document.addEventListener('keydown', function(e){
    if(e.ctrlKey || e.metaKey || e.altKey) return; var t = e.target; if(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if(e.code === 'KeyM' || e.key === 'm' || e.key === 'M' || e.key === 'ة'){ var wb = document.getElementById('wb'); if(wb && !wb.hidden) return;
      muted = !muted; try { localStorage.setItem('engs-mute', muted ? '1' : '0'); } catch(err){}
      var n = document.createElement('div'); n.className = 'toon-mute'; n.textContent = muted ? 'Sound off (M)' : 'Sound on (M)'; document.body.appendChild(n); setTimeout(function(){ n.remove(); }, 1200); }
  });

  // ---------- characters ----------
  var FISH = 'M-26,0 C-14,-20 18,-20 30,0 C18,20 -14,20 -26,0 Z';
  var TAIL = 'M-24,0 L-42,-15 L-38,0 L-42,15 Z';
  function fish(parent, x, y, kind, scale, opts){
    opts = opts || {};
    var g = el('g', {'class': 'tfish'}, parent), inner = el('g', {}, g);
    var fill = opts.fill || (kind === 'n' ? '#ffffff' : COL[kind]);
    var body = el('path', {d: FISH, fill: fill, stroke: '#14233b', 'stroke-width': kind === 'n' ? 3 : 2}, inner);
    var tail = el('path', {d: TAIL, fill: fill, stroke: '#14233b', 'stroke-width': kind === 'n' ? 3 : 2}, inner);
    el('circle', {cx: 16, cy: -5, r: 6.5, fill: '#fff', stroke: '#14233b', 'stroke-width': 1.5}, inner);
    var pupil = el('circle', {cx: 17.5, cy: -5, r: 3.2, fill: '#14233b'}, inner);
    var mouth = el('path', {d: 'M14,6 Q19,10 24,5', fill: 'none', stroke: '#14233b', 'stroke-width': 2, 'stroke-linecap': 'round'}, inner);
    if(opts.sick){ el('circle', {cx: -4, cy: 2, r: 3, fill: '#7a1f12'}, inner); el('circle', {cx: 4, cy: -4, r: 2.4, fill: '#7a1f12'}, inner); el('circle', {cx: -10, cy: -5, r: 2, fill: '#7a1f12'}, inner); }
    var o = {g: g, inner: inner, body: body, tail: tail, pupil: pupil, mouth: mouth, x: x, y: y, s: scale || 1, kind: kind};
    o.place = function(nx, ny, ns){ o.x = nx; o.y = ny; if(ns) o.s = ns; g.setAttribute('transform', 'translate(' + nx.toFixed(1) + ',' + ny.toFixed(1) + ') scale(' + o.s + ')'); };
    o.look = function(tx, ty){ var dx = tx - o.x, dy = ty - o.y, m = Math.hypot(dx, dy) || 1; pupil.setAttribute('cx', 16 + 2.6 * dx / m); pupil.setAttribute('cy', -5 + 2.6 * dy / m); };
    o.hop = function(){ if(reduce || !inner.animate) return; inner.animate([{transform: 'translateY(0)'}, {transform: 'translateY(-24px) rotate(-10deg)'}, {transform: 'translateY(0)'}, {transform: 'translateY(-9px)'}, {transform: 'translateY(0)'}], {duration: 620, easing: 'ease-out'}); };
    o.mood = function(m){ mouth.setAttribute('d', m === 'sad' ? 'M14,9 Q19,4 24,9' : m === 'o' ? 'M17,7 a2.5,2.5 0 1,0 0.1,0' : 'M14,6 Q19,10 24,5'); };
    o.fill = function(c){ body.setAttribute('fill', c); tail.setAttribute('fill', c); };
    o.place(x, y, scale || 1);
    if(!reduce && inner.animate && !opts.still) o.bob = inner.animate([{transform: 'translateY(-3px) rotate(-2deg)'}, {transform: 'translateY(3px) rotate(2deg)'}], {duration: 1300 + Math.random() * 900, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out', delay: -Math.random() * 1500});
    return o;
  }
  function bubble(parent, x, y, text, color, opts){
    opts = opts || {}; var fs = opts.size || 22, w = Math.max(44, text.length * fs * 0.58 + 26), h = fs + 18;
    var g = el('g', {'class': 'tbubble', transform: 'translate(' + x + ',' + y + ')'}, parent);
    el('rect', {x: -w / 2, y: -h - 22, width: w, height: h, rx: h / 2, fill: '#fff', stroke: '#14233b', 'stroke-width': 2.5}, g);
    el('path', {d: 'M-8,-23.5 L0,-8 L8,-23.5', fill: '#fff', stroke: '#14233b', 'stroke-width': 2.5, 'stroke-linejoin': 'round'}, g);
    el('rect', {x: -9.5, y: -27, width: 19, height: 6, fill: '#fff'}, g);
    var t = el('text', {x: 0, y: -22 - h / 2 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 800, fill: color || '#14233b'}, g); t.textContent = text;
    if(opts.animate && !reduce && g.animate) g.animate([{opacity: 0, transform: 'translate(' + x + 'px,' + (y + 10) + 'px) scale(.2)'}, {opacity: 1, transform: 'translate(' + x + 'px,' + y + 'px) scale(1.08)', offset: .7}, {opacity: 1, transform: 'translate(' + x + 'px,' + y + 'px) scale(1)'}], {duration: 360, easing: 'ease-out'});
    return g;
  }
  // an HTML stamp element: <div class="tstamp">; show(text, colour, animate)
  function stamp(div, text, color, animate){
    div.textContent = text; div.style.color = color; div.style.borderColor = color; div.style.opacity = 1;
    if(animate && !reduce && div.animate) div.animate([{transform: 'rotate(-8deg) scale(2.4)', opacity: 0}, {transform: 'rotate(-8deg) scale(.92)', opacity: 1, offset: .75}, {transform: 'rotate(-8deg) scale(1)', opacity: 1}], {duration: 420, easing: 'ease-in'});
  }
  function wobble(div){ if(!reduce && div.animate) div.animate([{transform: 'rotate(-8deg)'}, {transform: 'rotate(-14deg)'}, {transform: 'rotate(-3deg)'}, {transform: 'rotate(-8deg)'}], {duration: 600}); }
  // a round token that flies from an SVG point (slide units) into an HTML tray, then stays there
  function token(kind, label){ var t = document.createElement('span'); t.className = 'ttok ' + kind; t.textContent = label || (kind === 'b' ? 'B' : 'S'); return t; }
  function rel(elm, slide){ var r = elm.getBoundingClientRect(), s = slide.getBoundingClientRect(), k = (s.width / 1600) || 1; return {x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k}; }
  async function fly(X, slide, fromEl, tray, kind, label){
    var tok = token(kind, label); tok.style.visibility = 'hidden'; tray.appendChild(tok);
    if(X.instant || reduce){ tok.style.visibility = ''; return; }
    var a = rel(fromEl, slide), b = rel(tok, slide), f = token(kind, label);
    f.style.cssText = 'position:absolute;left:0;top:0;z-index:60;pointer-events:none'; slide.appendChild(f);
    var mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 120;
    var an = f.animate([{transform: 'translate(' + a.x + 'px,' + a.y + 'px) scale(.4)'}, {transform: 'translate(' + mx + 'px,' + my + 'px) scale(1.3)', offset: .5}, {transform: 'translate(' + b.x + 'px,' + b.y + 'px) scale(1)'}], {duration: 650, easing: 'ease-in-out', fill: 'forwards'});
    await an.finished.catch(function(){}); f.remove(); tok.style.visibility = '';
    if(X.alive()){ if(tok.animate) tok.animate([{transform: 'scale(1.5)'}, {transform: 'scale(1)'}], {duration: 220}); SFX.vote(kind); }
  }
  // tween an SVG attribute (or a function of t) over ms with the scene clock
  function grow(X, ms, f){ return X.frames(ms, f); }
  window.Toon = {el: el, fish: fish, bubble: bubble, stamp: stamp, wobble: wobble, token: token, fly: fly, grow: grow, sfx: SFX, COL: COL, reduce: reduce,
    say: function(X, name, a){ if(!X.instant && X.alive() && SFX[name]) SFX[name](a); }};
})();
