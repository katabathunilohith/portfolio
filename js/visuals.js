/* =========================================================
   Procedural artwork for project posters and milestone cards.
   Everything is deterministic (seeded) so it renders the same
   on every visit.
   ========================================================= */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function sizeCanvas(canvas) {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  /* ---------------- IEEE P3382: noisy MRI slice ---------------- */
  function mri(canvas) {
    var c = sizeCanvas(canvas);
    if (!c) return;
    var LW = 220, LH = Math.round(220 * c.h / c.w);
    var off = document.createElement('canvas');
    off.width = LW; off.height = LH;
    var octx = off.getContext('2d');
    var img = octx.createImageData(LW, LH);
    var d = img.data;
    var rnd = mulberry32(9);
    function gauss() {
      var u = 1 - rnd(), v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    var aspect = LW / LH;
    for (var y = 0; y < LH; y++) {
      for (var x = 0; x < LW; x++) {
        var u = (x / LW - 0.5) * 2 * aspect;
        var v = (y / LH - 0.5) * 2;
        var ex = u / 0.6, ey = v / 0.74;
        var r = Math.sqrt(ex * ex + ey * ey);
        var ang = Math.atan2(ey, ex);
        var wob = 0.018 * Math.sin(ang * 7) + 0.01 * Math.sin(ang * 13 + 1.3);
        var val = 0.03;
        if (r < 1 + wob) {
          if (r > 0.93 + wob) val = 0.82;
          else if (r > 0.885 + wob) val = 0.1;
          else if (r > 0.845 + wob) val = 0.5;
          else {
            var g = Math.sin(u * 23 + Math.sin(v * 9) * 2.3) * Math.cos(v * 19 + Math.sin(u * 11) * 2.5);
            val = 0.5 + 0.17 * g;
            val += Math.max(0, 1 - r / 0.62) * 0.2;
            var vl = Math.pow((u + 0.09) / 0.065, 2) + Math.pow((v + 0.03) / 0.21, 2);
            var vr = Math.pow((u - 0.09) / 0.065, 2) + Math.pow((v + 0.03) / 0.21, 2);
            if (vl < 1 || vr < 1) val = 0.07;
            if (Math.abs(u) < 0.01 && Math.abs(v) < 0.68) val *= 0.45;
          }
        }
        var n1 = gauss() * 0.075, n2 = gauss() * 0.075;
        val = Math.sqrt((val + n1) * (val + n1) + n2 * n2);
        var k = Math.max(0, Math.min(255, val * 255));
        var i = (y * LW + x) * 4;
        d[i] = k * 0.9; d[i + 1] = k; d[i + 2] = k * 1.04; d[i + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    var ctx = c.ctx;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(off, 0, 0, c.w, c.h);
    // scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (var s = 0; s < c.h; s += 3) ctx.fillRect(0, s, c.w, 1);
    var vg = ctx.createRadialGradient(c.w / 2, c.h / 2, c.w * 0.3, c.w / 2, c.h / 2, c.w * 0.9);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.7)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, c.w, c.h);
  }

  /* ---------------- CodeChef: 241-day streak heatmap ---------------- */
  function heatmap(svg) {
    if (svg.childNodes.length) return;
    var cols = 36, rows = 7, size = 6, pitch = 7;
    svg.setAttribute('viewBox', '0 0 ' + (cols * pitch - 1) + ' ' + (rows * pitch - 1));
    var total = cols * rows, streak = 241;
    // one filled cell per day of the streak; the shade only marks time passing
    var shades = ['#8fd0a3', '#6fc68d', '#4bb06f', '#2f9e57', '#1f8447', '#16693a'];
    for (var i = 0; i < total; i++) {
      var day = i - (total - streak);
      var fill = day < 0 ? '#e6ddcc' : shades[Math.floor(day / streak * shades.length)];
      el('rect', { x: Math.floor(i / rows) * pitch, y: (i % rows) * pitch, width: size, height: size, rx: 1.2, fill: fill }, svg);
    }
  }

  var svgMakers = { heatmap: heatmap };
  var canvasMakers = { mri: mri };

  function drawAll() {
    Array.prototype.forEach.call(document.querySelectorAll('svg[data-visual]'), function (s) {
      var f = svgMakers[s.getAttribute('data-visual')];
      if (f) f(s);
    });
    Array.prototype.forEach.call(document.querySelectorAll('canvas[data-visual]'), function (cv) {
      var f = canvasMakers[cv.getAttribute('data-visual')];
      if (f) f(cv);
    });
  }

  var rt = null, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (Math.abs(window.innerWidth - lastW) < 2) return;
      lastW = window.innerWidth;
      Array.prototype.forEach.call(document.querySelectorAll('canvas[data-visual]'), function (cv) {
        var f = canvasMakers[cv.getAttribute('data-visual')];
        if (f) f(cv);
      });
    }, 200);
  });

  window.Visuals = { drawAll: drawAll };
})();
