/* v220 FirstFoundationkids certificates: shared by /certificates/ and the in-app finish certificate.
   FFKCert.svg({name, award, line, date, theme}) -> SVG string (1100 x 850, landscape letter).
   FFKCert.png(opts) -> Promise<Blob>.  Nothing is sent anywhere: names stay in the browser. */
(function () {
  var THEMES = {
    leaf:     {bg: "#FBFDF5", edge: "#2F7D4F", leaf: "#4FA36A", leaf2: "#8CCB6A", ink: "#173B40", ribbon: "#F2B33D", title: "Certificate of Achievement"},
    stars:    {bg: "#F5F8FF", edge: "#3554B8", leaf: "#F2B33D", leaf2: "#FFD978", ink: "#1D2A57", ribbon: "#E2574C", title: "Super Star Award"},
    princess: {bg: "#FFF6FA", edge: "#C2477E", leaf: "#E77FB0", leaf2: "#F7B6D2", ink: "#5A1D3C", ribbon: "#B48CE8", title: "Royal Award"},
    racecar:  {bg: "#FFF9F2", edge: "#D2482F", leaf: "#2E7BD6", leaf2: "#7FB5F0", ink: "#2A1F1A", ribbon: "#F2B33D", title: "Champion Certificate"}
  };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  /* a laurel branch of leaves along an arc (cx,cy,r from a0 to a1 degrees) */
  function branch(cx, cy, r, a0, a1, n, flip, c1, c2) {
    var out = "", i;
    for (i = 0; i <= n; i++) {
      var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      var deg = a * 180 / Math.PI + (flip ? -90 : 90), s = 1 - i / (n * 2.2);
      [-38, 38].forEach(function (off, k) {
        out += '<path transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (deg + off).toFixed(1) + ') scale(' + s.toFixed(2) + ')" d="M0 0 C 8 -10 8 -26 0 -36 C -8 -26 -8 -10 0 0Z" fill="' + (k ? c1 : c2) + '"/>';
      });
    }
    return '<path d="M' + (cx + r * Math.cos(a0 * Math.PI / 180)).toFixed(1) + ' ' + (cy + r * Math.sin(a0 * Math.PI / 180)).toFixed(1) +
      ' A ' + r + ' ' + r + ' 0 0 ' + (a1 > a0 ? 1 : 0) + ' ' + (cx + r * Math.cos(a1 * Math.PI / 180)).toFixed(1) + ' ' + (cy + r * Math.sin(a1 * Math.PI / 180)).toFixed(1) +
      '" fill="none" stroke="' + c1 + '" stroke-width="3"/>' + out;
  }
  function corner(x, y, rot, t) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(.8)">' + branch(0, 0, 70, 0, 90, 6, false, t.leaf, t.leaf2) + '</g>';
  }
  function star(x, y, r, c) {
    var p = "", i; for (i = 0; i < 10; i++) { var a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; p += (i ? "L" : "M") + (x + rr * Math.cos(a)).toFixed(1) + " " + (y + rr * Math.sin(a)).toFixed(1); }
    return '<path d="' + p + 'Z" fill="' + c + '"/>';
  }
  var PIP = '<g><ellipse cx="0" cy="18" rx="46" ry="34" fill="#5DBB63"/><circle cx="-22" cy="-12" r="18" fill="#5DBB63"/><circle cx="22" cy="-12" r="18" fill="#5DBB63"/>' +
    '<circle cx="-22" cy="-12" r="11" fill="#fff"/><circle cx="22" cy="-12" r="11" fill="#fff"/><circle cx="-20" cy="-10" r="5.5" fill="#173B40"/><circle cx="24" cy="-10" r="5.5" fill="#173B40"/>' +
    '<path d="M-20 22 Q0 38 20 22" stroke="#173B40" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-30" cy="16" r="6" fill="#F59BAA" opacity=".7"/><circle cx="30" cy="16" r="6" fill="#F59BAA" opacity=".7"/></g>';
  function svg(o) {
    o = o || {};
    var t = THEMES[o.theme] || THEMES.leaf, W = 1100, H = 850;
    var name = esc(o.name || "Your Child"), award = esc(o.award || t.title), line = esc(o.line || "for finishing all the levels with great effort!");
    var date = esc(o.date || new Date().toLocaleDateString(undefined, {year: "numeric", month: "long", day: "numeric"}));
    var nameSize = Math.max(44, Math.min(88, 1500 / Math.max(6, (o.name || "Your Child").length)));
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + award + ' for ' + name + '">' +
      '<rect width="' + W + '" height="' + H + '" fill="' + t.bg + '"/>' +
      '<rect x="22" y="22" width="' + (W - 44) + '" height="' + (H - 44) + '" rx="26" fill="none" stroke="' + t.edge + '" stroke-width="10"/>' +
      '<rect x="44" y="44" width="' + (W - 88) + '" height="' + (H - 88) + '" rx="18" fill="none" stroke="' + t.leaf2 + '" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>' +
      corner(70, 70, 0, t) + corner(W - 70, 70, 90, t) + corner(W - 70, H - 70, 180, t) + corner(70, H - 70, 270, t);
    if (o.theme === "stars") { [[200, 170, 16], [900, 170, 16], [160, 600, 12], [940, 600, 12], [550, 760, 10]].forEach(function (p) { s += star(p[0], p[1], p[2], t.leaf); }); }
    s += '<text x="550" y="150" text-anchor="middle" font-family="Grandstander, Comic Sans MS, Trebuchet MS, sans-serif" font-weight="900" font-size="62" fill="' + t.edge + '">' + award + '</text>' +
      '<text x="550" y="210" text-anchor="middle" font-family="Lexend, Trebuchet MS, Arial, sans-serif" font-size="26" fill="' + t.ink + '" letter-spacing="3">THIS CERTIFICATE IS PROUDLY GIVEN TO</text>' +
      '<text x="550" y="' + (300 + nameSize * 0.12).toFixed(0) + '" text-anchor="middle" font-family="Grandstander, Comic Sans MS, Trebuchet MS, sans-serif" font-weight="800" font-size="' + nameSize.toFixed(0) + '" fill="' + t.ink + '">' + name + '</text>' +
      '<path d="M300 336 H800" stroke="' + t.leaf + '" stroke-width="3"/>' +
      '<foreignObject x="190" y="356" width="720" height="110"><div xmlns="http://www.w3.org/1999/xhtml" style="font:500 28px/1.35 Lexend,Trebuchet MS,Arial,sans-serif;color:' + t.ink + ';text-align:center">' + line + '</div></foreignObject>' +
      /* laurel wreath + Pip seal */
      '<path d="M522 610 L500 700 L528 684 L546 708 L550 610Z M578 610 L600 700 L572 684 L554 708 L550 610Z" fill="' + t.ribbon + '"/>' +

      '<g transform="translate(550 548)">' + branch(0, 0, 96, 100, 262, 11, false, t.leaf, t.leaf2) + branch(0, 0, 96, 80, -82, 11, true, t.leaf, t.leaf2) +
      '<circle r="66" fill="' + t.ribbon + '"/><circle r="58" fill="#fff" opacity=".9"/><g transform="translate(0 -4) scale(.95)">' + PIP + '</g></g>' +
      '<text x="250" y="700" text-anchor="middle" font-family="Lexend, Arial, sans-serif" font-size="26" fill="' + t.ink + '">' + date + '</text>' +
      '<path d="M140 716 H360" stroke="' + t.ink + '" stroke-width="2"/><text x="250" y="748" text-anchor="middle" font-family="Lexend, Arial, sans-serif" font-size="20" fill="' + t.ink + '" opacity=".75">Date</text>' +
      '<text x="850" y="700" text-anchor="middle" font-family="Grandstander, Comic Sans MS, sans-serif" font-weight="800" font-size="34" fill="' + t.edge + '">Pip the Frog</text>' +
      '<path d="M740 716 H960" stroke="' + t.ink + '" stroke-width="2"/><text x="850" y="748" text-anchor="middle" font-family="Lexend, Arial, sans-serif" font-size="20" fill="' + t.ink + '" opacity=".75">FirstFoundationkids</text>' +
      '</svg>';
    return s;
  }
  function png(o) {
    return new Promise(function (res, rej) {
      /* foreignObject taints canvases in some browsers, so the PNG uses a plain text line instead */
      var raw = svg(o).replace(/<foreignObject[\s\S]*?<\/foreignObject>/, function () {
        var t = THEMES[(o || {}).theme] || THEMES.leaf, words = esc((o || {}).line || "for finishing all the levels with great effort!").split(" "), lines = [""], i;
        for (i = 0; i < words.length; i++) { if ((lines[lines.length - 1] + " " + words[i]).length > 44) lines.push(words[i]); else lines[lines.length - 1] = (lines[lines.length - 1] + " " + words[i]).trim(); }
        return lines.slice(0, 3).map(function (l, k) { return '<text x="550" y="' + (392 + k * 38) + '" text-anchor="middle" font-family="Lexend, Arial, sans-serif" font-size="28" fill="' + t.ink + '">' + l + '</text>'; }).join("");
      });
      var img = new Image(), url = URL.createObjectURL(new Blob([raw], {type: "image/svg+xml"}));
      img.onload = function () {
        var c = document.createElement("canvas"); c.width = 2200; c.height = 1700;
        var x = c.getContext("2d"); x.drawImage(img, 0, 0, 2200, 1700); URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error("png")); }, "image/png");
      };
      img.onerror = rej; img.src = url;
    });
  }
  window.FFKCert = {svg: svg, png: png, themes: Object.keys(THEMES)};
})();
