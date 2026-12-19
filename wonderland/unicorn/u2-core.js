/* v211 Unicorn Dreamland, rebuilt (owner 2026-12-19: "unicorn games are not good, redesign them totally, make them the best").
   One engine for the 7 unicorn games: a big glossy 3D Luna (rainbow mane, wings, crown, blanket), a dreamy rainbow world,
   sparkles, real game rounds by age, Pip's voice through the main site, and a finish party.
   Uses the page's three.js r128 (+ color-fix.js), its own canvas inside #stage, and the game window's DOM (task, toast, controls, finish). */
(function(){
'use strict';
var T = window.THREE; if(!T) return;
var $ = function(id){ return document.getElementById(id); };
var U = window.U2 = {games:{}};

/* ---------- small helpers ---------- */
var PAL = {pink:0xFF7EB9, rose:0xFF5C8A, orange:0xFFA552, yellow:0xFFD84A, green:0x67D67A, mint:0x7EE3C4, blue:0x5FB8FF, purple:0xA77BFF, lilac:0xCDB4FF, white:0xFFF8FC, gold:0xFFC93C, silver:0xD9E2F0, brown:0x9A6B4B};
var CNAME = {pink:"pink", rose:"red", orange:"orange", yellow:"yellow", green:"green", mint:"mint", blue:"blue", purple:"purple", lilac:"lilac", white:"white", gold:"gold", silver:"silver", rainbow:"rainbow"};
var RAINBOW = [0xFF7EB9, 0xFFA552, 0xFFD84A, 0x67D67A, 0x5FB8FF, 0xA77BFF];
U.PAL = PAL; U.CNAME = CNAME; U.RAINBOW = RAINBOW;
function rnd(a, b){ return a + Math.random()*(b-a); }
function ri(a, b){ return a + Math.floor(Math.random()*(b-a+1)); }
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
function shuffle(a){ a = a.slice(); for(var i=a.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
U.rnd = rnd; U.ri = ri; U.pick = pick; U.shuffle = shuffle;
function ease(t){ return t<.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; }
function back(t){ var c1 = 1.70158, c3 = c1 + 1; return 1 + c3*Math.pow(t-1, 3) + c1*Math.pow(t-1, 2); }
U.ease = ease;

function std(c, o){ o = o || {}; return new T.MeshStandardMaterial({color:c, roughness:o.r!=null ? o.r : .55, metalness:o.m || 0, emissive:o.e!=null ? o.e : 0x000000, emissiveIntensity:o.ei || 1, transparent:!!o.op, opacity:o.op || 1, flatShading:!!o.flat}); }
function gloss(c, o){ o = o || {}; var m = new T.MeshPhysicalMaterial({color:c, roughness:o.r!=null ? o.r : .32, metalness:o.m || 0, clearcoat:o.cc!=null ? o.cc : .8, clearcoatRoughness:.25, emissive:o.e!=null ? o.e : 0x000000, emissiveIntensity:o.ei || 1}); return m; }
U.std = std; U.gloss = gloss;
function mesh(p, geo, mat, x, y, z, sx, sy, sz){ var m = new T.Mesh(geo, mat); m.position.set(x||0, y||0, z||0); if(sx!=null) m.scale.set(sx, sy!=null ? sy : sx, sz!=null ? sz : sx); if(p) p.add(m); return m; }
function grp(p, x, y, z){ var g = new T.Group(); g.position.set(x||0, y||0, z||0); if(p) p.add(g); return g; }
U.mesh = mesh; U.grp = grp;
var GEO = {};
function sph(r){ var k = "s"+r; return GEO[k] || (GEO[k] = new T.SphereGeometry(r, 28, 20)); }
function cyl(rt, rb, h, n){ var k = "c"+rt+"_"+rb+"_"+h+"_"+(n||24); return GEO[k] || (GEO[k] = new T.CylinderGeometry(rt, rb, h, n||24)); }
U.sph = sph; U.cyl = cyl;

/* canvas textures */
function canvasTex(w, h, draw){ var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d"); draw(x, w, h); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
var DOT = null;
function dotTex(){ return DOT || (DOT = canvasTex(64, 64, function(x){ var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.35, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); })); }
var STARTEX = null;
function starTex(){ return STARTEX || (STARTEX = canvasTex(64, 64, function(x){ x.translate(32, 32); var g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.beginPath(); for(var i=0;i<8;i++){ var a = i*Math.PI/4, r = i%2 ? 7 : 30; x.lineTo(Math.cos(a)*r, Math.sin(a)*r); } x.closePath(); x.fill(); })); }
var SHADOW = null;
function shadowTex(){ return SHADOW || (SHADOW = canvasTex(128, 128, function(x){ var g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(70,40,120,.45)"); g.addColorStop(.6, "rgba(70,40,120,.18)"); g.addColorStop(1, "rgba(70,40,120,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); })); }
function blob(p, r, x, z, y){ var m = new T.Mesh(new T.PlaneGeometry(r*2, r*2), new T.MeshBasicMaterial({map:shadowTex(), transparent:true, depthWrite:false})); m.rotation.x = -Math.PI/2; m.position.set(x||0, (y||0)+.02, z||0); m.renderOrder = 1; if(p) p.add(m); return m; }
U.blob = blob; U.canvasTex = canvasTex;

/* a rounded label (number, word or emoji) that always faces the camera */
function rr(x, X, Y, w, h, r){ x.beginPath(); x.moveTo(X+r, Y); x.arcTo(X+w, Y, X+w, Y+h, r); x.arcTo(X+w, Y+h, X, Y+h, r); x.arcTo(X, Y+h, X, Y, r); x.arcTo(X, Y, X+w, Y, r); x.closePath(); }
function label(text, o){
  o = o || {}; var fs = o.fs || 72, font = (o.bold!==false ? "900 " : "700 ")+fs+"px Grandstander, 'Comic Sans MS', sans-serif";
  var mc = document.createElement("canvas").getContext("2d"); mc.font = font; var tw = Math.ceil(mc.measureText(text).width);
  var padX = o.round ? 0 : fs*.45, w = o.round ? Math.max(tw, fs)*1.5 : tw + padX*2, h = o.round ? w : fs*1.45;
  var tex = canvasTex(Math.ceil(w)+16, Math.ceil(h)+16, function(x){
    x.translate(8, 8);
    if(o.bg!==null){ x.fillStyle = "rgba(60,30,110,.25)"; if(o.round){ x.beginPath(); x.arc(w/2, h/2+5, w/2, 0, Math.PI*2); x.fill(); } else { rr(x, 0, 5, w, h, h/2); x.fill(); }
      x.fillStyle = o.bg || "#fff"; if(o.round){ x.beginPath(); x.arc(w/2, h/2, w/2, 0, Math.PI*2); x.fill(); } else { rr(x, 0, 0, w, h, h/2); x.fill(); }
      if(o.ring){ x.lineWidth = fs*.09; x.strokeStyle = o.ring; if(o.round){ x.beginPath(); x.arc(w/2, h/2, w/2-fs*.06, 0, Math.PI*2); x.stroke(); } else { rr(x, fs*.05, fs*.05, w-fs*.1, h-fs*.1, h/2); x.stroke(); } } }
    x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = o.fg || "#4B2C8C"; x.fillText(text, w/2, h/2 + fs*.06);
  });
  var sp = new T.Sprite(new T.SpriteMaterial({map:tex, transparent:true, depthTest:o.depthTest!==false}));
  var sc = (o.size || .7); sp.scale.set(sc*(w+16)/(h+16), sc, 1); sp.renderOrder = 5; return sp;
}
U.label = label;

/* ---------- the engine ---------- */
var R = null, CV = null, S = null, RAF = 0, LAST = 0, RO = null, hint0 = null;
function age(){ try{ return progress.age==="2-3" ? 0 : progress.age==="6-8" ? 2 : 1; }catch(e){ return 1; } }
U.age = age;
function speak(t){ try{ say(t); }catch(e){} }
U.say = speak;
function toast(t){ var e = $("toast"); if(!e) return; e.textContent = t; clearTimeout(toast.k); toast.k = setTimeout(function(){ e.textContent = ""; }, 1700); }
U.toast = toast;
function task(t, h, tip){ $("taskText").textContent = t; $("taskHelp").textContent = h || ""; if(tip!=null) $("gameTip").textContent = tip; }
U.task = task;
function points(){ if(S) $("gamePoints").textContent = S.points+" / "+S.goal; }
U.points = points;
function controls(html){ var c = $("gameControls"); c.className = "game-controls u2-ctl"; c.innerHTML = html || ""; return c; }
U.controls = controls;

function ensureCanvas(){
  if(CV && CV.parentNode) return CV;
  CV = document.createElement("canvas"); CV.id = "u2Canvas"; CV.className = "u2-canvas";
  var st = $("stage"); st.insertBefore(CV, st.firstChild);
  CV.addEventListener("pointerdown", onDown); CV.addEventListener("pointermove", onMove);
  return CV;
}
function makeRenderer(){
  if(R) return R;
  try{ R = new T.WebGLRenderer({canvas:ensureCanvas(), antialias:true, alpha:false, powerPreference:"high-performance"}); }catch(e){ R = null; throw e; }
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = false;
  return R;
}
function resize(){
  if(!S || !R || !CV) return; var w = CV.clientWidth, h = CV.clientHeight; if(!w || !h) return;
  R.setSize(w, h, false); var c = S.camera; c.aspect = w/h;
  var f = S.frame || {}, port = w/h < 1;
  var p = port ? (f.port || {pos:[0, 7.2, 17.5], look:[0, 1.6, 0], fov:50}) : (f.wide || {pos:[0, 5.2, 12.5], look:[0, 1.7, 0], fov:40});
  /* fit the play area's width: move the camera along its view line so p.w (half-width in world units at the look point) just fits */
  var look = new T.Vector3(p.look[0], p.look[1], p.look[2]), pos = new T.Vector3(p.pos[0], p.pos[1], p.pos[2]), dir = pos.clone().sub(look), base = dir.length(); dir.normalize();
  var hw = p.w || (port ? 3.9 : 5.2), need = hw/(Math.tan(p.fov*Math.PI/360)*(w/h)), d = port ? Math.max(base*.35, Math.min(base*1.2, need)) : Math.max(base, Math.min(base*1.6, need));
  pos = look.clone().addScaledVector(dir, d);
  c.fov = p.fov; c.position.copy(pos); c.lookAt(look); c.updateProjectionMatrix();
}
U.resize = resize;

/* ---------- pointer: tap a 3D thing ---------- */
var RC = new T.Raycaster(), PT = new T.Vector2();
function hitAt(e){
  if(!S) return null; var r = CV.getBoundingClientRect(); PT.x = ((e.clientX - r.left)/r.width)*2 - 1; PT.y = -((e.clientY - r.top)/r.height)*2 + 1;
  RC.setFromCamera(PT, S.camera);
  var hs = RC.intersectObjects(S.hits, true);
  for(var i=0;i<hs.length;i++){ var o = hs[i].object; while(o && !o.userData.act) o = o.parent; if(o && o.visible!==false) return {o:o, p:hs[i].point}; }
  if(S.ground){ var g = RC.intersectObject(S.ground, false); if(g.length) return {ground:g[0].point}; }
  return null;
}
function onDown(e){
  if(!S || S.busy || S.over) return; var h = hitAt(e); if(!h) return;
  try{ var a = audioCtx(); if(a && a.state==="suspended") a.resume(); }catch(_){}
  if(h.o){ S.game.hit && S.game.hit(S, h.o.userData.act, h.o, h.p); }
  else if(h.ground && S.game.ground){ S.game.ground(S, h.ground); }
}
function onMove(e){ if(!S || e.pointerType!=="mouse") return; var h = hitAt(e); CV.style.cursor = h && h.o ? "pointer" : "default"; }
function hit(o, act){ o.userData.act = act; S.hits.push(o); return o; }
function unhit(o){ var i = S.hits.indexOf(o); if(i>=0) S.hits.splice(i, 1); }
U.hit = hit; U.unhit = unhit;

/* ---------- little sounds (no files): chimes, pops, whoosh ---------- */
var AC = null;
function audioCtx(){ try{ AC = AC || new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} return AC; }
function tone(f, d, type, v, t0){ try{ if(!progress.sound) return; var a = audioCtx(); if(!a) return; var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (t0||0); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .12, t+.02); g.gain.exponentialRampToValueAtTime(.0001, t+d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+d+.02); }catch(e){} }
var SFX = {
  chime:function(i){ var n = [523, 659, 784, 988, 1175, 1319]; tone(n[(i||0)%n.length], .5, "triangle", .12); tone(n[(i||0)%n.length]*2, .35, "sine", .05, .04); },
  good:function(){ [659, 784, 1047].forEach(function(f, i){ tone(f, .35, "triangle", .11, i*.08); }); },
  oops:function(){ tone(330, .22, "sine", .09); tone(262, .3, "sine", .08, .12); },
  pop:function(){ tone(880, .09, "square", .04); tone(1320, .12, "sine", .05, .03); },
  whoosh:function(){ tone(400, .3, "sine", .05); tone(700, .25, "sine", .04, .08); },
  party:function(){ [523, 659, 784, 1047, 1319, 1568].forEach(function(f, i){ tone(f, .45, "triangle", .1, i*.09); }); },
  splash:function(){ tone(600, .15, "sine", .06); tone(900, .2, "sine", .05, .05); tone(1200, .18, "sine", .04, .1); }
};
U.sfx = SFX;

/* ---------- sparkles ---------- */
function burst(pos, colors, n, o){
  o = o || {}; n = n || 26; var geo = new T.BufferGeometry(), P = new Float32Array(n*3), C = new Float32Array(n*3), V = [];
  var col = new T.Color();
  for(var i=0;i<n;i++){ P[i*3] = pos.x; P[i*3+1] = pos.y; P[i*3+2] = pos.z; col.setHex(colors[i % colors.length]); C[i*3] = col.r; C[i*3+1] = col.g; C[i*3+2] = col.b;
    var a = Math.random()*Math.PI*2, b = Math.random()*Math.PI - Math.PI/2, sp = (o.speed || 3.2)*(.5+Math.random()*.7); V.push([Math.cos(a)*Math.cos(b)*sp, Math.abs(Math.sin(b))*sp + (o.up || 1.5), Math.sin(a)*Math.cos(b)*sp]); }
  geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("color", new T.BufferAttribute(C, 3));
  var m = new T.PointsMaterial({size:o.size || .42, map:starTex(), vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending});
  var pts = new T.Points(geo, m); pts.renderOrder = 6; S.scene.add(pts);
  S.fx.push({o:pts, t:0, life:o.life || 1.1, v:V, g:o.g!=null ? o.g : 5});
  return pts;
}
U.burst = burst;
function confetti(){
  var cols = RAINBOW.concat([0xFFFFFF, 0xFFC93C]);
  for(var i=0;i<70;i++){
    var m = new T.Mesh(new T.PlaneGeometry(.22, .34), new T.MeshBasicMaterial({color:pick(cols), side:T.DoubleSide}));
    m.position.set(rnd(-7, 7), rnd(7, 12), rnd(-4, 4)); m.rotation.set(rnd(0, 6), rnd(0, 6), 0); S.scene.add(m);
    S.fx.push({o:m, t:0, life:rnd(2.6, 3.6), conf:{vy:-rnd(2.2, 3.4), sx:rnd(-1, 1), rs:rnd(2, 6), ph:rnd(0, 6)}});
  }
}
U.confetti = confetti;
function updFx(dt){
  for(var i=S.fx.length-1;i>=0;i--){ var f = S.fx[i]; f.t += dt; var k = f.t/f.life;
    if(f.conf){ f.o.position.y += f.conf.vy*dt; f.o.position.x += Math.sin(f.t*2+f.conf.ph)*f.conf.sx*dt; f.o.rotation.x += f.conf.rs*dt; f.o.rotation.y += f.conf.rs*.7*dt; }
    else if(f.v){ var P = f.o.geometry.attributes.position; for(var j=0;j<f.v.length;j++){ f.v[j][1] -= f.g*dt; P.array[j*3] += f.v[j][0]*dt; P.array[j*3+1] += f.v[j][1]*dt; P.array[j*3+2] += f.v[j][2]*dt; } P.needsUpdate = true; f.o.material.opacity = Math.max(0, 1-k*k); }
    else if(f.fn) f.fn(k, dt);
    if(k>=1){ if(f.o){ S.scene.remove(f.o); if(f.o.geometry) f.o.geometry.dispose(); if(f.o.material) f.o.material.dispose(); } if(f.end) f.end(); S.fx.splice(i, 1); }
  }
}
/* tween anything: U.tw(seconds, function(k){...}).then(...) */
function tw(d, fn){ return new Promise(function(res){ if(!S) return res(); S.fx.push({t:0, life:Math.max(.01, d), fn:function(k){ fn(Math.min(1, k)); }, end:res}); }); }
function wait(d){ return tw(d, function(){}); }
U.tw = tw; U.wait = wait; U.back = back;
/* fly an object along a hop to a spot */
function flyTo(o, to, d, hgt){ var a = o.position.clone(); d = d || .7; hgt = hgt==null ? 1.5 : hgt; return tw(d, function(k){ var e = ease(k); o.position.lerpVectors(a, to, e); o.position.y += Math.sin(Math.PI*e)*hgt; }); }
U.flyTo = flyTo;
function wiggle(o){ var r0 = o.rotation.z; SFX.oops(); return tw(.5, function(k){ o.rotation.z = r0 + Math.sin(k*Math.PI*6)*.25*(1-k); }); }
U.wiggle = wiggle;
function pulse(o, on){ o.userData.pulse = on ? 1 : 0; if(!on && o.userData.s0) o.scale.copy(o.userData.s0); }
U.pulse = pulse;

/* ---------- the dreamy world ---------- */
function skyDome(top, mid, bot){
  var g = new T.SphereGeometry(90, 32, 16);
  var m = new T.ShaderMaterial({side:T.BackSide, depthWrite:false, fog:false, uniforms:{a:{value:new T.Color(top)}, b:{value:new T.Color(mid)}, c:{value:new T.Color(bot)}},
    vertexShader:"varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader:"uniform vec3 a; uniform vec3 b; uniform vec3 c; varying vec3 vP; vec3 toS(vec3 x){ return pow(x, vec3(1.0/2.2)); } void main(){ float h = vP.y; vec3 col = h>0.12 ? mix(b, a, smoothstep(0.12, 0.75, h)) : mix(c, b, smoothstep(-0.15, 0.12, h)); gl_FragColor = vec4(toS(col), 1.0); }"});
  return new T.Mesh(g, m);
}
function cloud(p, x, y, z, s){ var g = grp(p, x, y, z), m = std(0xFFFFFF, {r:.9, e:0xF3E8FF, ei:.35}); [[0, 0, 0, 1], [.9, -.15, .1, .75], [-.9, -.2, 0, .7], [.4, .45, 0, .7], [-.4, .35, .1, .6]].forEach(function(c){ mesh(g, sph(1), m, c[0], c[1], c[2], c[3]*1.15, c[3], c[3]); }); g.scale.setScalar(s || 1); return g; }
function candyTree(p, x, z, s, col){
  var g = grp(p, x, 0, z); mesh(g, cyl(.13, .2, 1.6, 10), std(0xC99A7A, {r:.8}), 0, .8, 0);
  var m = std(col, {r:.75}); [[0, 2.05, 0, .85], [.55, 1.75, .1, .6], [-.55, 1.8, -.05, .62], [.1, 2.55, -.05, .55], [0, 1.85, .5, .55]].forEach(function(c){ mesh(g, sph(1), m, c[0], c[1], c[2], c[3]); });
  g.scale.setScalar(s || 1); return g;
}
function lolly(p, x, z, col){ var g = grp(p, x, 0, z); mesh(g, cyl(.035, .035, .9, 6), std(0xFFFFFF), 0, .45, 0); var d = mesh(g, cyl(.32, .32, .1, 24), gloss(col, {cc:1}), 0, .95, 0); d.rotation.x = Math.PI/2; mesh(g, cyl(.16, .16, .11, 20), std(0xFFFFFF), 0, .95, .01).rotation.x = Math.PI/2; return g; }
function flower(p, x, z, col, s){ var g = grp(p, x, 0, z); mesh(g, cyl(.025, .03, .45, 6), std(0x4FB868), 0, .22, 0); var pm = std(col, {r:.6}); for(var i=0;i<5;i++){ var a = i/5*Math.PI*2; mesh(g, sph(.09), pm, Math.cos(a)*.11, .47, Math.sin(a)*.11, 1, .5, 1); } mesh(g, sph(.07), std(0xFFE17A), 0, .5, 0); g.scale.setScalar(s || 1); return g; }
function rainbow(p, x, y, z, r){ var g = grp(p, x, y, z); RAINBOW.forEach(function(c, i){ var m = mesh(g, new T.TorusGeometry(r - i*.32, .17, 10, 64, Math.PI), std(c, {r:.5, e:c, ei:.25})); }); return g; }
U.cloud = cloud; U.candyTree = candyTree; U.flower = flower; U.lolly = lolly; U.rainbow = rainbow;
function castle(p, x, z, s){
  var g = grp(p, x, 0, z), wall = gloss(0xFFD3EA, {cc:.4, r:.5}), roof = gloss(0xA77BFF, {cc:.7}), trim = std(0xFFC93C, {m:.2, r:.35});
  mesh(g, new T.BoxGeometry(4.2, 2.6, 1.8), wall, 0, 1.3, 0);
  [[-2.3, 3.6], [2.3, 3.6], [-1.1, 4.4], [1.1, 4.4]].forEach(function(t, i){ var tx = t[0], h = t[1]; mesh(g, cyl(.62, .66, h, 24), wall, tx, h/2, i<2 ? .2 : -.3); mesh(g, new T.ConeGeometry(.82, 1.5, 24), roof, tx, h + .75, i<2 ? .2 : -.3); mesh(g, cyl(.7, .7, .14, 24), trim, tx, h, i<2 ? .2 : -.3); var fl = mesh(g, new T.BoxGeometry(.04, .55, .04), std(0xFFFFFF), tx, h + 1.75, i<2 ? .2 : -.3); mesh(g, new T.BoxGeometry(.38, .24, .02), std(RAINBOW[i]), tx + .2, h + 1.9, i<2 ? .2 : -.3); });
  mesh(g, cyl(1.05, 1.1, 5.4, 28), wall, 0, 2.7, -.6); mesh(g, new T.ConeGeometry(1.35, 2.1, 28), roof, 0, 6.45, -.6); mesh(g, sph(.22), trim, 0, 7.6, -.6);
  var door = mesh(g, cyl(.55, .55, .1, 24, 1), std(0xA45FD0), 0, .9, .91); door.rotation.x = Math.PI/2; mesh(g, new T.BoxGeometry(1.1, .9, .1), std(0xA45FD0), 0, .45, .91);
  for(var i=0;i<6;i++) mesh(g, new T.BoxGeometry(.4, .35, .4), wall, -1.75 + i*.7, 2.75, .7);
  [-1.3, 1.3].forEach(function(wx){ var w = mesh(g, cyl(.28, .28, .06, 20), std(0xFFF1A8, {e:0xFFE07A, ei:.6}), wx, 1.75, .91); w.rotation.x = Math.PI/2; });
  g.scale.setScalar(s || 1); return g;
}
U.castle = castle;
function sparkleField(p, n, area, col){
  var geo = new T.BufferGeometry(), P = new Float32Array(n*3); for(var i=0;i<n;i++){ P[i*3] = rnd(-area, area); P[i*3+1] = rnd(.4, 7); P[i*3+2] = rnd(-area*.8, area*.4); }
  geo.setAttribute("position", new T.BufferAttribute(P, 3));
  var pts = new T.Points(geo, new T.PointsMaterial({size:.28, map:starTex(), color:col || 0xFFFFFF, transparent:true, depthWrite:false, blending:T.AdditiveBlending, opacity:.85})); p.add(pts); return pts;
}
/* theme: {sky:[top, mid, bottom], ground, ground2, night, castle:[x,z,s] or false, rainbow, trees, clouds} */
function world(th){
  var sc = new T.Scene(); th = th || {};
  var sky = th.sky || [0x8FC8FF, 0xD9C9FF, 0xFFD6EC]; sc.add(skyDome(sky[0], sky[1], sky[2]));
  sc.fog = new T.Fog(sky[2], 34, 80);
  var hemi = new T.HemisphereLight(th.night ? 0xB9B2FF : 0xFFF6FB, th.night ? 0x3A2E7A : 0xB7A6E8, 1); hemi.intensity = th.night ? .62 : .72; sc.add(hemi);
  var sun = new T.DirectionalLight(th.night ? 0xC9C2FF : 0xFFF1E0, 1); sun.intensity = th.night ? .55 : .85; sun.position.set(-6, 12, 9); sc.add(sun);
  var rim = new T.DirectionalLight(th.night ? 0x9F8BFF : 0xFFC9E8, 1); rim.intensity = th.night ? .45 : .3; rim.position.set(7, 5, -8); sc.add(rim);
  /* ground: soft island with a darker ring */
  var gcol = th.ground || 0x9BE8A6;
  var ground = mesh(sc, new T.CircleGeometry(34, 64), std(gcol, {r:.95}), 0, 0, 0); ground.rotation.x = -Math.PI/2;
  var ring = mesh(sc, new T.RingGeometry(9.5, 10.6, 64), std(th.ground2 || 0x86DC96, {r:1}), 0, .01, 0); ring.rotation.x = -Math.PI/2;
  /* hills far away */
  var hc = th.hills || [0xB7EFC0, 0xF9C9E3, 0xD5C6FF];
  [[-16, -22, 7, 0], [0, -28, 9, 1], [17, -21, 7.5, 2], [-27, -10, 6, 1], [27, -11, 6, 0]].forEach(function(h){ mesh(sc, sph(1), std(hc[h[3]], {r:1}), h[0], -1, h[1], h[2], h[2]*.55, h[2]); });
  if(th.trees!==false){ var tc = th.night ? [0x8E7AE0, 0x6FB7E8, 0xC08BE8] : [0xFFB3D6, 0xC7B2FF, 0x9FE6CF, 0xFFD0A8];
    for(var i=0;i<11;i++){ var a = Math.PI*1.08 + i/10*Math.PI*.84, tx = Math.cos(a)*12.5, tz = Math.sin(a)*9 - 2; if(th.keep && !th.keep(tx, tz)) continue; candyTree(sc, tx, tz, rnd(.95, 1.35), tc[i%tc.length]); } }
  if(th.castle!==false){ var cs = th.castle || [0, -14, 1.15]; castle(sc, cs[0], cs[1], cs[2]); }
  if(th.rainbow!==false && !th.night){ var rb = th.rainbow || [6, -16, 7]; rainbow(sc, rb[0], 0, rb[1], rb[2]); }
  if(th.clouds!==false){ for(var c=0;c<7;c++) cloud(sc, -22 + c*7.5 + rnd(-1, 1), rnd(8, 12), -24 + rnd(-3, 3), rnd(1.1, 1.7)); }
  /* flowers and lollipops scattered */
  var fc = [0xFF7EB9, 0xFFD84A, 0xA77BFF, 0x5FB8FF, 0xFFA552];
  var keep = th.keep || function(){ return true; };
  for(var f=0;f<26;f++){ var ang = rnd(0, Math.PI*2), rad = rnd(6.5, 11); var fx = Math.cos(ang)*rad, fz = Math.sin(ang)*rad*.75 - 1; if(fz > 4.5 || !keep(fx, fz)) continue; flower(sc, fx, fz, pick(fc), rnd(.9, 1.3)); }
  if(!th.night && th.lolly!==false) for(var l=0;l<5;l++){ var lx = pick([-1, 1])*rnd(7, 10), lz = rnd(-6, 1); if(keep(lx, lz)) lolly(sc, lx, lz, pick(fc)); }
  var spk = sparkleField(sc, th.night ? 140 : 60, 14, th.night ? 0xFFF3C4 : 0xFFFFFF);
  if(th.night){ var sg = new T.BufferGeometry(), N = 220, P = new Float32Array(N*3); for(var k=0;k<N;k++){ var u = rnd(0, Math.PI*2), v = rnd(.15, 1.2); P[k*3] = Math.cos(u)*Math.cos(v)*80; P[k*3+1] = Math.sin(v)*80; P[k*3+2] = Math.sin(u)*Math.cos(v)*80; } sg.setAttribute("position", new T.BufferAttribute(P, 3)); sc.add(new T.Points(sg, new T.PointsMaterial({size:.9, map:dotTex(), color:0xFFFFFF, transparent:true, depthWrite:false, fog:false}))); }
  return {scene:sc, ground:ground, sparkles:spk, hemi:hemi, sun:sun, rim:rim};
}
U.world = world;

/* ---------- Luna the unicorn ---------- */
function wingGeo(){
  var s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.3, .55, .9, 1.05, 1.55, 1.15); s.bezierCurveTo(1.5, .9, 1.35, .82, 1.32, .72); s.bezierCurveTo(1.55, .68, 1.6, .48, 1.5, .36); s.bezierCurveTo(1.25, .38, 1.15, .3, 1.12, .22); s.bezierCurveTo(1.3, .12, 1.28, -.05, 1.15, -.1); s.bezierCurveTo(.8, -.05, .4, -.12, 0, 0);
  return new T.ExtrudeGeometry(s, {depth:.06, bevelEnabled:true, bevelThickness:.03, bevelSize:.03, bevelSegments:2, curveSegments:16});
}
function hornGeo(){ var pts = []; for(var i=0;i<=12;i++){ var t = i/12; pts.push(new T.Vector2(.19*(1-t)*(1-.15*Math.sin(t*Math.PI*6)), t*1.0)); } return new T.LatheGeometry(pts, 24); }
function heartShape(s){ var h = new T.Shape(), k = s || 1; h.moveTo(0, -.5*k); h.bezierCurveTo(-.6*k, 0, -.55*k, .55*k, 0, .3*k); h.bezierCurveTo(.55*k, .55*k, .6*k, 0, 0, -.5*k); return h; }
function starShape(r1, r2, n){ var s = new T.Shape(); n = n || 5; for(var i=0;i<n*2;i++){ var a = Math.PI/2 + i*Math.PI/n, r = i%2 ? r2 : r1; var x = Math.cos(a)*r, y = Math.sin(a)*r; if(i) s.lineTo(x, y); else s.moveTo(x, y); } s.closePath(); return s; }
U.heartShape = heartShape; U.starShape = starShape;
function extrude(shape, d, bev){ return new T.ExtrudeGeometry(shape, {depth:d || .15, bevelEnabled:true, bevelThickness:bev || .05, bevelSize:bev || .05, bevelSegments:3, curveSegments:14}); }
U.extrude = extrude;
function makeLuna(o){
  o = o || {};
  var L = {g:new T.Group(), parts:{}, state:"idle", t:Math.random()*10, blinkAt:1.5, mood:0};
  var root = L.g, body = grp(root, 0, 0, 0); L.body = body;
  var coat = gloss(0xFFF7FB, {cc:.6, r:.42}), pinkM = gloss(0xFFDDEB, {cc:.5, r:.45}), hoof = gloss(0xC9A6FF, {cc:.9, r:.3});
  /* legs (pivots at the hips so they can walk) */
  L.legs = [];
  [[-.42, .62], [.42, .62], [-.42, -.62], [.42, -.62]].forEach(function(p){ var hip = grp(body, p[0], 1.05, p[1]); mesh(hip, cyl(.2, .19, .95, 18), coat, 0, -.48, 0); var h = mesh(hip, cyl(.23, .25, .22, 20), hoof, 0, -.95, 0); L.legs.push(hip); L.parts.hooves = (L.parts.hooves || []).concat([h]); });
  /* torso */
  mesh(body, sph(1), coat, 0, 1.42, 0, .92, .8, 1.18);
  mesh(body, sph(.72), coat, 0, 1.6, .72);
  /* blanket (hidden until styled) */
  var bl = grp(body, 0, 1.42, 0); bl.visible = false; L.parts.blanket = bl;
  var blm = gloss(0xFF7EB9, {cc:.4, r:.5}); L.parts.blanketMat = blm;
  var cap = mesh(bl, new T.SphereGeometry(1.035, 32, 12, 0, Math.PI*2, 0, .95), blm, 0, 0, -.05, .93, .8, 1.0);
  var tr = mesh(bl, new T.TorusGeometry(.79, .05, 8, 48), std(0xFFC93C, {m:.3, r:.35}), 0, .465, -.05); tr.rotation.x = Math.PI/2; tr.scale.set(1.08, 1.27, 1);
  L.parts.blanketTrim = tr;
  /* neck + head */
  var neck = grp(body, 0, 2.0, .9); L.neck = neck;
  mesh(neck, sph(.5), coat, 0, .2, 0, .9, 1.25, .9);
  var head = grp(neck, 0, .95, .22); L.head = head;
  mesh(head, sph(.78), coat, 0, 0, 0, 1, .94, .96);
  mesh(head, sph(.5), pinkM, 0, -.32, .55, 1.02, .78, .82);
  [-.15, .15].forEach(function(nx){ mesh(head, sph(.05), std(0xE88AAE), nx, -.26, .96); });
  var smile = mesh(head, new T.TorusGeometry(.13, .028, 8, 20, Math.PI), std(0xC65A8A), 0, -.48, .93); smile.rotation.z = Math.PI;
  /* eyes: big glossy, with two shines; blink by squashing the eye group */
  L.eyes = [];
  [-1, 1].forEach(function(d){
    var e = grp(head, d*.36, .08, .6); e.rotation.y = d*.38;
    mesh(e, sph(.2), gloss(0x2E2257, {cc:1, r:.15}), 0, 0, 0, .95, 1.22, .55);
    mesh(e, sph(.14), gloss(0x8A63E8, {cc:1, r:.2, e:0x4A2DA0, ei:.25}), 0, -.05, .05, .95, 1.1, .5);
    mesh(e, sph(.07), new T.MeshBasicMaterial({color:0xFFFFFF}), -.05*d - .02, .09, .11);
    mesh(e, sph(.035), new T.MeshBasicMaterial({color:0xFFFFFF}), .05*d, -.07, .11);
    for(var k=0;k<3;k++){ var ls = mesh(e, new T.BoxGeometry(.03, .13, .03), std(0x2E2257), d*(.1 + k*.05), .2 - k*.03, -.02); ls.rotation.z = -d*(.5 + k*.35); }
    L.eyes.push(e);
  });
  var cheekM = new T.MeshBasicMaterial({color:0xFF9CC6, transparent:true, opacity:.55, depthWrite:false});
  [-1, 1].forEach(function(d){ var c = mesh(head, new T.CircleGeometry(.12, 20), cheekM, d*.5, -.22, .55); c.rotation.y = d*.75; });
  /* ears */
  [-1, 1].forEach(function(d){ var ear = grp(head, d*.42, .62, -.12); ear.rotation.z = -d*.32; ear.rotation.x = -.15; mesh(ear, new T.ConeGeometry(.17, .46, 16), coat, 0, .18, 0); mesh(ear, new T.ConeGeometry(.1, .3, 12), pinkM, 0, .15, .06); });
  /* horn */
  var horn = grp(head, 0, .7, .3); horn.rotation.x = .38; L.parts.horn = horn;
  var hm = gloss(0xFFD36B, {cc:1, r:.22, m:.15, e:0xFFB347, ei:.18}); L.parts.hornMat = hm;
  mesh(horn, hornGeo(), hm, 0, 0, 0);
  L.hornGlow = mesh(horn, sph(.32), new T.MeshBasicMaterial({color:0xFFF2A8, transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending}), 0, .55, 0, 1, 1.9, 1);
  /* tiara (hidden until styled) */
  var cr = grp(head, 0, .62, .05); cr.visible = false; L.parts.crown = cr;
  var cm = gloss(0xFFC93C, {cc:1, r:.2, m:.35}); L.parts.crownMat = cm;
  var band = mesh(cr, new T.TorusGeometry(.42, .045, 8, 32, Math.PI), cm, 0, 0, 0); band.rotation.x = -Math.PI/2 + .25; band.rotation.z = Math.PI;
  [-.32, 0, .32].forEach(function(px, i){ var sp = mesh(cr, new T.ConeGeometry(.06, i===1 ? .3 : .2, 8), cm, px, .12 + (i===1 ? .05 : 0), .32 - Math.abs(px)*.35); mesh(cr, sph(.055), gloss(i===1 ? 0xFF5C8A : 0x5FB8FF, {cc:1, r:.1}), px, .1, .36 - Math.abs(px)*.35); });
  /* mane: rainbow curls down the neck + forelock */
  L.mane = [];
  var manePts = [[.08, .7, -.12, .3], [.3, .58, -.38, .34], [.46, .32, -.5, .34], [.52, .02, -.56, .33], [.52, -.3, -.6, .32], [.48, -.62, -.6, .3], [.42, -.92, -.56, .28], [.36, -1.2, -.5, .26],
    [-.12, .55, -.45, .26], [-.2, .2, -.6, .26], [-.16, -.18, -.68, .25], [-.1, -.55, -.68, .24], [-.04, -.9, -.62, .22]];
  manePts.forEach(function(p, i){ var m = mesh(head, sph(1), gloss(RAINBOW[i%6], {cc:.7, r:.35}), p[0], p[1], p[2], p[3]); L.mane.push(m); });
  [[-.3, .58, .36, .21], [-.47, .4, .36, .19], [-.56, .16, .34, .17], [-.08, .66, .3, .2]].forEach(function(p, i){ var m = mesh(head, sph(1), gloss(RAINBOW[(i+1)%6], {cc:.7, r:.35}), p[0], p[1], p[2], p[3], p[3]*.9, p[3]); L.mane.push(m); });
  L.mane.forEach(function(m){ m.userData.home = m.position.clone(); });
  /* tail */
  var tail = grp(body, 0, 1.7, -1.1); tail.rotation.x = -.5; L.tail = tail; L.tailBits = [];
  for(var i=0;i<9;i++){ var t = i/8, m = mesh(tail, sph(1), gloss(RAINBOW[i%6], {cc:.7, r:.35}), Math.sin(t*3.2)*.22, .15 - t*1.3 + Math.sin(t*Math.PI)*.55, -t*.85, .38 - t*.15); L.tailBits.push(m); }
  var bow = grp(tail, 0, .05, .05); L.parts.bow = bow; bow.visible = false;
  /* wings */
  L.wings = []; L.parts.wingMats = []; var WC = [0xFFC2E0, 0xF3C6FF, 0xD9CCFF, 0xC4E4FF, 0xBDF0E4];
  for(var wi=0;wi<5;wi++) L.parts.wingMats.push(gloss(WC[wi], {cc:.6, r:.35}));
  [-1, 1].forEach(function(d){ var pv = grp(body, d*.5, 1.95, .05); pv.rotation.x = -.35;
    var fan = grp(pv, 0, 0, 0); fan.rotation.z = -d*.55;
    for(var f=0;f<5;f++){ var a = (-.35 + f*.24), len = .62 - Math.abs(f-1.5)*.06; var fe = grp(fan, 0, 0, 0); fe.rotation.z = -d*a;
      mesh(fe, sph(1), L.parts.wingMats[f], 0, len*.85, -f*.05, .15, len, .07); }
    L.wings.push(pv); });
  /* soft shadow */
  L.shadow = blob(null, 1.7, 0, 0); L.shadow.material.opacity = 1;
  L.size = o.size || 1; root.scale.setScalar(L.size);
  return L;
}
U.makeLuna = makeLuna;
/* colours */
function setMane(L, c){ L.mane.forEach(function(m, i){ m.material.color.setHex(c==="rainbow" ? RAINBOW[i%6] : (PAL[c] || c)); }); L.maneC = c; }
function setTail(L, c){ L.tailBits.forEach(function(m, i){ m.material.color.setHex(c==="rainbow" ? RAINBOW[i%6] : (PAL[c] || c)); }); L.tailC = c; }
function setWings(L, c){ var WC = [0xFFC2E0, 0xF3C6FF, 0xD9CCFF, 0xC4E4FF, 0xBDF0E4]; L.parts.wingMats.forEach(function(m, i){ m.color.setHex(c==="rainbow" ? RAINBOW[i] : c==="pastel" ? WC[i] : c==="white" ? 0xFFF6FB : lighten(PAL[c] || c, .1 + i*.12)); }); L.wingsC = c; }
function setHorn(L, c){ var h = PAL[c] || c; L.parts.hornMat.color.setHex(h); L.parts.hornMat.emissive.setHex(h); L.hornC = c; }
function setBlanket(L, c){ L.parts.blanket.visible = !!c; if(c) L.parts.blanketMat.color.setHex(PAL[c] || c); L.blanketC = c || null; }
function setCrown(L, c){ L.parts.crown.visible = !!c; if(c) L.parts.crownMat.color.setHex(PAL[c] || c); L.crownC = c || null; }
function lighten(h, k){ var c = new T.Color(h); var w = new T.Color(0xFFFFFF); c.lerp(w, k); return c.getHex(); }
U.setMane = setMane; U.setTail = setTail; U.setWings = setWings; U.setHorn = setHorn; U.setBlanket = setBlanket; U.setCrown = setCrown;
function lunaTick(L, dt){
  L.t += dt; var t = L.t;
  var fly = L.state==="fly", walk = L.state==="walk";
  /* breathe + bob */
  var by = fly ? 1.1 + Math.sin(t*2.6)*.18 : Math.sin(t*2.2)*.02;
  if(L.hop>0){ L.hop -= dt; var k = 1 - Math.max(0, L.hop)/.6; by += Math.sin(Math.PI*Math.min(1, k))*.9; }
  L.body.position.y = by;
  L.body.scale.y = 1 + Math.sin(t*2.2)*.012;
  L.head.rotation.z = Math.sin(t*1.1)*.06 + (L.tilt || 0);
  L.head.rotation.x = Math.sin(t*1.7)*.04 - (L.nod>0 ? Math.sin((.5-L.nod)*Math.PI*4)*.25 : 0); if(L.nod>0) L.nod -= dt;
  L.tail.rotation.y = Math.sin(t*(walk || fly ? 5 : 2.4))*.35;
  /* wings: gentle when idle, flap when flying or happy */
  var fl = fly ? Math.sin(t*12)*.55 : (L.hop>0 ? Math.sin(t*14)*.4 : Math.sin(t*1.8)*.08);
  L.wings[0].rotation.z = fl*.9; L.wings[1].rotation.z = -fl*.9;
  /* legs */
  L.legs.forEach(function(l, i){ l.rotation.x = walk ? Math.sin(t*10 + (i===0 || i===3 ? 0 : Math.PI))*.5 : fly ? .35*(i<2 ? -1 : 1) : 0; });
  /* blink */
  L.blinkAt -= dt; var bs = 1; if(L.blinkAt < 0){ bs = Math.max(.08, Math.abs(L.blinkAt + .07)/.07); if(L.blinkAt < -.14){ L.blinkAt = rnd(2.2, 4.5); } }
  if(L.sleepy) bs = .25;
  L.eyes.forEach(function(e){ e.scale.y = bs; });
  /* horn glow */
  if(L.glow>0){ L.glow -= dt; L.hornGlow.material.opacity = Math.max(0, Math.min(.85, L.glow))*.9; } else L.hornGlow.material.opacity = 0;
  if(L.shadow){ L.shadow.position.x = L.g.position.x; L.shadow.position.z = L.g.position.z; var sc = 1/(1 + (by + L.g.position.y)*.3); L.shadow.scale.setScalar(L.size*sc); L.shadow.material.opacity = Math.max(.25, sc); }
}
function happy(L){ L.hop = .6; L.glow = 1.1; SFX.chime(3); }
function nod(L){ L.nod = .5; }
U.happy = happy; U.nod = nod;
/* walk / fly Luna to a spot */
function lunaGo(L, to, mode, speed){
  var from = L.g.position.clone(), d = from.distanceTo(to), dur = Math.max(.35, d/(speed || (mode==="fly" ? 6 : 4.2)));
  var ang = Math.atan2(to.x - from.x, to.z - from.z), r0 = L.g.rotation.y, dr = ((ang - r0 + Math.PI*3) % (Math.PI*2)) - Math.PI;
  L.state = mode || "walk";
  return tw(dur, function(k){ var e = ease(k); L.g.position.lerpVectors(from, to, e); L.g.rotation.y = r0 + dr*Math.min(1, k*3); }).then(function(){ L.state = L.home || "idle"; });
}
function lunaFace(L, ang, d){ var r0 = L.g.rotation.y, dr = ((ang - r0 + Math.PI*3) % (Math.PI*2)) - Math.PI; return tw(d || .4, function(k){ L.g.rotation.y = r0 + dr*ease(k); }); }
U.lunaGo = lunaGo; U.lunaFace = lunaFace;
function addLuna(o){ var L = makeLuna(o); S.scene.add(L.g); S.scene.add(L.shadow); S.lunas.push(L); return L; }
U.addLuna = addLuna;

/* ---------- shared pieces for the games ---------- */
function glow(p, col, s, op){ var sp = new T.Sprite(new T.SpriteMaterial({map:dotTex(), color:col, transparent:true, opacity:op || .7, depthWrite:false, blending:T.AdditiveBlending})); sp.scale.set(s, s, 1); sp.renderOrder = 4; if(p) p.add(sp); return sp; }
U.glow = glow;
var INVIS = null;
function pad(p, r, y, sy){ var m = new T.Mesh(sph(r), INVIS || (INVIS = new T.MeshBasicMaterial({visible:false}))); m.position.y = y || 0; if(sy) m.scale.y = sy; p.add(m); return m; }
U.pad = pad;
function cg(k, fn){ return GEO[k] || (GEO[k] = fn()); }
U.cg = cg;
function star3(p, col, s){ var geo = cg("star3", function(){ var g = extrude(starShape(.5, .23, 5), .16, .07); g.translate(0, 0, -.08); return g; }); var m = mesh(p, geo, gloss(col, {cc:1, r:.18, e:col, ei:.3}), 0, 0, 0); m.scale.setScalar(s || 1); return m; }
U.star3 = star3;
function gem3(p, col, s){ var m = mesh(p, cg("gem", function(){ return new T.OctahedronGeometry(.5, 0); }), gloss(col, {cc:1, r:.12, e:col, ei:.35, m:.1}), 0, 0, 0); m.material.flatShading = true; m.scale.set(s || 1, (s || 1)*1.35, s || 1); return m; }
U.gem3 = gem3;
function heart3(p, col, s){ var geo = cg("heart3", function(){ var g = extrude(heartShape(1), .16, .07); g.translate(0, 0, -.08); return g; }); var m = mesh(p, geo, gloss(col, {cc:1, r:.2, e:col, ei:.25}), 0, 0, 0); m.scale.setScalar(s || 1); return m; }
U.heart3 = heart3;
function unspin(o){ var i = S.spin.indexOf(o); if(i>=0) S.spin.splice(i, 1); }
U.unspin = unspin;
function bob(o, y, rs){ o.userData.bob = y; o.userData.ph = Math.random()*6; if(rs) o.userData.rs = rs; S.spin.push(o); return o; }
U.bob = bob;
function popIn(o, d, s){ s = s || 1; o.scale.setScalar(.01); return tw(d || .45, function(k){ o.scale.setScalar(Math.max(.01, back(k)*s)); }); }
function popOut(o, d){ var s0 = o.scale.x; return tw(d || .3, function(k){ o.scale.setScalar(Math.max(.001, s0*(1-k))); }).then(function(){ if(o.parent) o.parent.remove(o); }); }
U.popIn = popIn; U.popOut = popOut;
/* spread n spots in a box, kept apart (fixed tries, never loops forever) */
function spread(n, x0, x1, z0, z1, gap, avoid){
  var out = [], tries = 0; avoid = avoid || [];
  while(out.length < n && tries < 600){ tries++; var g2 = tries > 400 ? gap*.7 : gap; var p = {x:rnd(x0, x1), z:rnd(z0, z1)}, ok = true;
    for(var i=0;i<out.length;i++){ if(Math.hypot(out[i].x - p.x, out[i].z - p.z) < g2){ ok = false; break; } }
    for(var j=0;ok && j<avoid.length;j++){ if(Math.hypot(avoid[j].x - p.x, avoid[j].z - p.z) < (avoid[j].r || g2)){ ok = false; } }
    if(ok) out.push(p); }
  while(out.length < n) out.push({x:rnd(x0, x1), z:rnd(z0, z1)});
  return out;
}
U.spread = spread;
/* little pictures drawn on canvas (no emoji fonts needed) */
function sym(x, kind, cx, cy, r, col){
  x.save(); x.translate(cx, cy); x.fillStyle = col || "#FF5C8A"; x.strokeStyle = "rgba(60,30,110,.35)"; x.lineWidth = r*.08; x.lineJoin = "round";
  x.beginPath();
  if(kind==="heart"){ x.moveTo(0, r*.75); x.bezierCurveTo(-r*1.25, -r*.1, -r*.6, -r*1.05, 0, -r*.4); x.bezierCurveTo(r*.6, -r*1.05, r*1.25, -r*.1, 0, r*.75); }
  else if(kind==="star"){ for(var i=0;i<10;i++){ var a = -Math.PI/2 + i*Math.PI/5, rr2 = i%2 ? r*.42 : r; x.lineTo(Math.cos(a)*rr2, Math.sin(a)*rr2); } x.closePath(); }
  else if(kind==="moon"){ x.arc(0, 0, r*.85, Math.PI*.3, Math.PI*1.7, false); x.arc(r*.42, -r*.08, r*.68, Math.PI*1.55, Math.PI*.45, true); x.closePath(); }
  else if(kind==="drop"){ x.moveTo(0, -r); x.bezierCurveTo(r*.2, -r*.5, r*.8, 0, r*.7, r*.35); x.arc(0, r*.35, r*.7, 0, Math.PI, false); x.bezierCurveTo(-r*.8, 0, -r*.2, -r*.5, 0, -r); }
  else if(kind==="leaf"){ x.moveTo(-r*.8, r*.7); x.bezierCurveTo(-r*.9, -r*.5, r*.2, -r*1, r*.9, -r*.85); x.bezierCurveTo(r*.85, r*.2, -r*.1, r*.9, -r*.8, r*.7); }
  else if(kind==="gem"){ x.moveTo(-r*.8, -r*.25); x.lineTo(-r*.45, -r*.75); x.lineTo(r*.45, -r*.75); x.lineTo(r*.8, -r*.25); x.lineTo(0, r*.85); x.closePath(); }
  else if(kind==="flower"){ for(var k=0;k<5;k++){ var a2 = k*Math.PI*2/5; x.moveTo(Math.cos(a2)*r*.5 + r*.38, Math.sin(a2)*r*.5); x.arc(Math.cos(a2)*r*.5, Math.sin(a2)*r*.5, r*.38, 0, Math.PI*2); } }
  else if(kind==="apple"){ x.arc(-r*.3, r*.1, r*.62, 0, Math.PI*2); x.moveTo(r*.92, r*.1); x.arc(r*.3, r*.1, r*.62, 0, Math.PI*2); }
  else if(kind==="ball"){ x.arc(0, 0, r*.85, 0, Math.PI*2); }
  else if(kind==="circle"){ x.arc(0, 0, r*.85, 0, Math.PI*2); }
  else if(kind==="square"){ x.rect(-r*.75, -r*.75, r*1.5, r*1.5); }
  else if(kind==="triangle"){ x.moveTo(0, -r*.85); x.lineTo(r*.9, r*.7); x.lineTo(-r*.9, r*.7); x.closePath(); }
  else if(kind==="cloud"){ x.arc(-r*.4, r*.15, r*.45, 0, Math.PI*2); x.arc(r*.1, -r*.15, r*.55, 0, Math.PI*2); x.arc(r*.55, r*.2, r*.4, 0, Math.PI*2); }
  x.fill(); x.stroke();
  if(kind==="apple"){ x.fillStyle = "#7A4B2A"; x.fillRect(-r*.06, -r*.85, r*.12, r*.4); x.fillStyle = "#57C25E"; x.beginPath(); x.ellipse(r*.28, -r*.7, r*.3, r*.14, -.5, 0, Math.PI*2); x.fill(); }
  if(kind==="ball"){ x.strokeStyle = "#fff"; x.lineWidth = r*.16; x.beginPath(); x.arc(0, 0, r*.55, -.6, .9); x.stroke(); x.beginPath(); x.arc(0, 0, r*.55, Math.PI-.6, Math.PI+.9); x.stroke(); }
  if(kind==="flower"){ x.fillStyle = "#FFD84A"; x.beginPath(); x.arc(0, 0, r*.3, 0, Math.PI*2); x.fill(); }
  if(kind==="gem"){ x.strokeStyle = "rgba(255,255,255,.7)"; x.lineWidth = r*.07; x.beginPath(); x.moveTo(-r*.8, -r*.25); x.lineTo(r*.8, -r*.25); x.moveTo(-r*.2, -r*.75); x.lineTo(0, r*.85); x.stroke(); }
  x.restore();
}
U.sym = sym;
function symTex(kind, col, bg){ return canvasTex(160, 160, function(x){ if(bg){ x.fillStyle = bg; x.beginPath(); x.arc(80, 80, 74, 0, Math.PI*2); x.fill(); } sym(x, kind, 80, 84, 52, col); }); }
U.symTex = symTex;
function hexCss(h){ return "#"+("000000"+(h>>>0).toString(16)).slice(-6); }
U.hexCss = hexCss;
function ask(t, h, tip, quiet){ task(t, h, tip); if(!quiet) speak(t); }
U.ask = ask;
/* page style for the new controls */
(function(){ if(document.getElementById("u2css")) return; var st = document.createElement("style"); st.id = "u2css"; st.textContent = [
  ".u2-canvas{position:absolute;inset:0;width:100%;height:100%;display:none;touch-action:none}",
  ".wl-embed .game-controls.u2-ctl{bottom:12px;width:min(760px,96%);gap:8px}",
  ".u2-row{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;width:100%}",
  ".u2-tab{background:#fff;border:3px solid #fff;border-radius:16px;padding:9px 13px;font:900 15px/1 Grandstander,system-ui,sans-serif;color:#4B3A8C;box-shadow:0 4px 0 #CDBBF4;cursor:pointer}",
  ".u2-tab.on{background:linear-gradient(180deg,#B892FF,#8A5CE6);color:#fff;box-shadow:0 4px 0 #5B3DA8}",
  ".u2-sw{width:44px;height:44px;border-radius:50%;border:4px solid #fff;box-shadow:0 4px 0 rgba(91,61,168,.35),0 0 0 2px rgba(91,61,168,.12) inset;cursor:pointer;padding:0}",
  ".u2-sw.on{outline:4px solid #FFC83A;outline-offset:2px}",
  ".u2-sw.none{background:#fff repeating-linear-gradient(45deg,#fff 0 6px,#F1ECFF 6px 12px)!important;font:900 18px/1 Grandstander,sans-serif;color:#B9A8E8}",
  ".u2-sw.glow{animation:u2glow 1s ease-in-out infinite}",
  ".u2-tab.glow{animation:u2glow 1s ease-in-out infinite}",
  "@keyframes u2glow{0%,100%{transform:scale(1)}50%{transform:scale(1.16);box-shadow:0 0 0 6px rgba(255,200,58,.75)}}",
  ".u2-big{background:linear-gradient(180deg,#FF9A5C,#F27636);color:#fff;border:0;border-radius:999px;padding:13px 22px;font:900 19px/1 Grandstander,sans-serif;box-shadow:0 5px 0 #D65B25;cursor:pointer}",
  "@media(max-width:620px){.u2-sw{width:38px;height:38px;border-width:3px}.u2-tab{padding:8px 10px;font-size:14px}.u2-big{font-size:17px;padding:11px 18px}}"
].join("\n"); document.head.appendChild(st); })();

/* ---------- running a game ---------- */
function loop(t){
  if(!S) return; RAF = requestAnimationFrame(loop);
  var dt = Math.min(.05, (t - (LAST || t))/1000); LAST = t; S.time += dt;
  S.lunas.forEach(function(L){ lunaTick(L, dt); });
  for(var i=0;i<S.spin.length;i++){ var o = S.spin[i]; if(o.userData.bob!=null) o.position.y = o.userData.bob + Math.sin(S.time*2.4 + o.userData.ph)*.18; if(o.userData.rs) o.rotation.y += o.userData.rs*dt; }
  for(var j=0;j<S.hits.length;j++){ var h = S.hits[j]; if(h.userData.pulse){ if(!h.userData.s0) h.userData.s0 = h.scale.clone(); var k = 1 + Math.sin(S.time*7)*.09; h.scale.set(h.userData.s0.x*k, h.userData.s0.y*k, h.userData.s0.z*k); } }
  if(S.sparkles){ S.sparkles.material.opacity = .55 + Math.sin(S.time*2)*.3; S.sparkles.rotation.y = Math.sin(S.time*.05)*.2; }
  updFx(dt);
  if(S.game.tick) S.game.tick(S, dt);
  R.render(S.scene, S.camera);
}
function cleanup(){
  if(!S) return;
  cancelAnimationFrame(RAF); RAF = 0;
  S.scene.traverse(function(o){ if(o.geometry && !o.geometry.__shared) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material) ? o.material : [o.material]).forEach(function(m){ if(m.map && m.map!==DOT && m.map!==STARTEX && m.map!==SHADOW) m.map.dispose(); m.dispose(); }); } });
  S = null; GEO = {}; DOT = STARTEX = SHADOW = null;
}
U.start = function(id){
  var game = U.games[id]; if(!game) return false;
  U.stop();
  try{ gameOpenID = id; }catch(e){}
  var gc = $("gameCanvas"); if(gc) gc.style.display = "none";
  $("gameOverlay").hidden = false; $("finish").hidden = true; $("toast").textContent = ""; controls("");
  var gt = $("gameTitle"), gw = $("gameWorld"); var meta = (window.games || []).filter ? null : null;
  try{ var gd = games.find(function(g){ return g.id===id; }); gt.textContent = gd ? gd.name : id; gw.textContent = "Unicorn Dreamland · "+ageLabels[progress.age]; }catch(e){}
  try{ $("gameSound").textContent = progress.sound ? "🔊" : "🔇"; }catch(e){}
  $("loading").hidden = false; $("loading").textContent = "Luna is getting ready…";
  if(hint0===null) hint0 = $("hint").onclick;
  $("hint").onclick = function(){ if(S && S.game.hint) S.game.hint(S); };
  var token = U.token = {};
  var fontsReady = (document.fonts && document.fonts.load) ? Promise.race([Promise.all([document.fonts.load('900 72px Grandstander'), document.fonts.load('600 16px Lexend')]), new Promise(function(r){ setTimeout(r, 1500); })]) : Promise.resolve();
  fontsReady.catch(function(){}).then(function(){ if(U.token!==token) return; requestAnimationFrame(function(){
    try{
      makeRenderer(); ensureCanvas(); CV.style.display = "block";
      var cr = CV.getBoundingClientRect();
      var W = world(typeof game.theme==="function" ? game.theme(age()) : (game.theme || {}));
      S = {id:id, game:game, scene:W.scene, ground:W.ground, sparkles:W.sparkles, hemi:W.hemi, sunL:W.sun, rim:W.rim, camera:new T.PerspectiveCamera(40, 1, .1, 200), hits:[], spin:[], fx:[], lunas:[], points:0, goal:game.goal ? game.goal(age()) : 5, time:0, busy:false, over:false, miss:0, A:age(), frame:game.frame, port:cr.width>0 && cr.width < cr.height*.95, round:0};
      game.setup(S);
      resize(); points();
      $("loading").hidden = true;
      LAST = 0; RAF = requestAnimationFrame(loop);
      if(!RO && window.ResizeObserver){ RO = new ResizeObserver(function(){ resize(); }); RO.observe($("stage")); }
      setTimeout(function(){ if(S && S.game===game) game.round(S); }, 350);
    }catch(e){ console.error(e); $("loading").innerHTML = '<div class="error-msg">This game needs a device that can show 3D. Please try another game.</div>'; }
  }); });
  return true;
};
U.stop = function(){ U.token = null; cleanup(); var gcx = $("gameControls"); if(gcx){ gcx.className = "game-controls"; if(CV && CV.style.display==="block") gcx.innerHTML = ""; } if(CV) CV.style.display = "none"; var gc = $("gameCanvas"); if(gc) gc.style.display = ""; if(hint0!==null){ $("hint").onclick = hint0; hint0 = null; } };
U.active = function(){ return !!S; };
U.R = function(){ return R; };
U.solve = function(){ if(S && !S.busy && !S.over && S.game.solve) return S.game.solve(S); return null; };
U.live = function(s){ return S===s && !s.over; };
U.S = function(){ return S; };
/* a round was answered right */
U.win = function(s, msg, next){
  s.points++; s.round++; points(); s.miss = 0; SFX.good();
  toast(msg || pick(["Great job!", "Wonderful!", "You did it!", "Amazing!", "Super!"]));
  s.lunas.forEach(happy);
  if(s.points >= s.goal){ s.busy = true; setTimeout(function(){ U.finish(s); }, 900); return true; }
  s.busy = true; setTimeout(function(){ if(S===s){ s.busy = false; (next || s.game.round)(s); } }, 1300);
  return false;
};
U.miss = function(s, msg, sayIt){ s.miss++; SFX.oops(); toast(msg || "Try again!"); if(sayIt!==false) speak(msg || "Try again!"); if(s.miss>=2 && s.game.hint) s.game.hint(s, true); };
U.finish = function(s){
  if(s.over) return; s.over = true; SFX.party(); confetti();
  s.lunas.forEach(function(L){ happy(L); setTimeout(function(){ if(S===s) happy(L); }, 700); });
  setTimeout(function(){ if(S!==s) return; try{ award(s.id); }catch(e){}
    var g = null; try{ g = games.find(function(x){ return x.id===s.id; }); }catch(e){}
    $("finishText").textContent = (s.game.done || "You helped Luna!")+" You earned 3 stars!"; $("finish").hidden = false; speak("Wonderful work! You earned three stars!"); }, 1600);
};
})();
