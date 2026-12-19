/* Wonderland colour fix (preview).
   The game code was tuned for a newer three.js, but this page loads r128.
   In r128 hex colours are not converted to linear and lights are about 2.5x
   brighter, so every scene came out washed-out white. This brings colours back.
   Only applied when WebGL is available (the canvas fallback reads colours raw). */
(function (T) {
  if (!T || T.__ffkColorFix) return;
  var gl = false;
  try { var c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) {}
  if (!gl) return;
  T.__ffkColorFix = true;
  var K = window.__ffkK || 0.4;
  ['HemisphereLight', 'DirectionalLight', 'AmbientLight', 'PointLight', 'SpotLight'].forEach(function (n) {
    var O = T[n]; if (!O) return;
    T[n] = class extends O { constructor() { super(...arguments); this.intensity *= K; } };
  });
  var setHex = T.Color.prototype.setHex;
  T.Color.prototype.setHex = function (h) { setHex.call(this, h); return this.convertSRGBToLinear(); };
  var setStyle = T.Color.prototype.setStyle;
  T.Color.prototype.setStyle = function (s) { setStyle.call(this, s); return this.convertSRGBToLinear(); };
  /* Background clear colour is not gamma-encoded in r128, so keep it as written. */
  Object.defineProperty(T.Scene.prototype, 'background', {
    configurable: true,
    get: function () { return this.__ffkBg || null; },
    set: function (v) { this.__ffkBg = (v && v.isColor) ? v.clone().convertLinearToSRGB() : v; }
  });
})(window.THREE);
