/* v211 Unicorn Dreamland games, part 1: Luna's Rainbow Flight (counting, colours, adding),
   Rainbow Bridge Builder (patterns) and Sparkle Potion Lab (following a recipe in order). Needs u2-core.js. */
(function(){
'use strict';
var U = window.U2, T = window.THREE; if(!U || !T) return;
var mesh = U.mesh, grp = U.grp, sph = U.sph, cyl = U.cyl, std = U.std, gloss = U.gloss, label = U.label;
var rnd = U.rnd, ri = U.ri, pick = U.pick, shuffle = U.shuffle, PAL = U.PAL, SFX = U.sfx;
function V3(x, y, z){ return new T.Vector3(x || 0, y || 0, z || 0); }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
var COLS = ["pink", "orange", "yellow", "green", "blue", "purple"];
function cn(c){ return U.CNAME[c] || c; }
function later(S, ms, fn){ setTimeout(function(){ if(U.live(S)) fn(); }, ms); }
function turnTo(o, want, k){ var d = ((want - o.rotation.y + Math.PI*3) % (Math.PI*2)) - Math.PI; o.rotation.y += d*Math.min(1, k); }

/* ======================= 1. Luna's Rainbow Flight ======================= */
function fStar(S, x, y, z, col, num){
  var g = grp(S.scene, x, y, z); U.bob(g, y);
  var st = U.star3(g, PAL[col], 1.05); st.userData.rs = rnd(1, 1.8); S.spin.push(st);
  U.glow(g, PAL[col], 2.2, .38);
  if(num!=null){ var lb = label(String(num), {round:true, fs:70, ring:"#FFC83A", size:.7}); lb.position.set(0, 0, .32); g.add(lb); }
  U.pad(g, .8);
  g.userData.col = col; g.userData.num = num; g.userData.home = V3(x, y, z);
  U.popIn(g, .35 + Math.random()*.3);
  S.stars.push(g); return U.hit(g, "star");
}
function fClear(S){
  S.stars.forEach(function(g){ U.unhit(g); U.unspin(g); U.popOut(g); });
  S.caught.forEach(function(g){ U.unspin(g); U.popOut(g); });
  S.slots.forEach(function(g){ U.popOut(g); });
  S.stars = []; S.caught = []; S.slots = [];
}
function fSlots(S, n, target){
  var gap = 1.25, x0 = -(n-1)/2*gap - (target!=null ? .55 : 0);
  for(var i=0;i<n;i++){
    var g = grp(S.rail, x0 + i*gap, 0, 0);
    U.cloud(g, 0, .25, 0, .3);
    var gh = U.star3(g, 0xFFFFFF, .62); gh.position.y = .95; gh.material.transparent = true; gh.material.opacity = .4; gh.material.depthWrite = false; g.userData.ghost = gh;
    U.popIn(g, .4); S.slots.push(g);
    if(target!=null && i<n-1){ var pl = label("+", {bg:null, fs:80, fg:"#7A4FD0", size:.7}); pl.position.set(x0 + (i+.5)*gap, .95, .1); S.rail.add(pl); S.slots.push(pl); }
  }
  if(target!=null){ var eq = label("= "+target, {fs:72, bg:"#FFF6C9", ring:"#FFC83A", fg:"#6B4A00", size:.78}); eq.position.set(x0 + (n-.35)*gap + .35, .95, .1); S.rail.add(eq); S.slots.push(eq); }
}
function fSum(S){ return S.caught.reduce(function(a, g){ return a + g.userData.num; }, 0); }
function fReturnAll(S){
  S.slots.forEach(function(x){ if(x.userData.ghost) x.userData.ghost.visible = true; });
  S.caught.splice(0).forEach(function(g){ fReturn(S, g); });
}
function fReturn(S, g){
  U.unspin(g); var h = g.userData.home, s0 = g.scale.x;
  U.tw(.6, function(k){ g.scale.setScalar(s0 + (1 - s0)*k); });
  U.flyTo(g, h, .6, 1).then(function(){ if(!U.live(S)) return; U.bob(g, h.y); S.stars.push(g); U.hit(g, "star"); });
}
function fCatch(S, g){
  var col = g.userData.col, i = S.caught.length, slots = S.slots.filter(function(x){ return x.userData.ghost; }), slot = slots[i];
  if(!slot) return;
  U.unhit(g); U.unspin(g); U.pulse(g, false); S.stars.splice(S.stars.indexOf(g), 1);
  var p = g.position.clone();
  S.to.set(clamp(p.x, -4.6, 4.6), Math.max(0, p.y - 2.75), Math.min(1.6, p.z + .5));
  S.L.glow = .9;
  U.burst(p, [PAL[col], 0xFFFFFF, 0xFFF1A8], 24); SFX.chime(i);
  S.caught.push(g);
  var to = slot.getWorldPosition(V3()).add(V3(0, .95, 0));
  U.tw(.6, function(k){ g.scale.setScalar(1 - .38*k); });
  return U.flyTo(g, to, .6, 1.4).then(function(){
    if(!U.live(S)) return;
    slot.userData.ghost.visible = false; U.bob(g, to.y);
    U.burst(to, [PAL[col], 0xFFFFFF], 12, {speed:1.6, up:.6});
    if(S.mode!=="sum"){ var n = S.caught.indexOf(g) + 1; var lb = label(String(n), {round:true, fs:64, bg:"#fff", ring:U.hexCss(PAL[col]), size:.62}); lb.position.set(0, 1.85, 0); slot.add(lb); U.popIn(lb, .3, .62); U.say(String(n)); }
  });
}
var FL = U.games["u-flight"] = {
  theme:{sky:[0x6FBFFF, 0xC9B8FF, 0xFFD1EA], castle:[-8, -17, 1.1], rainbow:[4, -14, 8.5]},
  frame:{wide:{pos:[0, 4.4, 14], look:[0, 2.75, 0], fov:42, w:5.4}, port:{pos:[0, 5.4, 19.5], look:[0, 3.2, 0], fov:56, w:3.9}},
  goal:function(A){ return [4, 5, 6][A]; },
  done:"You helped Luna catch the rainbow stars!",
  setup:function(S){
    var L = S.L = U.addLuna({size:.7}); L.home = "fly"; L.state = "fly"; L.g.position.set(0, .3, 1.5);
    S.to = L.g.position.clone(); S.stars = []; S.slots = []; S.caught = [];
    S.rail = grp(S.scene, 0, 0, S.port ? 2.7 : 3.7);
    for(var i=0;i<6;i++) U.cloud(S.scene, rnd(-10, 10), rnd(2.5, 6), rnd(-9, -5), rnd(.45, .75));
  },
  round:function(S){
    fClear(S); S.busy = true;
    var A = S.A, r = S.round, X = S.port ? 3.1 : 4.5, Y1 = S.port ? 5.3 : 5.3, list = [];
    if(A===0){ S.mode = "count"; S.need = [2, 3, 3, 4][Math.min(r, 3)]; for(var i=0;i<S.need;i++) list.push({c:COLS[(r*2 + i)%6]}); }
    else if(A===1){ S.mode = "color"; S.need = [3, 3, 4, 4, 5][Math.min(r, 4)]; S.want = COLS[(r*2 + ri(0, 1))%6];
      var oth = shuffle(COLS.filter(function(c){ return c!==S.want; })).slice(0, r<2 ? 1 : 2), extra = [2, 2, 3, 3, 4][Math.min(r, 4)];
      for(var j=0;j<S.need;j++) list.push({c:S.want}); for(var k=0;k<extra;k++) list.push({c:oth[k%oth.length]}); }
    else { S.mode = "sum"; S.k = r<3 ? 2 : 3; var nums = [];
      if(S.k===2){ S.target = [6, 8, 10][r] || ri(7, 12); var a = ri(1, S.target - 1 > 9 ? 9 : S.target - 1); if(S.target - a > 9) a = S.target - 9; nums = [a, S.target - a]; }
      else { S.target = [10, 12, 15][r-3] || ri(10, 15); var a1 = ri(2, 6), b1 = ri(2, 6), c1 = S.target - a1 - b1; while(c1 > 9){ a1++; c1--; } if(c1 < 1) c1 = 1; S.target = a1 + b1 + c1; nums = [a1, b1, c1]; }
      for(var m=0;m<(S.k===2 ? 4 : 4);m++) nums.push(ri(1, 9));
      shuffle(nums).forEach(function(n){ list.push({c:COLS[ri(0, 5)], n:n}); }); }
    var spots = U.spread(list.length, -X, X, 2.3, Y1, 1.6, [{x:S.L.g.position.x, z:2.6, r:1.3}]);
    later(S, 380, function(){
      list.forEach(function(it, i){ fStar(S, spots[i].x, spots[i].z, rnd(-1.8, .9), it.c, it.n); });
      fSlots(S, S.mode==="sum" ? S.k : S.need, S.mode==="sum" ? S.target : null);
      S.busy = false;
      if(S.mode==="count") U.ask("Catch all the stars!", "Tap a star. Luna flies to it. Let's count together!", "Count each star as it lands.");
      else if(S.mode==="color") U.ask("Catch the "+S.need+" "+cn(S.want)+" stars!", "Only "+cn(S.want)+" stars go in the row. Count them as they land.", "Look for the colour "+cn(S.want)+".");
      else U.ask("Catch "+S.k+" stars that make "+S.target+"!", "Add the numbers on the stars.", "Two or three stars, added together, must make "+S.target+".");
    });
  },
  hit:function(S, act, g){
    if(act!=="star") return;
    if(S.mode==="color" && g.userData.col!==S.want){ U.wiggle(g); U.miss(S, "That one is "+cn(g.userData.col)+". Catch "+cn(S.want)+" stars!"); return; }
    var pr = fCatch(S, g); if(!pr) return;
    if(S.mode!=="sum"){
      if(S.caught.length >= S.need){ S.busy = true; pr.then(function(){ later(S, 450, function(){ var m = "You caught "+S.need+" stars!"; U.say(m); U.win(S, m); }); }); }
      return;
    }
    var sum = fSum(S), left = S.k - S.caught.length, parts = S.caught.map(function(x){ return x.userData.num; });
    U.task("Catch "+S.k+" stars that make "+S.target+"!", parts.join(" + ")+" = "+sum+(left ? "  ·  "+left+" more" : ""));
    var bad = left===0 ? sum!==S.target : (sum + left > S.target || sum + left*9 < S.target);
    if(bad){ S.busy = true; pr.then(function(){ later(S, 350, function(){ S.busy = false; var m = parts.join(" plus ")+" is "+sum+". We need "+S.target+"."; fReturnAll(S); U.task("Catch "+S.k+" stars that make "+S.target+"!", "Add the numbers on the stars."); U.miss(S, sum > S.target ? "Too big! "+m : m); }); }); return; }
    if(left===0){ S.busy = true; pr.then(function(){ later(S, 400, function(){ var m = parts.join(" plus ")+" makes "+S.target+"!"; U.say(m); U.win(S, parts.join(" + ")+" = "+S.target+"!"); }); }); }
    else U.say(String(g.userData.num));
  },
  goodStar:function(S){
    if(S.mode==="count") return S.stars[0];
    if(S.mode==="color") return S.stars.filter(function(g){ return g.userData.col===S.want; })[0];
    var sum = fSum(S), left = S.k - S.caught.length;
    for(var i=0;i<S.stars.length;i++){ var n = S.stars[i].userData.num;
      if(left===1 && sum + n===S.target) return S.stars[i];
      if(left>1){ for(var j=0;j<S.stars.length;j++){ if(j===i) continue; var n2 = S.stars[j].userData.num; if(left===2 && sum + n + n2===S.target) return S.stars[i];
        if(left===3){ for(var q=0;q<S.stars.length;q++){ if(q!==i && q!==j && n + n2 + S.stars[q].userData.num===S.target) return S.stars[i]; } } } } }
    return S.stars[0];
  },
  hint:function(S){ var g = FL.goodStar(S); if(!g) return; S.stars.forEach(function(x){ U.pulse(x, false); }); U.pulse(g, true);
    var m = S.mode==="count" ? "Tap a shining star!" : S.mode==="color" ? "Look for a "+cn(S.want)+" star. This one!" : "Try the "+g.userData.num+".";
    U.toast(m); U.say(m); },
  solve:function(S){ var g = FL.goodStar(S); if(g) FL.hit(S, "star", g); return !!g; },
  tick:function(S, dt){
    var L = S.L, p = L.g.position, dx = S.to.x - p.x, dz = S.to.z - p.z;
    p.lerp(S.to, 1 - Math.exp(-dt*3.2));
    turnTo(L.g, Math.hypot(dx, dz) > .35 ? Math.atan2(dx, dz) : 0, dt*(Math.hypot(dx, dz) > .35 ? 6 : 1.5));
  }
};

/* ======================= 2. Rainbow Bridge Builder ======================= */
var BX = 3.6;
function archY(x){ if(Math.abs(x) > BX) return 0; var t = (x + BX)/(2*BX); return .16 + Math.sin(Math.PI*t)*1.4; }
function archSlope(x){ var t = (x + BX)/(2*BX); return Math.cos(Math.PI*t)*Math.PI*1.4/(2*BX); }
function plankGeo(){ return U.cg("plank", function(){ var w = .84, h = 1.86, r = .16, s = new T.Shape(); s.moveTo(-w/2 + r, -h/2); s.lineTo(w/2 - r, -h/2); s.quadraticCurveTo(w/2, -h/2, w/2, -h/2 + r); s.lineTo(w/2, h/2 - r); s.quadraticCurveTo(w/2, h/2, w/2 - r, h/2); s.lineTo(-w/2 + r, h/2); s.quadraticCurveTo(-w/2, h/2, -w/2, h/2 - r); s.lineTo(-w/2, -h/2 + r); s.quadraticCurveTo(-w/2, -h/2, -w/2 + r, -h/2);
  var g = new T.ExtrudeGeometry(s, {depth:.14, bevelEnabled:true, bevelThickness:.05, bevelSize:.05, bevelSegments:3, curveSegments:6}); g.rotateX(-Math.PI/2); g.translate(0, -.07, 0); return g; }); }
var SHAPES = ["heart", "star", "diamond", "circle"];
function flatShape(p, kind, col){
  var m;
  if(kind==="heart") m = U.heart3(p, col, .5);
  else if(kind==="star") m = U.star3(p, col, .62);
  else if(kind==="diamond"){ var geo = U.cg("diamondF", function(){ var s = new T.Shape(); s.moveTo(0, .42); s.lineTo(.3, 0); s.lineTo(0, -.42); s.lineTo(-.3, 0); s.closePath(); var g = U.extrude(s, .1, .04); g.translate(0, 0, -.05); return g; }); m = mesh(p, geo, gloss(col, {cc:1, r:.2, e:col, ei:.2})); }
  else { m = mesh(p, cyl(.3, .3, .12, 28), gloss(col, {cc:1, r:.2, e:col, ei:.2})); m.rotation.x = Math.PI/2; }
  m.rotation.x = kind==="circle" ? 0 : -Math.PI/2; m.position.y = .13;
  return m;
}
function plank(p, it){
  var g = grp(p), col = it.s ? 0xFFF0F7 : PAL[it.c];
  mesh(g, plankGeo(), gloss(col, {cc:.9, r:.28, e:col, ei:.06}));
  if(it.s) flatShape(g, it.s, PAL.purple);
  return g;
}
function itKey(it){ return it.s || it.c; }
function itName(it){ return it.s || cn(it.c); }
function bPattern(A, r){
  var cols = shuffle(COLS), unit, n = A===0 ? 6 : 8, shape = false, gaps;
  if(A===0){ unit = [0, 1]; gaps = [[5], [3], [4], [2]][Math.min(r, 3)]; }
  else if(A===1){ unit = [[0, 1], [0, 1, 2], [0, 0, 1], [0, 1, 1], [0, 1, 2]][Math.min(r, 4)]; gaps = [ri(unit.length, n-1)]; }
  else { var U2s = [[[0, 1, 2], 0], [[0, 0, 1, 1], 0], [[0, 1], 1], [[0, 1, 1, 2], 0], [[0, 1, 2], 1]][Math.min(r, 4)]; unit = U2s[0]; shape = !!U2s[1];
    var g1 = ri(3, n-1), g2 = g1; var tries = 0; while(g2===g1 && tries++<20) g2 = ri(3, n-1); gaps = [g1, g2].sort(); if(g1===g2) gaps = [g1]; }
  var sh = shuffle(SHAPES), items = [];
  for(var i=0;i<n;i++){ var u = unit[i%unit.length]; items.push(shape ? {s:sh[u]} : {c:cols[u]}); }
  var used = [], opts = [];
  items.forEach(function(it){ if(used.indexOf(itKey(it))<0){ used.push(itKey(it)); opts.push(it); } });
  var k = [2, 3, 4][A]; var pool = shape ? sh.map(function(s){ return {s:s}; }) : cols.map(function(c){ return {c:c}; });
  pool.forEach(function(it){ if(opts.length < k && used.indexOf(itKey(it))<0){ used.push(itKey(it)); opts.push(it); } });
  var need = gaps.map(function(i){ return itKey(items[i]); });
  /* keep every needed choice, drop extras down to k */
  var keepOpts = opts.filter(function(o){ return need.indexOf(itKey(o))>=0; }); opts.forEach(function(o){ if(keepOpts.length < k && keepOpts.indexOf(o)<0) keepOpts.push(o); });
  return {items:items, gaps:gaps, opts:shuffle(keepOpts), shape:shape};
}
function bSayPattern(S){
  var first = S.pat.gaps[0], words = [];
  for(var i=Math.max(0, first - 5);i<first;i++) words.push(itName(S.pat.items[i]));
  return words.join(", ");
}
var BRd = U.games["u-bridge"] = {
  theme:{sky:[0x6EC3FF, 0xBDE6FF, 0xFFE3F2], castle:[9, -17, 1], rainbow:[-3, -17, 9], keep:function(x){ return Math.abs(x) > 3.6; }},
  frame:{wide:{pos:[0, 5.6, 14.5], look:[0, 1.15, .6], fov:41, w:6.7}, port:{pos:[0, 10, 25.5], look:[0, 1.3, .6], fov:50, w:6.3}},
  goal:function(A){ return [4, 5, 5][A]; },
  done:"You built the rainbow bridges!",
  setup:function(S){
    var water = mesh(S.scene, new T.PlaneGeometry(5.6, 46), gloss(0x55C6EF, {r:.1, cc:1, e:0x2E9FD6, ei:.2}), 0, .03, -13); water.rotation.x = -Math.PI/2;
    var rt = U.canvasTex(256, 256, function(x){ x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 5; x.lineCap = "round"; for(var i=0;i<16;i++){ var X = Math.random()*230, Y = Math.random()*250; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 13, Y - 8, X + 26, Y); x.stroke(); } });
    rt.wrapS = rt.wrapT = T.RepeatWrapping; rt.repeat.set(1.5, 14); S.rip = rt;
    var rip = mesh(S.scene, new T.PlaneGeometry(5.6, 46), new T.MeshBasicMaterial({map:rt, transparent:true, opacity:.75, depthWrite:false}), 0, .05, -13); rip.rotation.x = -Math.PI/2;
    for(var z=-16; z<8; z+=.5){ [-1, 1].forEach(function(d){ mesh(S.scene, sph(1), std(pick([0xEDE4FF, 0xFFFFFF, 0xF8D9EC, 0xD7F0FF]), {r:.7}), d*(2.85 + rnd(-.1, .15)), .05, z + rnd(-.15, .15), rnd(.18, .3), rnd(.1, .16), rnd(.18, .3)); }); }
    /* lily pads with flowers on the water */
    [[-1.2, -4], [1.3, -7], [-.8, 4.6], [1.5, 3.2]].forEach(function(l){ var pd = mesh(S.scene, cyl(.55, .55, .05, 24), std(0x6CD07E, {r:.6}), l[0], .07, l[1]); U.flower(S.scene, l[0] + .15, l[1], pick([0xFF7EB9, 0xFFFFFF, 0xFFD84A]), .8).position.y = .02; });
    /* the bridge frame: posts + handrails on both sides */
    var postM = gloss(0xFFFFFF, {cc:.8, r:.3}), ballM = gloss(0xFFC93C, {cc:1, r:.2, m:.3}), railM = gloss(0xFF9CCB, {cc:1, r:.25});
    [-1.02, 1.02].forEach(function(z){
      var pts = [];
      for(var i=0;i<=8;i++){ var x = -BX + i*(2*BX/8), y = archY(x); mesh(S.scene, cyl(.06, .07, .78, 10), postM, x, y + .39, z); mesh(S.scene, sph(i===0 || i===8 ? .16 : .1), ballM, x, y + .82, z); }
      for(var j=0;j<=40;j++){ var xx = -BX + j*(2*BX/40); pts.push(V3(xx, archY(xx) + .72, z)); }
      mesh(S.scene, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 80, .065, 8), railM);
    });
    S.bridge = grp(S.scene); S.planks = []; S.choices = []; S.ghosts = [];
    var L = S.L = U.addLuna({size:.62}); L.g.position.set(-5.5, 0, .5); L.g.rotation.y = .9;
    var F = S.F = U.addLuna({size:.5}); U.setMane(F, "blue"); U.setTail(F, "blue"); U.setBlanket(F, "mint"); F.g.position.set(5.6, 0, .45); F.g.rotation.y = -.9;
  },
  round:function(S){
    S.busy = true; var A = S.A, r = S.round, first = !S.pat;
    /* take away the old bridge */
    S.planks.forEach(function(g, i){ setTimeout(function(){ U.popOut(g, .25); }, i*40); });
    S.choices.forEach(function(g){ U.unhit(g); U.unspin(g); U.popOut(g); });
    S.ghosts.forEach(function(g){ U.popOut(g); });
    S.planks = []; S.choices = []; S.ghosts = [];
    if(!first){ var L = S.L; U.burst(L.g.position.clone().add(V3(0, 1.4, 0)), U.RAINBOW, 30); U.tw(.25, function(k){ L.g.scale.setScalar(Math.max(.01, L.size*(1-k))); }).then(function(){ L.g.position.set(-5.5, 0, .5); L.g.rotation.y = .9; U.tw(.35, function(k){ L.g.scale.setScalar(Math.max(.01, L.size*U.back(k))); }); }); }
    var pat = S.pat = bPattern(A, r), n = pat.items.length;
    later(S, first ? 250 : 600, function(){
      pat.items.forEach(function(it, i){
        var x = -BX + i*(2*BX/(n-1)), y = archY(x), rz = Math.atan(archSlope(x));
        if(pat.gaps.indexOf(i)>=0){ var gh = grp(S.bridge, x, y, 0); gh.rotation.z = rz; var gm = mesh(gh, plankGeo(), new T.MeshBasicMaterial({color:0xFFFFFF, transparent:true, opacity:.35, depthWrite:false})); gh.userData.gm = gm; gh.userData.i = i; U.glow(gh, 0xFFF4B0, 1.8, .55).position.y = .2; S.ghosts.push(gh); U.popIn(gh, .4); return; }
        var g = plank(S.bridge, it); g.position.set(x, y + 6, 0); g.rotation.z = rz; S.planks.push(g);
        setTimeout(function(){ if(!U.live(S)) return; U.tw(.45, function(k){ g.position.y = y + 6*(1 - U.ease(k)); }).then(function(){ SFX.pop(); }); }, i*70);
      });
      var k = pat.opts.length, gap = S.port ? 1.85 : 2.2, cz = S.port ? 5.2 : 4.4;
      pat.opts.forEach(function(it, i){
        var g = grp(S.scene, (i - (k-1)/2)*gap, 1.05, cz); U.bob(g, 1.05);
        U.cloud(g, 0, -.5, 0, .34);
        var pk = plank(g, it); pk.rotation.x = .62; pk.scale.setScalar(.95);
        U.glow(g, it.s ? 0xFFFFFF : PAL[it.c], 1.9, .4);
        U.pad(g, .9); g.userData.it = it; U.popIn(g, .45); S.choices.push(g); U.hit(g, "plank");
      });
      later(S, 700, function(){
        S.busy = false;
        var two = pat.gaps.length > 1, end = pat.gaps[0]===n-1;
        var q = two ? "Fill the 2 gaps in the bridge!" : end ? "Which plank comes next?" : "Which plank fills the gap?";
        U.task(q, "Look: "+bSayPattern(S)+"…", pat.shape ? "This bridge has a shape pattern." : "Say the colours out loud. Hear the pattern?");
        U.say((A<2 ? bSayPattern(S)+". " : "")+q);
      });
    });
  },
  hit:function(S, act, g){
    if(act!=="plank") return;
    var key = itKey(g.userData.it), gi = -1;
    for(var i=0;i<S.ghosts.length;i++){ var gh = S.ghosts[i]; if(!gh.userData.filled && itKey(S.pat.items[gh.userData.i])===key){ gi = i; break; } }
    if(gi<0){ U.wiggle(g); U.miss(S, "Not that one. Say the pattern: "+bSayPattern(S)+"…"); return; }
    var gh2 = S.ghosts[gi]; gh2.userData.filled = true; S.choices.forEach(function(c){ U.pulse(c, false); });
    var np = plank(S.bridge, g.userData.it); np.position.copy(g.position); np.rotation.x = .62; S.planks.push(np);
    var to = gh2.position.clone(), rz = gh2.rotation.z; SFX.whoosh();
    U.tw(.6, function(k){ np.rotation.x = .62*(1-k); np.rotation.z = rz*k; });
    U.flyTo(np, to, .6, 1.6).then(function(){
      if(!U.live(S)) return;
      U.popOut(gh2, .2); U.burst(to.clone().add(V3(0, .3, 0)), [g.userData.it.s ? 0xFFFFFF : PAL[g.userData.it.c], 0xFFF1A8], 26); SFX.chime(4);
      if(S.ghosts.every(function(x){ return x.userData.filled; })) BRd.cross(S);
      else { U.toast("Yes! One more gap."); U.say("Yes! Now the other gap."); }
    });
  },
  cross:function(S){
    S.busy = true; U.say("The bridge is ready! Go, Luna!"); U.toast("The bridge is ready!");
    S.planks.slice().sort(function(a, b){ return a.position.x - b.position.x; }).forEach(function(p, i){ setTimeout(function(){ if(!U.live(S)) return; U.burst(p.position.clone().add(V3(0, .3, 0)), U.RAINBOW, 10, {speed:1.6}); SFX.chime(i); }, i*90); });
    var L = S.L, x0 = L.g.position.x, x1 = 4.35;
    later(S, 600, function(){
      U.lunaFace(L, Math.PI/2, .3).then(function(){
        L.state = "walk";
        return U.tw(2.1, function(k){ var x = x0 + (x1 - x0)*k; L.g.position.x = x; L.g.position.y = archY(x) + (Math.abs(x) < BX ? .06 : 0); L.g.position.z = .5 - Math.sin(Math.PI*k)*.5; });
      }).then(function(){
        if(!U.live(S)) return; L.state = "idle";
        U.happy(L); U.happy(S.F); U.burst(V3(4.95, 2.1, .5), [0xFF7EB9, 0xFF5C8A, 0xFFFFFF], 26);
        U.lunaFace(L, .7, .4);
        U.say("Luna made it across!"); U.win(S, "Luna crossed the bridge!");
      });
    });
  },
  hint:function(S){
    var need = null; S.ghosts.some(function(gh){ if(!gh.userData.filled){ need = itKey(S.pat.items[gh.userData.i]); return true; } });
    S.choices.forEach(function(c){ U.pulse(c, itKey(c.userData.it)===need); });
    var m = "Look at the pattern: "+bSayPattern(S)+"…"; U.toast("This one fits!"); U.say(m);
  },
  solve:function(S){ var need = null; S.ghosts.some(function(gh){ if(!gh.userData.filled){ need = itKey(S.pat.items[gh.userData.i]); return true; } }); var c = S.choices.filter(function(c){ return itKey(c.userData.it)===need; })[0]; if(c) BRd.hit(S, "plank", c); return !!c; },
  tick:function(S, dt){ if(S.rip) S.rip.offset.y += dt*.09; S.ghosts.forEach(function(g){ if(g.userData.gm) g.userData.gm.material.opacity = .28 + Math.sin(S.time*5)*.12; }); }
};

/* ======================= 3. Sparkle Potion Lab ======================= */
var ING = [{k:"heart", c:"pink"}, {k:"star", c:"yellow"}, {k:"moon", c:"purple"}, {k:"drop", c:"blue"}, {k:"leaf", c:"green"}, {k:"gem", c:"orange"}];
function ingName(i){ return cn(ING[i].c)+" "+ING[i].k; }
function bottle(p, i){
  var g = grp(p), col = PAL[ING[i].c];
  var pts = [[0, 0], [.34, .03], [.47, .28], [.46, .56], [.26, .78], [.15, .86], [.15, 1.06]].map(function(a){ return new T.Vector2(a[0], a[1]); });
  mesh(g, U.cg("flask", function(){ return new T.LatheGeometry(pts, 32); }), new T.MeshPhysicalMaterial({color:0xFFFFFF, roughness:.05, clearcoat:1, transparent:true, opacity:.32, depthWrite:false}));
  mesh(g, sph(.4), gloss(col, {cc:1, r:.18, e:col, ei:.35}), 0, .33, 0, 1, .82, 1);
  mesh(g, cyl(.14, .12, .18, 14), std(0xC08A5A, {r:.85}), 0, 1.12, 0);
  var lb = new T.Sprite(new T.SpriteMaterial({map:U.symTex(ING[i].k, U.hexCss(col), "#FFFFFF"), transparent:true})); lb.scale.set(.5, .5, 1); lb.position.set(0, .36, .52); lb.renderOrder = 6; g.add(lb);
  return g;
}
function pBoard(S){
  var c = S.boardC, x = c.getContext("2d"), w = c.width, h = c.height, rec = S.recipe, A = S.A;
  x.clearRect(0, 0, w, h);
  x.fillStyle = "rgba(60,30,110,.25)"; rrect(x, 8, 16, w - 16, h - 20, 40); x.fill();
  x.fillStyle = "#FFF9EC"; rrect(x, 8, 8, w - 16, h - 22, 40); x.fill(); x.lineWidth = 10; x.strokeStyle = "#C9A6FF"; rrect(x, 14, 14, w - 28, h - 34, 34); x.stroke();
  x.fillStyle = "#7A4FD0"; x.font = "900 44px Grandstander, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("Recipe", w/2, 58);
  var n = rec.length, cw = Math.min(150, (w - 60)/n), x0 = w/2 - cw*(n-1)/2;
  rec.forEach(function(ii, k){
    var cx = x0 + k*cw, cy = 168, done = k < S.step, now = k===S.step;
    if(now){ x.fillStyle = "rgba(255,200,58,.45)"; x.beginPath(); x.arc(cx, cy, cw*.46, 0, Math.PI*2); x.fill(); }
    if(A<2){ x.fillStyle = "#fff"; x.beginPath(); x.arc(cx, cy, cw*.38, 0, Math.PI*2); x.fill(); U.sym(x, ING[ii].k, cx, cy + 4, cw*.27, U.hexCss(PAL[ING[ii].c])); }
    else { x.fillStyle = "#3B2C7A"; x.font = "900 "+Math.round(cw*.26)+"px Grandstander, sans-serif"; x.fillText(ING[ii].k, cx, cy); }
    x.fillStyle = "#7A6AA8"; x.font = "800 26px Lexend, sans-serif"; x.fillText(String(k+1), cx, 248);
    if(done){ x.strokeStyle = "#3FAE4C"; x.lineWidth = 12; x.lineCap = "round"; x.beginPath(); x.moveTo(cx - 24, cy + 2); x.lineTo(cx - 6, cy + 20); x.lineTo(cx + 28, cy - 22); x.stroke(); }
  });
  S.boardT.needsUpdate = true;
}
function rrect(x, X, Y, w, h, r){ x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
var POTIONS = ["Rainbow Potion", "Bubble Potion", "Flower Potion", "Star Potion", "Sparkle Potion"];
var PO = U.games["u-potion"] = {
  theme:{sky:[0xA98BFF, 0xD9C6FF, 0xFFD9EC], ground:0xC9B5F5, ground2:0xB8A2EE, hills:[0xD9C9FF, 0xF9C9E3, 0xC9B5F5], castle:[0, -18, 1.2], rainbow:false},
  frame:{wide:{pos:[0, 5.6, 13.5], look:[0, 2.1, 0], fov:42, w:5.3}, port:{pos:[0, 8, 19], look:[0, 2.7, .5], fov:54, w:3.9}},
  goal:function(A){ return [4, 5, 5][A]; },
  done:"You mixed every magic potion!",
  setup:function(S){
    var pot = S.pot = grp(S.scene, 0, 0, -.4);
    var prof = [[0, .2], [.6, .16], [1.08, .48], [1.28, .98], [1.22, 1.45], [1.08, 1.68], [1.16, 1.78]].map(function(a){ return new T.Vector2(a[0], a[1]); });
    mesh(pot, new T.LatheGeometry(prof, 40), gloss(0x5B3FA0, {cc:1, r:.3}));
    var rim = mesh(pot, new T.TorusGeometry(1.13, .1, 12, 48), gloss(0xFFC93C, {cc:1, r:.2, m:.35}), 0, 1.78, 0); rim.rotation.x = Math.PI/2;
    [0, 2.1, 4.2].forEach(function(a){ mesh(pot, sph(.18), gloss(0xFFC93C, {cc:1, m:.3}), Math.cos(a)*.75, .12, Math.sin(a)*.75); });
    S.liqC = new T.Color(0x9EE6FF);
    S.liq = mesh(pot, new T.CircleGeometry(1.07, 40), std(0x9EE6FF, {r:.15, e:0x9EE6FF, ei:.45}), 0, 1.66, 0); S.liq.rotation.x = -Math.PI/2;
    S.liqGlow = U.glow(pot, 0x9EE6FF, 4.2, .45); S.liqGlow.position.y = 2.1;
    S.bub = []; for(var i=0;i<9;i++){ var b = mesh(pot, sph(.1), gloss(0xD8F6FF, {cc:1, r:.1, e:0xFFFFFF, ei:.2}), Math.cos(i*2.4)*rnd(.2, .75), 1.7, Math.sin(i*2.4)*rnd(.2, .7)); b.userData.ph = Math.random(); b.userData.r = rnd(.6, 1.4); S.bub.push(b); }
    S.fire = []; for(var f=0;f<5;f++){ var fl = mesh(pot, new T.ConeGeometry(.22, .6, 12), std(f%2 ? 0xFF9CCB : 0xFFB347, {e:f%2 ? 0xFF7EB9 : 0xFFA552, ei:.9}), (f-2)*.32, .12, .35 - Math.abs(f-2)*.1); S.fire.push(fl); }
    /* recipe board on a stand behind the pot */
    var c = S.boardC = document.createElement("canvas"); c.width = 720; c.height = 300; S.boardT = new T.CanvasTexture(c); S.boardT.encoding = T.sRGBEncoding; S.boardT.anisotropy = 4;
    var bw = S.port ? 3.6 : 4.4;
    var board = S.board = mesh(S.scene, new T.PlaneGeometry(bw, bw*300/720), new T.MeshBasicMaterial({map:S.boardT, transparent:true}), S.port ? 0 : 2.9, S.port ? 4.1 : 4.5, -2.3);
    if(!S.port){ mesh(S.scene, cyl(.07, .09, 3.4, 10), std(0xC08A5A), 2.9 - bw/2 + .35, 1.7, -2.35); mesh(S.scene, cyl(.07, .09, 3.4, 10), std(0xC08A5A), 2.9 + bw/2 - .35, 1.7, -2.35); }
    var L = S.L = U.addLuna({size:S.port ? .62 : .78}); L.g.position.set(S.port ? -2.3 : -3.2, 0, S.port ? -2 : -.7); L.g.rotation.y = .75;
    S.stands = []; S.bottles = []; S.fx2 = [];
  },
  round:function(S){
    S.busy = true; var A = S.A, r = S.round, nb = [3, 4, 6][A];
    S.fx2.forEach(function(o){ U.popOut(o); }); S.fx2 = [];
    if(!S.bottles.length){
      var ids = shuffle([0, 1, 2, 3, 4, 5]).slice(0, nb).sort();
      ids.forEach(function(id, i){
        var x, z;
        if(S.port && nb > 4){ x = (i%3 - 1)*1.55; z = i<3 ? 2.0 : 3.25; } else { var gp = S.port ? 1.3 : 1.6; x = (i - (nb-1)/2)*gp; z = 3.2; }
        var st = grp(S.scene, x, 0, z); mesh(st, cyl(.5, .58, .42, 28), gloss(0xFFD3EA, {cc:.6}), 0, .21, 0); var tr = mesh(st, new T.TorusGeometry(.5, .05, 8, 32), gloss(0xFFC93C, {cc:1, m:.3}), 0, .42, 0); tr.rotation.x = Math.PI/2;
        var b = bottle(S.scene, id); b.position.set(x, .44, z); b.userData.id = id; b.userData.home = b.position.clone(); U.pad(b, .62, .55, 1.3); U.hit(b, "bottle"); S.bottles.push(b); U.popIn(b, .4 + i*.06);
      });
    }
    var have = S.bottles.map(function(b){ return b.userData.id; });
    var len = A===0 ? [1, 1, 2, 2][Math.min(r, 3)] : A===1 ? [2, 3, 3, 3, 4][Math.min(r, 4)] : [3, 3, 4, 4, 5][Math.min(r, 4)];
    var rec = [];
    for(var i=0;i<len;i++){ var c, t = 0; do{ c = pick(have); t++; } while(t < 20 && ((A<2 && rec.indexOf(c)>=0) || (A===2 && rec.length && rec[rec.length-1]===c && Math.random() < .6))); rec.push(c); }
    S.recipe = rec; S.step = 0; S.liqC.setHex(0x9EE6FF); PO.paint(S); pBoard(S);
    later(S, 500, function(){ S.busy = false; PO.say(S, true); });
  },
  say:function(S, first){
    var A = S.A, rec = S.recipe;
    if(A===2){ U.task("Read the recipe and mix the potion!", "Recipe: "+rec.map(function(i){ return ING[i].k; }).join(", ")+" · Step "+(S.step+1)+" of "+rec.length, "Read each word on the recipe board."); if(first) U.say("Read the recipe and mix the potion!"); return; }
    var next = ingName(rec[S.step]), all = rec.map(ingName).join(", then ");
    U.task((S.step===0 ? "Add the " : "Now add the ")+next+"!", rec.length > 1 ? "Recipe: "+all+"." : "Tap the bottle with the "+next+".", "Follow the recipe in order, one step at a time.");
    U.say(first && rec.length > 1 ? "Let's make a potion! "+all+". First, the "+next+"." : (S.step===0 ? "Add the " : "Now the ")+next+"!");
  },
  paint:function(S){ S.liq.material.color.copy(S.liqC); S.liq.material.emissive.copy(S.liqC); S.liqGlow.material.color.copy(S.liqC); S.bub.forEach(function(b){ b.material.color.copy(S.liqC).lerp(new T.Color(0xFFFFFF), .55); }); },
  hit:function(S, act, b){
    if(act!=="bottle") return;
    var id = b.userData.id, want = S.recipe[S.step];
    if(id!==want){ U.wiggle(b); U.miss(S, S.A===2 ? "Not that one. Read step "+(S.step+1)+" again." : "That's the "+ingName(id)+". We need the "+ingName(want)+"."); return; }
    S.busy = true; S.bottles.forEach(function(x){ U.pulse(x, false); });
    var home = b.userData.home, col = new T.Color(PAL[ING[id].c]);
    U.flyTo(b, V3(.35, 3.1, -.2), .55, .8).then(function(){
      return U.tw(.3, function(k){ b.rotation.z = 2.1*k; });
    }).then(function(){
      if(!U.live(S)) return;
      SFX.splash(); U.burst(V3(-.2, 2.6, -.3), [PAL[ING[id].c], 0xFFFFFF], 20, {speed:1, up:.2, g:7, life:.7});
      var from = S.liqC.clone(), to = from.clone().lerp(col, .62);
      U.tw(.5, function(k){ S.liqC.copy(from).lerp(to, k); PO.paint(S); });
      S.L.glow = 1.2; U.nod(S.L);
      return U.tw(.3, function(k){ b.rotation.z = 2.1*(1-k); });
    }).then(function(){
      if(!U.live(S)) return;
      return U.flyTo(b, home, .5, .8);
    }).then(function(){
      if(!U.live(S)) return;
      S.step++; pBoard(S); S.miss = 0;
      if(S.step >= S.recipe.length) PO.brew(S);
      else { S.busy = false; SFX.chime(S.step); PO.say(S); }
    });
  },
  brew:function(S){
    var kind = S.round % POTIONS.length, name = POTIONS[kind], c = S.liqC.getHex(), P0 = V3(0, 2.2, -.4);
    SFX.party(); U.burst(P0, [c, 0xFFFFFF, 0xFFF1A8], 50, {speed:4, up:3});
    var flash = S.liqC.clone(); U.tw(.6, function(k){ S.liqC.copy(new T.Color(0xFFFFFF)).lerp(flash, k); PO.paint(S); });
    if(kind===0){ var rb = U.rainbow(S.scene, 0, 1.8, -.4, 2.1); rb.scale.setScalar(.01); U.tw(.7, function(k){ rb.scale.setScalar(Math.max(.01, U.back(k))); }); S.fx2.push(rb); }
    else if(kind===1){ for(var i=0;i<12;i++){ var bb = mesh(S.scene, sph(rnd(.2, .42)), new T.MeshPhysicalMaterial({color:c, roughness:.05, clearcoat:1, transparent:true, opacity:.45, depthWrite:false}), rnd(-.6, .6), 2, -.4 + rnd(-.4, .4)); bb.userData.v = V3(rnd(-1.6, 1.6), rnd(1.2, 2.4), rnd(-.6, .9)); S.fx2.push(bb); } }
    else if(kind===2){ for(var f=0;f<8;f++){ var a = f/8*Math.PI*2, fl = U.flower(S.scene, Math.cos(a)*2, Math.sin(a)*1.5 - .4, U.RAINBOW[f%6], 1.4); U.popIn(fl, .5, 1.4); } }
    else if(kind===3){ for(var s=0;s<7;s++){ var sg = grp(S.scene, 0, 2, -.4); U.star3(sg, U.RAINBOW[s%6], .5); sg.userData.v = V3(rnd(-3, 3), rnd(4, 6), rnd(-2, 1)); S.fx2.push(sg); } }
    else { U.burst(S.L.g.position.clone().add(V3(0, 1.6, 0)), U.RAINBOW, 60, {speed:3}); var mc = pick(["pink", "blue", "purple", "mint", "gold", "orange"]); U.setMane(S.L, mc); U.setTail(S.L, mc); }
    U.happy(S.L);
    later(S, 700, function(){ var m = "You made a "+name+"!"; U.say(m); U.win(S, m); });
  },
  hint:function(S){ var want = S.recipe[S.step]; S.bottles.forEach(function(b){ U.pulse(b, b.userData.id===want); }); var m = "It's the "+ingName(want)+"."; U.toast(m); U.say(m); },
  solve:function(S){ var want = S.recipe[S.step], b = S.bottles.filter(function(x){ return x.userData.id===want; })[0]; if(b) PO.hit(S, "bottle", b); return !!b; },
  tick:function(S, dt){
    var t = S.time;
    S.bub.forEach(function(b){ var k = (t*.55*b.userData.r + b.userData.ph) % 1; b.position.y = 1.62 + k*.55; b.scale.setScalar(.6 + Math.sin(k*Math.PI)*.9); });
    S.fire.forEach(function(f, i){ f.scale.y = .8 + Math.sin(t*12 + i*1.7)*.25; });
    S.fx2.forEach(function(o){ if(o.userData.v){ o.position.addScaledVector(o.userData.v, dt); o.userData.v.y -= dt*(o.children.length ? 2.5 : .2); if(o.children.length) o.rotation.y += dt*4; } });
  }
};
})();
