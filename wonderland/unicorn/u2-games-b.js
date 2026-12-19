/* v211 Unicorn Dreamland games, part 2: Unicorn Style Studio (following directions + free design),
   Luna's Care Cottage (needs and feelings), Crystal Treasure Trail (number order, skip counting)
   and Dream Castle Designer (building, shapes, position words). Needs u2-core.js. */
(function(){
'use strict';
var U = window.U2, T = window.THREE; if(!U || !T) return;
var mesh = U.mesh, grp = U.grp, sph = U.sph, cyl = U.cyl, std = U.std, gloss = U.gloss, label = U.label;
var rnd = U.rnd, ri = U.ri, pick = U.pick, shuffle = U.shuffle, PAL = U.PAL, SFX = U.sfx;
function V3(x, y, z){ return new T.Vector3(x || 0, y || 0, z || 0); }
function cn(c){ return c==="mint" ? "green" : (U.CNAME[c] || c); }
function later(S, ms, fn){ setTimeout(function(){ if(U.live(S)) fn(); }, ms); }
function aOr(w){ return /^[aeiou]/.test(w) ? "an "+w : "a "+w; }
function $(id){ return document.getElementById(id); }

/* ======================= 4. Unicorn Style Studio ======================= */
var PARTS = ["mane", "tail", "wings", "horn", "blanket", "crown"];
var PNAME = {mane:"Mane", tail:"Tail", wings:"Wings", horn:"Horn", blanket:"Blanket", crown:"Crown"};
var SWS = {
  mane:["rainbow", "pink", "purple", "blue", "green", "yellow", "orange", "white"],
  tail:["rainbow", "pink", "purple", "blue", "green", "yellow", "orange", "white"],
  wings:["pastel", "rainbow", "pink", "purple", "blue", "green", "yellow", "white"],
  horn:["gold", "silver", "pink", "purple", "blue", "green"],
  blanket:["none", "pink", "purple", "blue", "green", "yellow", "orange", "rose"],
  crown:["none", "gold", "silver", "pink", "purple", "blue"]
};
var SETTER = {mane:"setMane", tail:"setTail", wings:"setWings", horn:"setHorn", blanket:"setBlanket", crown:"setCrown"};
function swCss(c){
  if(c==="rainbow") return "linear-gradient(135deg,#FF7EB9,#FFA552,#FFD84A,#67D67A,#5FB8FF,#A77BFF)";
  if(c==="pastel") return "linear-gradient(135deg,#FFC2E0,#F3C6FF,#C4E4FF,#BDF0E4)";
  if(c==="gold") return "radial-gradient(circle at 35% 30%,#FFF1A8,#FFC93C 55%,#D9A21A)";
  if(c==="silver") return "radial-gradient(circle at 35% 30%,#FFFFFF,#D9E2F0 55%,#A9B6CC)";
  return U.hexCss(PAL[c] || 0xFFFFFF);
}
function curC(L, part){ var v = L[part+"C"]; return v==null ? "none" : v; }
function reqPhrase(r){
  var c = cn(r.c);
  if(r.part==="wings") return c+" wings";
  return aOr(c)+" "+r.part;
}
var ST = U.games["u-style"] = {
  theme:{sky:[0xFFB3DA, 0xE3C9FF, 0xFFE3F2], ground:0xF7C6E4, ground2:0xF1B4DA, hills:[0xF9C9E3, 0xE0CCFF, 0xFFD9EC], castle:[0, -20, 1.3], rainbow:[0, -18, 10], lolly:false},
  frame:{wide:{pos:[0, 3.4, 13], look:[0, 1.75, 0], fov:40, w:4.6}, port:{pos:[0, 4.6, 16.5], look:[0, 1.75, 0], fov:52, w:3.6}},
  goal:function(A){ return [4, 5, 5][A]; },
  done:"Luna loves her new look!",
  setup:function(S){
    /* stage: two-tier pedestal, bulb arch, curtains, spotlight pools */
    var ped = grp(S.scene, 0, 0, 0);
    mesh(ped, cyl(2.25, 2.4, .3, 48), gloss(0xFFFFFF, {cc:.8, r:.3}), 0, .15, 0);
    mesh(ped, cyl(1.85, 1.95, .28, 48), gloss(0xFFB3DA, {cc:1, r:.25}), 0, .44, 0);
    var tr = mesh(ped, new T.TorusGeometry(1.88, .06, 10, 64), gloss(0xFFC93C, {cc:1, m:.35, r:.2}), 0, .58, 0); tr.rotation.x = Math.PI/2;
    var tr2 = mesh(ped, new T.TorusGeometry(2.3, .06, 10, 64), gloss(0xFFC93C, {cc:1, m:.35, r:.2}), 0, .3, 0); tr2.rotation.x = Math.PI/2;
    var arch = grp(S.scene, 0, 0, -3.2);
    mesh(arch, new T.TorusGeometry(4.3, .2, 12, 64, Math.PI), gloss(0xFFFFFF, {cc:.8}), 0, 1.3, 0);
    [-4.3, 4.3].forEach(function(x){ mesh(arch, cyl(.2, .24, 1.3, 16), gloss(0xFFFFFF, {cc:.8}), x, .65, 0); });
    S.bulbs = [];
    for(var i=0;i<=16;i++){ var a = i/16*Math.PI, b = mesh(arch, sph(.13), std(0xFFF3B0, {e:0xFFE07A, ei:1}), Math.cos(a)*4.3, 1.3 + Math.sin(a)*4.3, .2); S.bulbs.push(b); U.glow(arch, 0xFFE9A0, .9, .5).position.copy(b.position); }
    [-1, 1].forEach(function(d){ var cu = grp(S.scene, d*6.2, 0, -2.6); for(var k=0;k<6;k++) mesh(cu, cyl(.3, .36, 7.5, 14), gloss(0xFF8FC4, {cc:.4, r:.5}), d*k*.42 - d*1, 3.75, k*.12); var tb = mesh(cu, new T.TorusGeometry(.75, .09, 8, 24), gloss(0xFFC93C, {cc:1, m:.3}), -d*.9, 2.6, .35); tb.rotation.x = Math.PI/2; tb.scale.set(1.2, 1, 1); });
    [[-2.6, 1.8], [2.6, 1.8], [0, -1.6]].forEach(function(p){ var gl = mesh(S.scene, new T.CircleGeometry(1.2, 32), new T.MeshBasicMaterial({color:0xFFFFFF, transparent:true, opacity:.35, depthWrite:false}), p[0], .03, p[1]); gl.rotation.x = -Math.PI/2; });
    var L = S.L = U.addLuna({size:S.port ? .82 : 1}); L.g.position.set(0, .58, 0); L.base = .45; L.shadow.position.y = .6;
    U.hit(L.g, "luna"); U.pad(L.g, 1.6, 2, 1.2);
    S.tab = "mane"; S.spinT = 0;
  },
  orders:function(S){
    var A = S.A, n = [1, 2, 3][A], parts = A===0 ? ["mane", "tail", "blanket", "crown", "wings"] : PARTS.slice(), out = [];
    parts = shuffle(parts);
    for(var i=0;i<parts.length && out.length<n;i++){
      var part = parts[i], opts = SWS[part].filter(function(c){ return c!=="none" && c!=="pastel" && (A>0 || c!=="rainbow") && c!==curC(S.L, part); });
      if(A===0) opts = opts.filter(function(c){ return ["pink", "purple", "blue", "green", "yellow", "orange", "gold"].indexOf(c)>=0; });
      if(opts.length) out.push({part:part, c:pick(opts)});
    }
    return out;
  },
  round:function(S){
    S.busy = false; var last = S.points >= S.goal - 1;
    if(last){ S.req = null; S.free = true; ST.ui(S); U.ask("Now make Luna your way!", "Pick any colours you like. Tap Show time when she is ready.", "Every choice is yours. Be creative!"); return; }
    S.req = ST.orders(S); S.free = false;
    if(S.A===0) S.tab = S.req[0].part;
    ST.ui(S);
    var txt = "Luna wants "+S.req.map(reqPhrase).join(" and ")+"!";
    U.ask(txt, S.A===0 ? "Tap the colour on the "+S.req[0].part+" buttons." : "Tap a part, then tap a colour.", "Listen to what Luna wants, then style her.");
  },
  ui:function(S){
    var html = '<div class="u2-row">'+PARTS.map(function(p){ return '<button class="u2-tab'+(p===S.tab ? ' on' : '')+'" data-tab="'+p+'">'+PNAME[p]+'</button>'; }).join("")+'</div>';
    html += '<div class="u2-row">'+SWS[S.tab].map(function(c){ var on = curC(S.L, S.tab)===c; return '<button class="u2-sw'+(c==="none" ? ' none' : '')+(on ? ' on' : '')+'" data-sw="'+c+'" aria-label="'+(c==="none" ? "none" : cn(c))+'" style="background:'+(c==="none" ? '' : swCss(c))+'">'+(c==="none" ? '✕' : '')+'</button>'; }).join("")+'</div>';
    if(S.free) html += '<div class="u2-row"><button class="u2-big" data-show="1">Show time! ✨</button></div>';
    var c = U.controls(html);
    c.onclick = function(e){
      var b = e.target.closest("button"); if(!b || U.S()!==S || S.busy || S.over) return;
      if(b.dataset.tab){ S.tab = b.dataset.tab; SFX.pop(); ST.ui(S); return; }
      if(b.dataset.sw){ ST.apply(S, S.tab, b.dataset.sw); return; }
      if(b.dataset.show){ ST.show(S); }
    };
  },
  apply:function(S, part, c){
    var L = S.L; U[SETTER[part]](L, c==="none" ? null : c);
    var at = {mane:[.3, 3.4, .6], tail:[0, 2.1, -1.2], wings:[0, 2.6, 0], horn:[0, 4.2, 1.2], blanket:[0, 2.1, 0], crown:[0, 4, 1]}[part];
    var p = L.g.localToWorld(V3(at[0], at[1], at[2]));
    U.burst(p, c==="rainbow" || c==="pastel" || c==="none" ? U.RAINBOW : [PAL[c] || 0xFFFFFF, 0xFFFFFF], 22, {speed:2.2}); SFX.chime(PARTS.indexOf(part));
    L.hop = .45; ST.ui(S);
    if(S.free){ U.toast(pick(["So pretty!", "Beautiful!", "Love it!", "Sparkly!"])); return; }
    if(!S.req) return;
    var wrong = S.req.filter(function(r){ return r.part===part && r.c!==c; })[0];
    var all = S.req.every(function(r){ return curC(L, r.part)===r.c; });
    if(all){ var m = "Just like Luna wanted!"; U.say(m); S.req = null; ST.spin(S); later(S, 400, function(){ U.win(S, m); }); return; }
    if(wrong){ S.miss++; U.toast("Luna asked for "+reqPhrase(wrong)+"."); U.say("Luna asked for "+reqPhrase(wrong)+"."); if(S.miss>=2) ST.hint(S); }
    else { var left = S.req.filter(function(r){ return curC(L, r.part)!==r.c; }); if(S.req.some(function(r){ return r.part===part; }) && left.length){ U.toast("Yes! Now "+reqPhrase(left[0])+"."); U.say("Yes! Now "+reqPhrase(left[0])+"."); } }
  },
  spin:function(S){ var L = S.L, r0 = L.g.rotation.y; S.spinT = 1.2; U.tw(1.1, function(k){ L.g.rotation.y = r0 + U.ease(k)*Math.PI*2; }); for(var i=0;i<6;i++) U.burst(V3(rnd(-2.5, 2.5), rnd(2, 4.5), rnd(-1, 1.5)), [0xFFFFFF, 0xFFF1A8], 10, {speed:1.5, life:.8}); },
  show:function(S){
    S.busy = true; U.controls(""); var L = S.L, base = L.g.position.clone();
    U.ask("Show time!", "Luna walks the runway!", "Everyone loves Luna's style!");
    SFX.party(); U.confetti();
    var flashes = setInterval(function(){ if(!U.live(S)){ clearInterval(flashes); return; } var f = U.glow(S.scene, 0xFFFFFF, rnd(1.5, 2.6), .9); f.position.set(rnd(-6, 6), rnd(1, 4), rnd(-1, 3)); U.tw(.35, function(k){ f.material.opacity = .9*(1-k); }).then(function(){ S.scene.remove(f); }); SFX.pop(); }, 220);
    U.lunaFace(L, 0, .3).then(function(){ L.state = "walk"; return U.tw(1.1, function(k){ L.g.position.y = base.y*(1-k); L.g.position.z = base.z + k*2.6; }); })
      .then(function(){ L.state = "idle"; U.happy(L); return U.wait(.8); })
      .then(function(){ ST.spin(S); return U.wait(1.2); })
      .then(function(){ L.state = "walk"; return U.tw(1, function(k){ L.g.position.y = base.y*k; L.g.position.z = base.z + (1-k)*2.6; }); })
      .then(function(){ clearInterval(flashes); if(!U.live(S)) return; L.state = "idle"; U.say("What a star! Luna looks amazing!"); U.win(S, "Luna looks amazing!"); });
  },
  hint:function(S){
    if(!S.req){ var m0 = S.free ? "Pick any colours, then tap Show time!" : ""; if(m0){ U.toast(m0); U.say(m0); } return; }
    var r = S.req.filter(function(x){ return curC(S.L, x.part)!==x.c; })[0]; if(!r) return;
    S.tab = r.part; ST.ui(S);
    var sw = document.querySelector('.u2-sw[data-sw="'+r.c+'"]'); if(sw) sw.classList.add("glow");
    var m = "Tap "+PNAME[r.part]+", then "+cn(r.c)+"."; U.toast(m); U.say(m);
  },
  hit:function(S, act){ if(act==="luna"){ S.L.hop = .5; SFX.chime(ri(0, 5)); if(!S.spinT) ST.spin(S); } },
  solve:function(S){
    if(S.free){ ST.apply(S, "mane", pick(["pink", "blue", "purple"])); ST.show(S); return true; }
    var r = S.req && S.req.filter(function(x){ return curC(S.L, x.part)!==x.c; })[0]; if(!r) return false;
    S.tab = r.part; ST.apply(S, r.part, r.c); return true;
  },
  tick:function(S, dt){
    var L = S.L; if(S.spinT>0) S.spinT -= dt; else { S.spinT = 0; if(!S.busy) L.g.rotation.y = .55 + Math.sin(S.time*.45)*.5; }
    S.bulbs.forEach(function(b, i){ var on = (Math.floor(S.time*4) + i)%3; b.material.emissiveIntensity = on ? 1 : .3; });
  }
};

/* ======================= 5. Luna's Care Cottage ======================= */
function iconTex(kind){
  return U.canvasTex(256, 200, function(x){
    x.fillStyle = "rgba(60,30,110,.18)"; [[128, 92, 96], [60, 112, 46], [196, 112, 46]].forEach(function(c){ x.beginPath(); x.arc(c[0], c[1] + 6, c[2], 0, Math.PI*2); x.fill(); });
    x.fillStyle = "#FFFFFF"; [[128, 92, 96], [60, 112, 46], [196, 112, 46]].forEach(function(c){ x.beginPath(); x.arc(c[0], c[1], c[2], 0, Math.PI*2); x.fill(); });
    var cx = 128, cy = 96, r = 54;
    if(kind==="apple") U.sym(x, "apple", cx, cy, r, "#FF5C6E");
    else if(kind==="drop") U.sym(x, "drop", cx, cy, r, "#4FB3F5");
    else if(kind==="moon"){ U.sym(x, "moon", cx - 8, cy, r, "#FFC93C"); x.fillStyle = "#7A4FD0"; x.font = "900 40px Grandstander, sans-serif"; x.fillText("z", cx + 36, cy - 18); x.font = "900 28px Grandstander, sans-serif"; x.fillText("z", cx + 60, cy - 44); }
    else if(kind==="ball") U.sym(x, "ball", cx, cy, r, "#A77BFF");
    else if(kind==="heart") U.sym(x, "heart", cx, cy, r, "#FF5C8A");
    else if(kind==="brush"){ x.save(); x.translate(cx, cy); x.rotate(-.6); x.fillStyle = "#FF8FC4"; x.fillRect(-70, -12, 84, 24); x.fillStyle = "#B892FF"; x.fillRect(10, -30, 56, 60); x.fillStyle = "#FFFFFF"; for(var i=0;i<6;i++) x.fillRect(16 + i*8, 30, 4, 18); x.restore(); }
    else if(kind==="soap"){ [[cx - 26, cy + 10, 30, "#9FDBFF"], [cx + 22, cy - 6, 36, "#C9B5FF"], [cx + 2, cy + 30, 20, "#FFC2E0"]].forEach(function(b){ x.fillStyle = b[3]; x.beginPath(); x.arc(b[0], b[1], b[2], 0, Math.PI*2); x.fill(); x.fillStyle = "rgba(255,255,255,.8)"; x.beginPath(); x.arc(b[0] - b[2]*.35, b[1] - b[2]*.35, b[2]*.25, 0, Math.PI*2); x.fill(); }); }
    else if(kind==="bandage"){ x.save(); x.translate(cx, cy); x.rotate(-.5); x.fillStyle = "#F7C9A3"; x.beginPath(); x.ellipse(0, 0, 78, 26, 0, 0, Math.PI*2); x.fill(); x.fillStyle = "#FFB3C8"; x.fillRect(-22, -20, 44, 40); x.restore(); }
    else { x.fillStyle = "#7A4FD0"; x.font = "900 110px Grandstander, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("?", cx, cy + 6); }
  });
}
var NEEDS = [
  {id:"hungry", item:"apple", icon:"apple", say:"Luna is hungry!", clue:"Luna's tummy is rumbling.", done:"Yum! Luna loves apples."},
  {id:"thirsty", item:"water", icon:"drop", say:"Luna is thirsty!", clue:"Luna ran in the sun all day. Her mouth is dry.", done:"Ahh! Fresh cool water."},
  {id:"sleepy", item:"pillow", icon:"moon", say:"Luna is sleepy!", clue:"Luna keeps yawning. Her eyes feel heavy.", done:"Night night, Luna. Good morning!"},
  {id:"muddy", item:"soap", icon:"soap", say:"Luna is muddy!", clue:"Luna jumped in a big puddle. She has spots of mud.", done:"Squeaky clean!"},
  {id:"messy", item:"brush", icon:"brush", say:"Luna's mane is messy!", clue:"The wind blew Luna's mane all over the place.", done:"Shiny, smooth mane!"},
  {id:"bored", item:"ball", icon:"ball", say:"Luna wants to play!", clue:"Luna has nothing to do. She wants some fun.", done:"Boing! What fun!"},
  {id:"hurt", item:"bandage", icon:"bandage", say:"Luna bumped her knee!", clue:"Luna tripped on a stone. Her knee hurts.", done:"A bandage and a hug. All better!"}
];
var ITEMN = {apple:"apples", water:"water", pillow:"pillow", soap:"soap", brush:"brush", ball:"ball", bandage:"bandage"};
function careItem(p, kind){
  var g = grp(p);
  if(kind==="apple"){ mesh(g, cyl(.5, .38, .3, 20), gloss(0xD9A06B, {r:.6, cc:.2}), 0, .15, 0); [[-.18, .42, .05], [.2, .42, -.05], [0, .62, .02]].forEach(function(a){ mesh(g, sph(.24), gloss(0xFF4F64, {cc:1, r:.25}), a[0], a[1], a[2]); mesh(g, cyl(.02, .025, .12, 6), std(0x7A4B2A), a[0], a[1] + .25, a[2]); }); mesh(g, sph(.1), std(0x57C25E), .08, .9, .02, 1, .45, .7); }
  else if(kind==="water"){ mesh(g, cyl(.42, .34, .55, 24), gloss(0x5FB8FF, {cc:1, r:.25}), 0, .28, 0); var w = mesh(g, new T.CircleGeometry(.38, 24), std(0xBFEFFF, {e:0x7FD4FF, ei:.5}), 0, .5, 0); w.rotation.x = -Math.PI/2; var h = mesh(g, new T.TorusGeometry(.4, .03, 8, 24, Math.PI), gloss(0xFFC93C, {m:.3}), 0, .56, 0); }
  else if(kind==="pillow"){ mesh(g, sph(.5), gloss(0xD9CCFF, {cc:.3, r:.6}), 0, .3, 0, 1.2, .5, .85); var mn = new T.Sprite(new T.SpriteMaterial({map:U.symTex("moon", "#FFC93C"), transparent:true})); mn.scale.set(.42, .42, 1); mn.position.set(0, .46, .42); g.add(mn); }
  else if(kind==="soap"){ mesh(g, new T.BoxGeometry(.6, .3, .42), gloss(0xFFE17A, {cc:.4, r:.5}), 0, .15, 0); [[-.15, .45, 0, .16], [.12, .55, .05, .2], [.05, .82, -.05, .13]].forEach(function(b){ mesh(g, sph(b[3]), new T.MeshPhysicalMaterial({color:0xD8F6FF, roughness:.05, clearcoat:1, transparent:true, opacity:.55, depthWrite:false}), b[0], b[1], b[2]); }); }
  else if(kind==="brush"){ var br = grp(g, 0, .3, 0); br.rotation.z = .5; mesh(br, new T.BoxGeometry(.75, .14, .16), gloss(0xFF8FC4, {cc:1}), -.15, 0, 0); mesh(br, new T.BoxGeometry(.36, .2, .34), gloss(0xB892FF, {cc:1}), .35, .02, 0); for(var i=0;i<4;i++) mesh(br, new T.BoxGeometry(.05, .16, .26), std(0xFFFFFF), .22 + i*.08, -.15, 0); }
  else if(kind==="ball"){ var bt = U.canvasTex(128, 64, function(x){ var c = ["#FF7EB9", "#FFD84A", "#5FB8FF", "#67D67A"]; for(var i=0;i<4;i++){ x.fillStyle = c[i]; x.fillRect(i*32, 0, 32, 64); } }); mesh(g, sph(.38), new T.MeshPhysicalMaterial({map:bt, roughness:.3, clearcoat:1}), 0, .38, 0); }
  else if(kind==="bandage"){ mesh(g, cyl(.4, .4, .12, 24), gloss(0xFFFFFF, {cc:.5}), 0, .06, 0); var bd = mesh(g, new T.BoxGeometry(.7, .06, .24), gloss(0xF7C9A3, {r:.6}), 0, .16, 0); bd.rotation.y = .5; var pd = mesh(g, new T.BoxGeometry(.24, .07, .2), gloss(0xFFB3C8, {r:.6}), 0, .18, 0); pd.rotation.y = .5; mesh(g, cyl(.06, .06, .05, 12), gloss(0xFF5C8A, {cc:1}), .05, .25, .1); U.heart3(g, 0xFF5C8A, .4).position.set(0, .6, 0); }
  return g;
}
function cottage(p, x, z){
  var g = grp(p, x, 0, z);
  mesh(g, new T.BoxGeometry(3.2, 2.2, 2.4), gloss(0xFFD9EC, {cc:.3, r:.55}), 0, 1.1, 0);
  var roof = mesh(g, new T.ConeGeometry(2.6, 1.7, 4), gloss(0xA77BFF, {cc:.8}), 0, 3.05, 0); roof.rotation.y = Math.PI/4; roof.scale.set(1, 1, .8);
  mesh(g, new T.BoxGeometry(.9, 1.4, .1), gloss(0xFF8FC4, {cc:.6}), 0, .7, 1.22); mesh(g, sph(.06), gloss(0xFFC93C, {m:.3}), .3, .7, 1.3);
  [-1, 1].forEach(function(d){ var w = mesh(g, new T.BoxGeometry(.6, .6, .1), std(0xFFF3B0, {e:0xFFE07A, ei:.5}), d*1.0, 1.45, 1.22); mesh(g, new T.BoxGeometry(.7, .08, .14), gloss(0xFFFFFF), d*1.0, 1.1, 1.25); });
  var ch = mesh(g, new T.BoxGeometry(.4, .8, .4), gloss(0xFFB3DA), .8, 3.6, -.3);
  U.heart3(g, 0xFF5C8A, .5).position.set(0, 2.55, 1.25);
  return g;
}
var CA = U.games["u-care"] = {
  theme:{sky:[0x86CCFF, 0xCFE6FF, 0xFFE6F1], castle:false, rainbow:[7, -16, 7], keep:function(x, z){ return !(x < -1 && x > -8 && z < -2); }},
  frame:{wide:{pos:[0, 4.4, 12.5], look:[0, 1.8, 0], fov:42, w:5.0}, port:{pos:[0, 6.4, 17], look:[0, 2.3, .6], fov:54, w:4.2}},
  goal:function(A){ return [4, 5, 6][A]; },
  done:"You took such good care of Luna!",
  setup:function(S){
    cottage(S.scene, -4.6, -5.2);
    for(var i=0;i<9;i++){ var fx = 1.5 + i*.75; mesh(S.scene, new T.BoxGeometry(.16, .8, .1), gloss(0xFFFFFF), fx, .4, -4); }
    mesh(S.scene, new T.BoxGeometry(6.3, .1, .08), gloss(0xFFFFFF), 4.5, .62, -4); mesh(S.scene, new T.BoxGeometry(6.3, .1, .08), gloss(0xFFFFFF), 4.5, .3, -4);
    var L = S.L = U.addLuna({size:S.port ? .78 : .85}); L.g.position.set(0, 0, -.3); L.g.rotation.y = .35;
    U.hit(L.g, "luna"); U.pad(L.g, 1.5, 2, 1.3);
    /* mud spots (hidden until muddy), knee scrape, bandage */
    S.mud = []; [[.5, 1.6, .5], [-.55, 1.4, .2], [.3, 1.9, -.6], [-.4, 1.75, -.7], [.62, 1.25, -.2], [0, 2.1, .3]].forEach(function(m){ var sp = mesh(L.body, sph(.17), std(0x8B5E3C, {r:.9}), m[0]*1.02, m[1], m[2], 1, .75, 1); sp.visible = false; S.mud.push(sp); });
    S.scrape = mesh(L.legs[0], sph(.1), std(0xFF6B6B, {e:0xFF6B6B, ei:.2}), 0, -.4, .19, 1, 1, .4); S.scrape.visible = false;
    S.band = mesh(L.legs[0], new T.BoxGeometry(.36, .12, .06), gloss(0xF7C9A3, {r:.6}), 0, -.4, .21); S.band.visible = false;
    /* thought bubble */
    S.bubM = new T.SpriteMaterial({map:iconTex("?"), transparent:true, depthTest:false});
    S.bub = new T.Sprite(S.bubM); S.bub.scale.set(2.2, 1.72, 1); S.bub.renderOrder = 9; S.bub.visible = false; S.scene.add(S.bub);
    S.dots = [mesh(S.scene, sph(.12), std(0xFFFFFF, {e:0xFFFFFF, ei:.3})), mesh(S.scene, sph(.08), std(0xFFFFFF, {e:0xFFFFFF, ei:.3}))]; S.dots.forEach(function(d){ d.visible = false; });
    S.items = []; S.used = [];
  },
  round:function(S){
    S.busy = true; var A = S.A, pool = A===0 ? NEEDS.slice(0, 4) : A===1 ? NEEDS.slice(0, 6) : NEEDS.slice();
    var left = pool.filter(function(n){ return S.used.indexOf(n.id)<0; }); if(!left.length){ S.used = []; left = pool; }
    var need = S.need = pick(left); S.used.push(need.id);
    var nItems = [3, 4, 6][A];
    var kinds = [need.item].concat(shuffle(pool.filter(function(n){ return n!==need; }).map(function(n){ return n.item; })).slice(0, nItems - 1));
    if(kinds.length < nItems) kinds = kinds.concat(shuffle(NEEDS.filter(function(n){ return kinds.indexOf(n.item)<0; }).map(function(n){ return n.item; })).slice(0, nItems - kinds.length));
    kinds = shuffle(kinds);
    S.items.forEach(function(it){ U.unhit(it); U.popOut(it); }); S.items = [];
    /* set Luna's look for this need */
    var L = S.L; L.sleepy = need.id==="sleepy"; S.mud.forEach(function(m){ m.visible = need.id==="muddy"; }); S.scrape.visible = need.id==="hurt"; S.band.visible = false;
    if(need.id==="messy") L.mane.forEach(function(m){ m.position.copy(m.userData.home).add(V3(rnd(-.35, .35), rnd(-.3, .3), rnd(-.25, .25))); });
    else L.mane.forEach(function(m){ m.position.copy(m.userData.home); });
    later(S, 450, function(){
      kinds.forEach(function(k, i){
        var x, z, n = kinds.length;
        if(S.port && n > 4){ x = (i%3 - 1)*1.6; z = i<3 ? 1.9 : 3.1; } else { var gp = S.port ? 1.45 : 1.7; x = (i - (n-1)/2)*gp; z = 3.1; }
        var st = grp(S.scene, x, 0, z); mesh(st, cyl(.55, .62, .3, 28), gloss(0xFFFFFF, {cc:.5}), 0, .15, 0); mesh(st, cyl(.5, .55, .06, 28), gloss(0xBDF0E4, {cc:.5}), 0, .32, 0);
        var it = careItem(st, k); it.position.y = .32; st.userData.kind = k; st.userData.home = st.position.clone(); U.pad(st, .72, .6, 1.1); U.hit(st, "item"); S.items.push(st); U.popIn(st, .35 + i*.05);
      });
      S.bubM.map = iconTex(A===2 ? "?" : need.icon); S.bubM.needsUpdate = true; S.bub.visible = true; S.bubK = 0; S.dots.forEach(function(d){ d.visible = true; });
      S.busy = false;
      if(A===2) U.ask(need.clue+" What does she need?", "Read the clue. Then tap the thing that helps Luna.", "Think about how Luna feels.");
      else U.ask(need.say+" What does she need?", "Tap the thing that will help Luna.", "Be kind and help your friend.");
    });
  },
  hit:function(S, act, o){
    if(act==="luna"){ S.L.hop = .45; SFX.chime(2); U.burst(S.L.g.position.clone().add(V3(0, 3, 0)), [0xFF7EB9, 0xFF5C8A], 10, {speed:1.4}); return; }
    if(act!=="item") return;
    var k = o.userData.kind, need = S.need;
    if(k!==need.item){ U.wiggle(o); U.miss(S, "Hmm, not the "+ITEMN[k]+". "+(S.A===2 ? "Read the clue again." : need.say)); return; }
    S.busy = true; S.items.forEach(function(it){ U.pulse(it, false); }); CA.care(S, o);
  },
  care:function(S, o){
    var L = S.L, id = S.need.id, head = L.head.getWorldPosition(V3()), body = L.body.getWorldPosition(V3()).add(V3(0, 1.5*L.size, 0));
    S.bub.visible = false; S.dots.forEach(function(d){ d.visible = false; });
    var target = id==="hungry" || id==="thirsty" ? head.clone().add(V3(0, -.5, .9)) : id==="hurt" ? L.legs[0].getWorldPosition(V3()).add(V3(0, -.3, .6)) : id==="messy" ? head.clone().add(V3(.5, .3, -.2)) : id==="bored" ? V3(L.g.position.x + 1.8, .4, L.g.position.z + 1) : body.clone().add(V3(0, .9, .4));
    var fin = function(){ if(!U.live(S)) return; L.sleepy = false; U.happy(L); U.burst(head.clone().add(V3(0, .6, 0)), [0xFF7EB9, 0xFF5C8A, 0xFFFFFF], 24); U.say(S.need.done); U.win(S, S.need.done); };
    var it = o.children[o.children.length-1] && o; var home = o.position.clone();
    U.flyTo(o, target, .7, 1.4).then(function(){
      if(!U.live(S)) return;
      if(id==="hungry" || id==="thirsty"){ var n = 0; var chomp = setInterval(function(){ if(!U.live(S) || n++>=3){ clearInterval(chomp); return; } U.nod(L); SFX.pop(); U.burst(target, id==="hungry" ? [0xFF4F64, 0xFFFFFF] : [0x7FD4FF, 0xFFFFFF], 8, {speed:1.2}); }, 320); return U.wait(1.4); }
      if(id==="muddy"){ for(var b=0;b<14;b++){ var bb = mesh(S.scene, sph(rnd(.12, .28)), new T.MeshPhysicalMaterial({color:0xD8F6FF, roughness:.05, clearcoat:1, transparent:true, opacity:.6, depthWrite:false}), body.x + rnd(-1, 1), body.y + rnd(-.5, .9), body.z + rnd(-.8, .8)); (function(bb){ U.tw(1.6, function(k){ bb.position.y += .012; bb.material.opacity = .6*(1-k); }).then(function(){ S.scene.remove(bb); }); })(bb); } SFX.splash(); return U.wait(.8).then(function(){ S.mud.forEach(function(m){ m.visible = false; }); SFX.chime(4); return U.wait(.6); }); }
      if(id==="messy"){ return U.tw(1.4, function(k){ o.position.y = target.y - Math.sin(k*Math.PI*3)*.5; L.mane.forEach(function(m){ m.position.lerp(m.userData.home, .08); }); if(Math.random() < .2) U.burst(o.position.clone(), [0xFFFFFF, 0xFFF1A8], 3, {speed:.8}); }).then(function(){ L.mane.forEach(function(m){ m.position.copy(m.userData.home); }); }); }
      if(id==="sleepy"){ var h0 = S.hemi.intensity, s0 = S.sunL.intensity; L.sleepy = true;
        var zs = []; for(var z=0;z<3;z++){ var zl = label("Z", {bg:null, fs:90, fg:"#FFFFFF", size:.6}); zl.position.copy(head).add(V3(.5 + z*.3, .6 + z*.45, .2)); S.scene.add(zl); zs.push(zl); }
        return U.tw(.8, function(k){ S.hemi.intensity = h0*(1 - .65*k); S.sunL.intensity = s0*(1 - .8*k); L.body.position.y -= 0; }).then(function(){ return U.wait(1.3); }).then(function(){ zs.forEach(function(zl){ S.scene.remove(zl); }); L.sleepy = false; SFX.good(); return U.tw(.8, function(k){ S.hemi.intensity = h0*(.35 + .65*k); S.sunL.intensity = s0*(.2 + .8*k); }); }); }
      if(id==="bored"){ var b0 = o.position.clone(); L.state = "walk"; return U.tw(1.6, function(k){ o.position.x = b0.x - k*3.6; o.position.y = b0.y + Math.abs(Math.sin(k*Math.PI*4))*1.4*(1-k*.5); L.g.position.x = Math.sin(k*Math.PI)*.8; }).then(function(){ L.state = "idle"; L.g.position.x = 0; }); }
      if(id==="hurt"){ S.band.visible = true; S.scrape.visible = false; SFX.pop(); for(var hh=0;hh<5;hh++) U.burst(head.clone().add(V3(rnd(-.6, .6), rnd(0, .8), .3)), [0xFF5C8A, 0xFF9CC6], 6, {speed:1}); return U.wait(1.1); }
    }).then(function(){
      if(!U.live(S)) return;
      fin();
      U.flyTo(o, home, .5, .8).then(function(){ if(U.live(S)) U.unhit(o); });
    });
  },
  hint:function(S){ var n = S.need; S.items.forEach(function(it){ U.pulse(it, it.userData.kind===n.item); }); var m = "Try the "+ITEMN[n.item]+"!"; U.toast(m); U.say(m); },
  solve:function(S){ var o = S.items.filter(function(it){ return it.userData.kind===S.need.item; })[0]; if(o) CA.hit(S, "item", o); return !!o; },
  tick:function(S, dt){
    var L = S.L; if(!S.bub.visible) return;
    var h = L.head.getWorldPosition(V3());
    S.bubK = Math.min(1, (S.bubK || 0) + dt*3); var bk = U.back(S.bubK); S.bub.scale.set(2.6*bk, 2.03*bk, 1);
    S.bub.position.set(h.x + 1.7*L.size, h.y + 1.5*L.size + Math.sin(S.time*2)*.06, h.z);
    S.dots[0].position.set(h.x + .65*L.size, h.y + .55*L.size, h.z); S.dots[1].position.set(h.x + .35*L.size, h.y + .25*L.size, h.z);
    if(S.need.id==="hungry" && Math.sin(S.time*3) > .97) L.body.rotation.z = Math.sin(S.time*40)*.03; else L.body.rotation.z = 0;
  }
};

/* ======================= 6. Crystal Treasure Trail ======================= */
function chest(p, num){
  var g = grp(p), wood = gloss(0x9B6BD6, {cc:.7, r:.35}), gold = gloss(0xFFC93C, {cc:1, m:.35, r:.2});
  mesh(g, new T.BoxGeometry(1.15, .62, .82), wood, 0, .31, 0);
  [-.42, .42].forEach(function(x){ mesh(g, new T.BoxGeometry(.12, .64, .86), gold, x, .31, 0); });
  var lid = grp(g, 0, .62, -.41); g.userData.lid = lid;
  var dome = mesh(lid, U.cg("lid", function(){ return new T.CylinderGeometry(.41, .41, 1.15, 24, 1, false, 0, Math.PI); }), wood, 0, 0, .41); dome.rotation.z = Math.PI/2;
  [-.42, .42].forEach(function(x){ var bd = mesh(lid, U.cg("lidband", function(){ return new T.CylinderGeometry(.43, .43, .12, 24, 1, false, 0, Math.PI); }), gold, x, 0, .41); bd.rotation.z = Math.PI/2; });
  mesh(g, new T.BoxGeometry(.2, .24, .08), gold, 0, .58, .43);
  var inner = U.glow(g, 0xFFF1A8, 1.6, 0); inner.position.y = .8; g.userData.inner = inner;
  var lb = label(String(num), {round:true, fs:72, ring:"#FFC83A", size:.92}); lb.position.set(0, 1.75, 0); g.add(lb); g.userData.lb = lb;
  g.userData.num = num;
  return g;
}
function crystal(p, x, z, col, s){ var g = grp(p, x, 0, z); for(var i=0;i<4;i++){ var c = mesh(g, U.cg("cryst", function(){ return new T.ConeGeometry(.28, 1.4, 6); }), gloss(col, {cc:1, r:.12, e:col, ei:.55}), (i-1.5)*.25 + rnd(-.1, .1), .55, rnd(-.15, .15)); c.rotation.z = (i-1.5)*.25; c.scale.y = rnd(.6, 1.3); c.material.flatShading = true; } U.glow(g, col, 2.4, .35).position.y = .9; g.scale.setScalar(s || 1); return g; }
var TRULES = {
  0:[{nums:[1, 2, 3], say:"Count 1, 2, 3!"}, {nums:[1, 2, 3], say:"Count 1, 2, 3!"}, {nums:[1, 2, 3, 4], say:"Count to 4!"}],
  1:[{nums:[1, 2, 3, 4, 5], say:"Count from 1 to 5!"}, {nums:[1, 2, 3, 4, 5, 6], say:"Count from 1 to 6!"}, {nums:[3, 4, 5, 6, 7, 8], say:"Start at 3 and count to 8!"}, {nums:[1, 2, 3, 4, 5, 6, 7, 8], say:"Count all the way to 8!"}],
  2:[{nums:[2, 4, 6, 8, 10], say:"Count by twos!"}, {nums:[10, 9, 8, 7, 6, 5], say:"Count backwards from 10!"}, {nums:[5, 10, 15, 20, 25, 30], say:"Count by fives!"}, {nums:[11, 12, 13, 14, 15, 16, 17], say:"Count from 11 to 17!"}]
};
var TR = U.games["u-treasure"] = {
  theme:{night:true, sky:[0x2E2A78, 0x5B4BB0, 0x9A7BD8], ground:0x6F5FC0, ground2:0x6152B0, hills:[0x5546A8, 0x6A55B8, 0x4E3F9E], castle:[0, -19, 1.2], trees:true},
  frame:{wide:{pos:[0, 7.4, 12.5], look:[0, .9, -.3], fov:44, w:5.7}, port:{pos:[0, 10.5, 17], look:[0, 1.6, -.4], fov:54, w:4.6}},
  goal:function(A){ return TRULES[A].length; },
  done:"You found every crystal treasure!",
  setup:function(S){
    var cc = [0xFF7EB9, 0x5FB8FF, 0xA77BFF, 0x7EE3C4, 0xFFD84A];
    for(var i=0;i<14;i++){ var a = Math.PI*.95 + i/13*Math.PI*1.1, r = rnd(7.5, 9.5); crystal(S.scene, Math.cos(a)*r, Math.sin(a)*r*.75 - 1, cc[i%5], rnd(.8, 1.3)); }
    [[-6.5, 4], [6.5, 4], [-7, 1], [7, 1]].forEach(function(p, i){ crystal(S.scene, p[0], p[1], cc[(i+2)%5], .8); });
    var moon = mesh(S.scene, sph(2.2), std(0xFFF6D8, {e:0xFFF1C0, ei:.9}), -14, 16, -40); U.glow(S.scene, 0xFFF1C0, 12, .35).position.copy(moon.position);
    var L = S.L = U.addLuna({size:S.port ? .5 : .62}); L.g.position.set(S.port ? -1.6 : -2.2, 0, S.port ? 3.2 : 3.9); L.g.rotation.y = .35;
    S.chests = []; S.trail = []; S.at = 0;
  },
  round:function(S){
    S.busy = true; var A = S.A, rule = S.rule = TRULES[A][Math.min(S.round, TRULES[A].length - 1)];
    S.chests.forEach(function(c){ U.unhit(c); U.popOut(c); }); S.trail.forEach(function(t){ U.popOut(t, .2); }); S.chests = []; S.trail = []; S.at = 0;
    var L = S.L, n = rule.nums.length, X = S.port ? 3.3 : 4.8;
    var spots = U.spread(n, -X, X, S.port ? -3.6 : -3.2, S.port ? 2.4 : 1.8, n > 6 ? 2.0 : 2.3, [{x:L.g.position.x, z:L.g.position.z, r:1.6}]);
    var nums = shuffle(rule.nums.slice());
    later(S, 400, function(){
      nums.forEach(function(num, i){ var c = chest(S.scene, num); c.position.set(spots[i].x, 0, spots[i].z); c.rotation.y = rnd(-.25, .25); U.pad(c, .85, .6); U.hit(c, "chest"); S.chests.push(c); U.popIn(c, .35 + i*.06); });
      S.busy = false; TR.say(S, true);
    });
  },
  next:function(S){ return S.rule.nums[S.at]; },
  say:function(S, first){
    var nx = TR.next(S), prev = S.at ? S.rule.nums[S.at-1] : null;
    var t = first ? S.rule.say+" Find chest "+nx+"." : "Now find chest "+nx+"!";
    U.ask(t, prev==null ? "Open the treasure chests in order." : "You opened "+prev+". What comes next?", S.rule.say);
  },
  hit:function(S, act, c){
    if(act!=="chest" || c.userData.open) return;
    var nx = TR.next(S), num = c.userData.num;
    if(num!==nx){ U.wiggle(c); var prev = S.at ? S.rule.nums[S.at-1] : null; U.miss(S, "That's "+num+". "+(prev==null ? "Find "+nx+" first." : "What comes after "+prev+"?")); return; }
    S.busy = true; c.userData.open = true; U.unhit(c); S.chests.forEach(function(x){ U.pulse(x, false); });
    var L = S.L, from = L.g.position.clone(), to = c.position.clone().add(V3(0, 0, 1.15));
    var d = from.distanceTo(to), steps = Math.floor(d/.55);
    for(var i=1;i<steps;i++){ (function(i){ setTimeout(function(){ if(!U.live(S)) return; var p = from.clone().lerp(to, i/steps); var st = mesh(S.scene, cyl(.16, .16, .04, 16), std(0xFFF1A8, {e:0xFFE07A, ei:1}), p.x, .04, p.z); S.trail.push(st); U.popIn(st, .2); }, i*60); })(i); }
    U.lunaGo(L, to, "walk", 5.5).then(function(){
      if(!U.live(S)) return;
      U.lunaFace(L, Math.atan2(c.position.x - L.g.position.x, c.position.z - L.g.position.z), .25);
      var lid = c.userData.lid; SFX.chime(S.at);
      U.tw(.45, function(k){ lid.rotation.x = -1.9*U.back(k); c.userData.inner.material.opacity = .9*k; });
      var gcol = U.RAINBOW[S.at%6], gem = grp(S.scene, c.position.x, .7, c.position.z); U.gem3(gem, gcol, .45); U.glow(gem, gcol, 1.4, .5);
      U.tw(.7, function(k){ gem.position.y = .7 + U.ease(k)*1.6; gem.rotation.y = k*6; }).then(function(){ if(U.live(S)){ U.bob(gem, gem.position.y, 1.5); S.trail.push(gem); } });
      U.burst(c.position.clone().add(V3(0, 1, 0)), [gcol, 0xFFFFFF, 0xFFF1A8], 26);
      U.say(String(num));
      S.at++;
      if(S.at >= S.rule.nums.length){ later(S, 800, function(){ U.happy(L); var m = "You opened every chest!"; U.say(m); U.win(S, m); }); }
      else { later(S, 650, function(){ S.busy = false; TR.say(S); }); }
    });
  },
  hint:function(S){ var nx = TR.next(S); S.chests.forEach(function(c){ U.pulse(c, c.userData.num===nx && !c.userData.open); }); var m = "Look for "+nx+"!"; U.toast(m); U.say(m); },
  solve:function(S){ var nx = TR.next(S), c = S.chests.filter(function(x){ return x.userData.num===nx && !x.userData.open; })[0]; if(c) TR.hit(S, "chest", c); return !!c; }
};

/* ======================= 7. Dream Castle Designer ======================= */
var ITEMS = ["fountain", "flower bed", "rainbow arch", "lantern", "tree", "bench"];
function buildItem(p, kind){
  var g = grp(p), parts = [];
  function add(m){ parts.push(m); return m; }
  if(kind==="fountain"){ add(mesh(g, cyl(.8, .85, .32, 32), gloss(0xFFFFFF, {cc:.8}), 0, .16, 0)); var w = add(mesh(g, cyl(.68, .68, .05, 32), gloss(0x6FD3F5, {cc:1, r:.1, e:0x3AA7D8, ei:.3}), 0, .31, 0)); add(mesh(g, cyl(.13, .17, .8, 16), gloss(0xFFD3EA, {cc:.8}), 0, .7, 0)); add(mesh(g, cyl(.42, .2, .18, 24), gloss(0xFFFFFF, {cc:.8}), 0, 1.15, 0)); add(mesh(g, cyl(.36, .36, .04, 24), gloss(0x6FD3F5, {cc:1, e:0x3AA7D8, ei:.3}), 0, 1.24, 0));
    g.userData.spray = []; for(var i=0;i<8;i++){ var d = mesh(g, sph(.07), gloss(0xBFEFFF, {e:0x9FE3FF, ei:.6}), 0, 1.3, 0); d.userData.a = i/8*Math.PI*2; g.userData.spray.push(d); } }
  else if(kind==="flower bed"){ add(mesh(g, cyl(.8, .85, .25, 32), gloss(0xF4D6AE, {cc:.2, r:.7}), 0, .12, 0)); add(mesh(g, cyl(.72, .72, .05, 32), std(0x9A6B4B, {r:1}), 0, .26, 0)); for(var f=0;f<7;f++){ var a = f/7*Math.PI*2, r = f ? .45 : 0; add(U.flower(g, Math.cos(a)*r, Math.sin(a)*r, U.RAINBOW[f%6], 1.5)).position.y = .26; } }
  else if(kind==="rainbow arch"){ var rb = add(U.rainbow(g, 0, .2, 0, 1.15)); rb.scale.setScalar(.75); add(U.cloud(g, -.85, .3, 0, .32)); add(U.cloud(g, .85, .3, 0, .32)); }
  else if(kind==="lantern"){ add(mesh(g, cyl(.35, .42, .15, 20), gloss(0x7A4FD0, {cc:1}), 0, .08, 0)); add(mesh(g, cyl(.06, .08, 1.5, 12), gloss(0x7A4FD0, {cc:1}), 0, .8, 0)); add(mesh(g, sph(.3), std(0xFFF3B0, {e:0xFFE07A, ei:1}), 0, 1.75, 0, 1, 1.2, 1)); add(mesh(g, new T.ConeGeometry(.36, .3, 6), gloss(0x7A4FD0, {cc:1}), 0, 2.2, 0)); var gl = U.glow(g, 0xFFE9A0, 2.2, .7); gl.position.y = 1.75; add(gl); }
  else if(kind==="tree"){ add(U.candyTree(g, 0, 0, .78, pick([0xFFB3D6, 0xC7B2FF, 0x9FE6CF]))); }
  else if(kind==="bench"){ add(mesh(g, new T.BoxGeometry(1.4, .12, .5), gloss(0xFF9CCB, {cc:.8}), 0, .5, 0)); add(mesh(g, new T.BoxGeometry(1.4, .5, .1), gloss(0xFF9CCB, {cc:.8}), 0, .82, -.22)); [-.55, .55].forEach(function(x){ add(mesh(g, new T.BoxGeometry(.1, .5, .44), gloss(0xFFFFFF, {cc:.8}), x, .25, 0)); }); U.heart3(g, 0xFF5C8A, .35).position.set(0, .85, -.16); }
  g.userData.kind = kind;
  return g;
}
var CSH = ["circle", "square", "triangle", "star", "heart"];
var CSHC = {circle:0x5FB8FF, square:0x67D67A, triangle:0xFFA552, star:0xFFD84A, heart:0xFF7EB9};
function shapeOn(p, kind){
  var col = CSHC[kind], m;
  if(kind==="circle") m = mesh(p, cyl(.42, .42, .06, 32), gloss(col, {cc:1}));
  else if(kind==="square"){ m = mesh(p, new T.BoxGeometry(.72, .06, .72), gloss(col, {cc:1})); }
  else if(kind==="triangle"){ m = mesh(p, cyl(.5, .5, .06, 3), gloss(col, {cc:1})); m.rotation.y = Math.PI/2; }
  else if(kind==="star"){ m = U.star3(p, col, 1); m.rotation.x = -Math.PI/2; m.scale.set(1, 1, .4); }
  else { m = U.heart3(p, col, .9); m.rotation.x = -Math.PI/2; m.scale.set(.9, .9, .4); }
  m.position.y = .22; return m;
}
var REL = [{id:"left", dc:-1, dr:0, w:"to the LEFT of"}, {id:"right", dc:1, dr:0, w:"to the RIGHT of"}, {id:"behind", dc:0, dr:-1, w:"BEHIND"}, {id:"front", dc:0, dr:1, w:"IN FRONT OF"}];
var CS = U.games["u-castle"] = {
  theme:{castle:[0, -8.2, 1], rainbow:[-6, -15, 7], sky:[0x7EC8FF, 0xCDBBFF, 0xFFD6EC]},
  frame:{wide:{pos:[0, 7.2, 12.6], look:[0, .9, -.8], fov:42, w:4.7}, port:{pos:[0, 11, 17.5], look:[0, 1.5, -.2], fov:54, w:4.3}},
  goal:function(A){ return [4, 5, 5][A]; },
  done:"Your dream castle garden is beautiful!",
  setup:function(S){
    var yard = mesh(S.scene, new T.CircleGeometry(6.4, 48), gloss(0xFFF1F8, {cc:.3, r:.6}), 0, .02, -.3); yard.rotation.x = -Math.PI/2;
    var yr = mesh(S.scene, new T.RingGeometry(6.2, 6.6, 48), gloss(0xFFC93C, {cc:.6, m:.2}), 0, .03, -.3); yr.rotation.x = -Math.PI/2;
    mesh(S.scene, new T.BoxGeometry(2.2, .04, 4), gloss(0xFFD3EA, {cc:.3}), 0, .03, -5.5);
    var A = S.A, X = S.port ? 2.6 : 3.1, cells = [];
    if(A===2){ [-1.6, 1.6].forEach(function(z, r){ [-X, 0, X].forEach(function(x, c){ cells.push({x:x, z:z - .2, r:r, c:c}); }); }); }
    else { var n = A===0 ? 5 : 5; [[-X, -1.6], [0, -1.9], [X, -1.6], [-X*.55, 1.5], [X*.55, 1.5]].slice(0, n).forEach(function(p){ cells.push({x:p[0], z:p[1]}); }); }
    S.plots = cells.map(function(cl, i){
      var g = grp(S.scene, cl.x, 0, cl.z); mesh(g, cyl(.95, 1, .16, 36), gloss(0xEADBFF, {cc:.4, r:.55}), 0, .08, 0); mesh(g, cyl(.82, .82, .04, 36), gloss(0xFFFFFF, {cc:.4}), 0, .17, 0);
      g.userData.cell = cl; g.userData.i = i; var gl = U.glow(g, 0xFFF1A8, 2.6, 0); gl.position.y = .4; g.userData.glow = gl;
      U.pad(g, 1, .2, .4); U.hit(g, "plot"); return g;
    });
    var L = S.L = U.addLuna({size:.55}); L.g.position.set(S.port ? -2.7 : -5, 0, S.port ? 3.3 : 3.4); L.g.rotation.y = .6;
    S.built = 0; S.items = shuffle(ITEMS);
    if(A===1){ var sh = shuffle(CSH); S.plots.forEach(function(p, i){ p.userData.shape = sh[i]; shapeOn(p, sh[i]); }); }
    if(A===2){ var lp = S.plots[ri(0, 5)]; var tr = buildItem(lp, "tree"); tr.position.y = .17; lp.userData.item = "big tree"; lp.userData.full = true; tr.scale.setScalar(1.15); U.unhit(lp); }
  },
  round:function(S){
    S.busy = false; var A = S.A, item = S.item = S.items[S.built % S.items.length];
    S.plots.forEach(function(p){ p.userData.glow.material.opacity = 0; U.pulse(p, false); });
    var free = S.plots.filter(function(p){ return !p.userData.full; });
    if(A===0){ var t = S.target = pick(free); t.userData.glow.material.opacity = .8; S.glowT = t;
      U.ask("Tap the sparkly spot to build "+aOr(item)+"!", "Look for the spot that shines.", "Build your dream garden, one piece at a time."); return; }
    if(A===1){ var t1 = S.target = pick(free); var sh = t1.userData.shape;
      U.ask("Build the "+item+" on the "+sh+"!", "Find the "+sh+" shape.", "Match the shape on the spot."); return; }
    var opts = [];
    S.plots.forEach(function(ref){ if(!ref.userData.full) return; REL.forEach(function(rl){ var c = ref.userData.cell, tc = c.c + rl.dc, tr = c.r + rl.dr; var tp = S.plots.filter(function(p){ return p.userData.cell.c===tc && p.userData.cell.r===tr && !p.userData.full; })[0]; if(tp) opts.push({ref:ref, rel:rl, t:tp}); }); });
    if(!opts.length){ var t2 = S.target = pick(free); t2.userData.glow.material.opacity = .8; S.glowT = t2; U.ask("Build "+aOr(item)+" on the sparkly spot!", "Look for the spot that shines."); return; }
    var o = pick(opts); S.target = o.t; S.rel = o;
    U.ask("Build the "+item+" "+o.rel.w+" the "+o.ref.userData.item+".", "Left and right are from where you look. Behind is farther away. In front is closer to you.", "Use position words: left, right, behind, in front of.");
  },
  hit:function(S, act, p){
    if(act!=="plot" || p.userData.full) return;
    if(p!==S.target){ U.wiggle(p);
      var m = S.A===0 ? "Tap the sparkly spot!" : S.A===1 ? "That's the "+p.userData.shape+". Find the "+S.target.userData.shape+"." : S.rel ? "Not quite. "+S.rel.rel.w.toLowerCase()+" the "+S.rel.ref.userData.item+"." : "Tap the sparkly spot!";
      U.miss(S, m); return; }
    S.busy = true; p.userData.full = true; p.userData.item = S.item; U.unhit(p); p.userData.glow.material.opacity = 0; U.pulse(p, false);
    var it = buildItem(p, S.item); it.position.y = .17; it.scale.setScalar(.01); S.built++;
    SFX.whoosh(); U.burst(p.position.clone().add(V3(0, .8, 0)), U.RAINBOW, 34, {speed:2.6});
    U.tw(.55, function(k){ it.scale.setScalar(Math.max(.01, U.back(k))); }).then(function(){ SFX.chime(S.built); });
    if(it.userData.spray) S.fountains = (S.fountains || []).concat([it]);
    U.happy(S.L);
    later(S, 700, function(){ var m = pick(["Beautiful!", "What a lovely "+S.item+"!", "Your garden is growing!"]); U.say(m);
      if(S.points + 1 >= S.goal) CS.party(S);
      U.win(S, m); });
  },
  party:function(S){
    for(var i=0;i<6;i++){ (function(i){ setTimeout(function(){ if(U.S()!==S) return; U.burst(V3(rnd(-5, 5), rnd(6, 9), -8), [U.RAINBOW[i%6], 0xFFFFFF, 0xFFF1A8], 40, {speed:3.5, up:.5, g:1.5, life:1.6}); SFX.pop(); }, 300 + i*260); })(i); }
  },
  hint:function(S){ var t = S.target; if(!t) return; S.plots.forEach(function(p){ U.pulse(p, p===t); }); t.userData.glow.material.opacity = .8; var m = S.A===1 ? "Find the "+t.userData.shape+"!" : "This spot!"; U.toast(m); U.say(m); },
  solve:function(S){ if(S.target && !S.target.userData.full){ CS.hit(S, "plot", S.target); return true; } return false; },
  tick:function(S){
    if(S.glowT && !S.glowT.userData.full) S.glowT.userData.glow.material.opacity = .55 + Math.sin(S.time*5)*.3;
    (S.fountains || []).forEach(function(f){ f.userData.spray.forEach(function(d, i){ var k = (S.time*.9 + i/8) % 1; d.position.set(Math.cos(d.userData.a)*k*.62, 1.3 + Math.sin(k*Math.PI)*.45 - k*.2, Math.sin(d.userData.a)*k*.62); }); });
  }
};
})();
