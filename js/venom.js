/* =========================================================
   Venom buttons: a glossy black liquid that lives on .venom
   links. It oozes when idle, reaches for a nearby cursor,
   and erupts on hover, focus and press.
   The springs run on the CPU; a small WebGL shader melts the
   tendrils into the pill and lights the surface.
   Without WebGL, or with reduced motion, the CSS pill remains.
   ========================================================= */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var N = 10;
  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes,uHalf;uniform float uDpr,uT,uH,uRim;',
    'uniform vec4 uA[' + N + '];uniform vec4 uB[' + N + '];',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}',
    'float seg(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 q=p-a,s=b-a;float h=clamp(dot(q,s)/max(dot(s,s),1e-3),0.,1.);return length(q-s*h)-mix(ra,rb,h);}',
    'float map(vec2 p){',
    ' float r=uHalf.y;vec2 q=vec2(max(abs(p.x)-(uHalf.x-r),0.),p.y);',
    ' float d=length(q)-r;',
    ' d+=(noise(p/r*1.5+vec2(uT*.45,-uT*.3))-.5)*r*(.1+.16*uH);',
    ' for(int i=0;i<' + N + ';i++){vec4 a=uA[i],b=uB[i];if(b.z<.4)continue;',
    '  if(length(p-(a.xy+b.xy)*.5)>length(a.xy-b.xy)*.8+r)continue;',
    // tapered curve through the arm: four short pieces of a quadratic bezier
    '  vec2 q0=a.xy;float r0=b.z,t=1e3;',
    '  for(int j=1;j<5;j++){float u=float(j)*.25,m=1.-u;vec2 q1=a.xy*m*m+a.zw*2.*u*m+b.xy*u*u;float r1=mix(b.w,b.z,m*m);t=min(t,seg(p,q0,q1,r0,r1));q0=q1;r0=r1;}',
    '  d=smin(d,t,r*.42);}',
    ' return d;}',
    'void main(){',
    ' vec2 p=gl_FragCoord.xy/uDpr-uRes*.5;p.y=-p.y;',
    ' float d=map(p);if(d>1.5){gl_FragColor=vec4(0.);return;}',
    ' vec2 g=vec2(map(p+vec2(1.,0.))-map(p-vec2(1.,0.)),map(p+vec2(0.,1.))-map(p-vec2(0.,1.)))*.5;g/=max(length(g),1.);',
    ' float r=uHalf.y,e=clamp(-d/(r*.62),0.,1.),s=1.-e,z=sqrt(max(1.-s*s,0.));',
    ' vec2 w=p/r*1.15+vec2(-uT*.22,uT*.16);',
    ' vec2 rip=vec2(noise(w+vec2(.25,0.))-noise(w-vec2(.25,0.)),noise(w+vec2(0.,.25))-noise(w-vec2(0.,.25)));',
    ' vec3 n=normalize(vec3(g*s+rip*(.35+.45*uH),z+.12));',
    ' vec3 l1=normalize(vec3(-.45,-.8,.62)),l2=normalize(vec3(.6,.62,.35));',
    ' float s1=pow(max(dot(n,l1),0.),26.),s2=pow(max(dot(n,l2),0.),18.);',
    ' float rim=pow(1.-z,2.2);',
    ' vec3 c=vec3(.018,.019,.024)+vec3(.9,.94,1.)*s1*.85+vec3(.36,.42,.58)*s2*.5+vec3(.34,.38,.46)*rim*uRim;',
    ' float a=clamp(.5-d*uDpr,0.,1.);',
    ' gl_FragColor=vec4(min(c,1.)*a,a);}'
  ].join('\n');

  var mouse = { x: -1e4, y: -1e4 };
  var all = [];

  /* point + outward normal at distance s along the pill outline */
  function edge(s, hw, r) {
    var L = 2 * (hw - r), A = Math.PI * r, a;
    s = ((s % 1) + 1) % 1 * (2 * L + 2 * A);
    if (s < L) return [-hw + r + s, -r, 0, -1];
    s -= L;
    if (s < A) { a = -Math.PI / 2 + s / r; return [hw - r + Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)]; }
    s -= A;
    if (s < L) return [hw - r - s, r, 0, 1];
    s -= L;
    a = Math.PI / 2 + s / r;
    return [-hw + r + Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)];
  }

  function Venom(el) {
    var canvas = document.createElement('canvas');
    canvas.className = 'venom__goo';
    canvas.setAttribute('aria-hidden', 'true');
    var gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;

    function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['uRes', 'uHalf', 'uDpr', 'uT', 'uH', 'uRim', 'uA', 'uB'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });

    el.insertBefore(canvas, el.firstChild);

    var A = new Float32Array(N * 4), B = new Float32Array(N * 4);
    var arms = [];
    for (var i = 0; i < N; i++) {
      arms.push({ s: (i + 0.5 + (Math.random() - 0.5) * 0.5) / N, len: 0, v: 0, dx: 0, dy: 0, ph: Math.random() * 6.28, size: 0.7 + Math.random() * 0.5 });
    }
    var me = { el: el, visible: false, greeted: false };
    var rimLight = el.classList.contains('venom--sm') ? 1.35 : 0.55; // the header button also sits on black
    var w = 0, h = 0, hw = 0, r = 0, reach = 0, pad = 0, dpr = 1, W = 0, H = 0;
    var heat = 0, over = false, focus = false, lash = 1.5, lashArm = 0, skip = 0, live = false;

    me.size = function () {
      w = el.offsetWidth; h = el.offsetHeight;
      if (!w || !h) return;
      hw = w / 2; r = h / 2;
      reach = Math.min(78, h * 1.05);
      pad = Math.ceil(reach + r * 0.5);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = w + pad * 2; H = h + pad * 2;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.cssText = 'left:' + -pad + 'px;top:' + -pad + 'px;width:' + W + 'px;height:' + H + 'px';
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    me.burst = function (power) {
      arms.forEach(function (a) { a.v += reach * power * (0.6 + Math.random() * 0.8); });
      heat = Math.max(heat, 0.8);
    };

    me.step = function (t, dt) {
      if (!w) return;
      var box = el.getBoundingClientRect();
      var mx = mouse.x - box.left - hw, my = mouse.y - box.top - r;
      var ox = Math.max(Math.abs(mx) - (hw - r), 0);
      var away = Math.max(Math.sqrt(ox * ox + my * my) - r, 0);   // cursor distance from the pill
      var near = Math.max(0, 1 - away / (reach * 1.9));
      var on = over || focus;
      heat += ((on ? 1 : near * 0.55) - heat) * (1 - Math.exp(-dt * (on ? 9 : 4)));

      lash -= dt;
      if (lash < 0) { lash = 2.6 + Math.random() * 2.6; lashArm = Math.floor(Math.random() * N); arms[lashArm].v += reach * 4.2; }

      // nothing happening: half the frame rate is plenty for the slow ooze
      if (live && heat < 0.02 && (skip ^= 1) && arms.every(function (a) { return a.len < 1; })) return;

      for (var i = 0; i < N; i++) {
        var a = arms[i], e = edge(a.s + Math.sin(t * 0.35 + a.ph) * 0.018, hw, r);
        var tx = mx - e[0], ty = my - e[1], dist = Math.sqrt(tx * tx + ty * ty) || 1;
        var close = Math.exp(-(dist * dist) / (reach * reach * 2.2));
        var facing = Math.max(0, (tx * e[2] + ty * e[3]) / dist);
        var want = 0;
        if (on) want = reach * (0.32 + 0.3 * close + 0.2 * Math.sin(t * 2.6 + a.ph * 3)) * a.size;
        else if (away > 0) want = Math.min(reach, dist) * near * facing * close * 1.25;

        a.v += ((want - a.len) * 130 - a.v * 13) * dt;
        a.len = Math.min(Math.max(a.len + a.v * dt, 0), reach);
        if (a.len === 0 && a.v < 0) a.v = 0;

        // lean out of the surface, bending to the cursor when it is outside
        var pull = on ? 0 : near * facing * 0.85, sway = Math.sin(t * 1.9 + a.ph) * 0.34;
        var dx = e[2] * (1 - pull) + tx / dist * pull - e[3] * sway;
        var dy = e[3] * (1 - pull) + ty / dist * pull + e[2] * sway;
        var k = 1 - Math.exp(-dt * 10);
        a.dx += (dx - a.dx) * k; a.dy += (dy - a.dy) * k;
        var m = Math.sqrt(a.dx * a.dx + a.dy * a.dy) || 1, ux = a.dx / m, uy = a.dy / m;

        var grow = Math.min(1, a.len / (reach * 0.3)), r0 = r * 0.3 * a.size * grow;
        var bx = e[0] - e[2] * r * 0.3, by = e[1] - e[3] * r * 0.3;
        var bend = Math.sin(t * 3.1 + a.ph * 2) * a.len * 0.42, half = a.len * 0.55;
        A[i * 4] = bx; A[i * 4 + 1] = by;
        A[i * 4 + 2] = e[0] + ux * half - uy * bend; A[i * 4 + 3] = e[1] + uy * half + ux * bend;
        B[i * 4] = e[0] + ux * a.len; B[i * 4 + 1] = e[1] + uy * a.len;
        B[i * 4 + 2] = r0; B[i * 4 + 3] = Math.max(0.6, r0 * 0.2);
      }

      gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uHalf, hw, r);
      gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uT, t % 1000); gl.uniform1f(U.uH, heat); gl.uniform1f(U.uRim, rimLight);
      gl.uniform4fv(U.uA, A); gl.uniform4fv(U.uB, B);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!live) { live = true; el.classList.add('is-live'); }
    };

    el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { over = true; me.burst(5); } });
    el.addEventListener('pointerleave', function () { over = false; });
    el.addEventListener('pointerdown', function () { me.burst(11); });
    el.addEventListener('focus', function () { focus = el.matches(':focus-visible'); });
    el.addEventListener('blur', function () { focus = false; });
    canvas.addEventListener('webglcontextlost', function () {
      me.dead = true; el.classList.remove('is-live'); canvas.remove();
    });
    me.size();
    return me;
  }

  Array.prototype.forEach.call(document.querySelectorAll('.venom'), function (el) {
    var v = Venom(el);
    if (v) all.push(v);
  });
  if (!all.length) return;

  var raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    var dt = Math.min((now - last) / 1000, 0.033), busy = false;
    last = now;
    all.forEach(function (v) { if (v.visible && !v.dead) { busy = true; v.step(now / 1000, dt); } });
    if (busy) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  var seen = new IntersectionObserver(function (list) {
    list.forEach(function (x) {
      all.forEach(function (v) {
        if (v.el !== x.target) return;
        v.visible = x.isIntersecting;
        // one eruption the first time it scrolls into view
        if (v.visible && !v.greeted) { v.greeted = true; setTimeout(function () { v.burst(7); }, 700); }
      });
    });
    wake();
  });
  var sized = new ResizeObserver(function () { all.forEach(function (v) { v.size(); }); });
  all.forEach(function (v) { seen.observe(v.el); sized.observe(v.el); });

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'touch') { mouse.x = e.clientX; mouse.y = e.clientY; }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { mouse.x = mouse.y = -1e4; });
})();
