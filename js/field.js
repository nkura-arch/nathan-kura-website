(() => {
  const canvas = document.getElementById('field');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) {
    document.documentElement.classList.add('no-gl');
    return;
  }

  // ?static renders single frames instead of animating. ?n=5000 sets the star count, for comparing frame rates.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const query = new URLSearchParams(location.search);
  const fixed = query.has('static');
  const still = { get matches() { return fixed || calm.matches; } };
  const asked = Math.floor(Number(query.get('n')));
  const COUNT = asked >= 100 && asked <= 60000 ? asked : innerWidth < 760 ? 550 : 1000;

  let state = 7;
  const rnd = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Foreground stars. Each has a depth: near ones are larger, brighter and slide past faster on scroll.
  const vert = `
    attribute vec3 seed;
    uniform float uTime, uAspect, uDpr, uFly;
    uniform vec2 uEarth;
    varying vec3 vCol;
    varying float vA;

    void main() {
      float near = fract(seed.x * 7.31 + seed.y * 3.17);
      near *= near;
      vec2 s = vec2(seed.x * 2.0 - 1.0, (fract(seed.y + uFly * mix(0.03, 0.5, near)) * 2.0 - 1.0) * 1.1);
      gl_Position = vec4(s, 0.0, 1.0);
      gl_PointSize = (1.0 + near * 3.2) * uDpr;

      // Star colours run from blue-white to warm white, and most are close to plain white.
      vCol = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.9, 0.76), fract(seed.z * 37.0)) * 0.35 + 0.65;
      vA = 0.18 + 0.45 * near;

      // Nothing shines through the planet.
      vec2 e = vec2(s.x * uAspect, s.y - uEarth.x * 2.0) * 0.5;
      vA *= step(uEarth.y + 0.004, length(e));
    }
  `;

  const frag = `
    precision mediump float;
    varying vec3 vCol;
    varying float vA;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.0, d);
      a *= a * a;
      gl_FragColor = vec4((vCol * a * 1.2 + a * a * 0.7) * vA, 1.0);
    }
  `;

  const skyVert = `
    attribute vec2 q;
    void main() {
      gl_Position = vec4(q, 0.0, 1.0);
    }
  `;

  const noiseLib = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
  `;

  // The slow parts of the backdrop are painted once into textures: the Milky Way and the Earth.
  // The Earth strip covers CAP below the top of the planet and a little sky above it.
  const CAP = 0.4;
  const SPAN = 0.46;
  const bakeFrag = noiseLib + `
    uniform vec2 uRes;
    uniform float uMode, uAspect, uRadius;

    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 5; i++) {
        v += a * noise(p);
        p = p * 2.03 + vec2(17.1, 9.3);
        a *= 0.5;
      }
      return v;
    }
    float fine(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 9; i++) {
        v += a * noise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(17.1, 9.3);
        a *= 0.5;
      }
      return v;
    }

    // The Milky Way: a band of unresolved stars, warm toward the middle, cut by dark dust lanes,
    // with red hydrogen clouds and a little blue starlight scattered off dust beside them.
    vec3 milky(vec2 uv) {
      vec2 q = vec2(uv.x * 0.88 + uv.y * 0.47, uv.y * 0.88 - uv.x * 0.47);
      float off = q.y + 0.05 * sin(q.x * 1.7 + 1.0) + 0.06;
      float band = exp(-off * off / 0.035);
      float bulge = exp(-(pow(q.x - 0.35, 2.0) * 1.5 + off * off * 9.0) / 0.05);
      vec2 t = q * vec2(2.2, 5.5) + 20.0;
      float grain = fbm(t * 1.6);
      float dust = smoothstep(0.38, 0.62, fbm(t * vec2(1.0, 2.2) + 2.0 * grain));
      float lanes = 1.0 - 0.85 * dust * exp(-off * off / 0.006);
      vec3 glow = mix(vec3(0.62, 0.7, 0.86), vec3(1.0, 0.86, 0.68), bulge);
      vec3 col = glow * (band * (0.3 + 0.7 * grain) * 0.085 + bulge * 0.08) * lanes;
      float gas = smoothstep(0.56, 0.8, fbm(t * 0.8 + 50.0)) * band;
      col += vec3(0.8, 0.2, 0.27) * gas * (0.5 + 0.5 * grain) * 0.16 * lanes;
      col += vec3(0.25, 0.42, 0.85) * smoothstep(0.6, 0.85, fbm(t * 0.9 + 90.0)) * band * 0.07;
      return col;
    }

    float terrain(vec2 t) {
      vec2 w = vec2(fbm(t * 1.7 + 3.0), fbm(t * 1.7 + 8.0));
      return fine(t + 0.45 * w);
    }
    float weather(vec2 c) {
      vec2 w = vec2(fbm(c + 4.0), fbm(c + 9.0));
      vec2 w2 = vec2(fbm(c * 1.5 + 2.0 * w + 1.7), fbm(c * 1.5 + 2.0 * w + 6.2));
      return fine(c + 1.9 * w2);
    }

    vec4 planet(vec2 e) {
      float R = uRadius;
      float d = length(e);
      float disc = smoothstep(R + 0.0012, R - 0.0012, d);
      vec3 sun = normalize(vec3(-0.5, 0.5, 0.7));

      float air = max(d - R, 0.0);
      float day = smoothstep(-0.3, 0.5, dot(normalize(vec3(e / R, 0.15)), sun));
      vec3 halo = (vec3(0.25, 0.52, 1.0) * exp(-air * 85.0) * 0.75 + vec3(0.12, 0.3, 0.9) * exp(-air * 20.0) * 0.14) * day;
      if (disc <= 0.0) return vec4(halo, 0.0);

      vec2 v = e / R;
      float nz = sqrt(max(0.0, 1.0 - dot(v, v)));
      vec3 n = vec3(v, nz);
      float lit = smoothstep(-0.08, 0.75, dot(n, sun));

      vec2 t = vec2(v.x, nz) * 2.9 + vec2(11.0, 4.0);
      float sea = 0.535;
      float h = terrain(t);
      float slope = (h - terrain(t + vec2(0.012, -0.012))) * 14.0;
      float land = smoothstep(sea - 0.002, sea + 0.004, h);
      float up = clamp((h - sea) / 0.22, 0.0, 1.0);

      float depth = clamp((sea - h) / 0.2, 0.0, 1.0);
      vec3 water = mix(vec3(0.03, 0.26, 0.36), vec3(0.012, 0.075, 0.22), smoothstep(0.0, 0.16, depth));
      water = mix(water, vec3(0.004, 0.022, 0.1), smoothstep(0.2, 0.9, depth));

      float wet = fbm(t * 1.4 + 30.0);
      float speck = 0.8 + 0.4 * fine(t * 16.0);
      vec3 ground = mix(vec3(0.045, 0.12, 0.04), vec3(0.15, 0.2, 0.07), smoothstep(0.35, 0.6, fbm(t * 5.0 + 12.0)));
      ground = mix(ground, vec3(0.46, 0.36, 0.22), smoothstep(0.5, 0.64, wet));
      ground = mix(ground, vec3(0.27, 0.22, 0.17), smoothstep(0.45, 0.75, up));
      ground = mix(ground, vec3(0.9, 0.92, 0.95), smoothstep(0.82, 0.95, up));
      ground *= speck * (1.0 + clamp(slope, -0.45, 0.6));
      vec3 col = mix(water, ground, land);

      vec3 half3 = normalize(sun + vec3(0.0, 0.0, 1.0));
      col += (1.0 - land) * vec3(1.0, 0.95, 0.85) * pow(clamp(dot(n, half3), 0.0, 1.0), 90.0) * 0.6;

      vec2 c = t * 1.5 + 60.0;
      float cover = weather(c);
      float lee = weather(c + vec2(0.02, -0.02));
      float puffs = smoothstep(0.6, 0.72, fine(t * 11.0 + 80.0)) * smoothstep(0.4, 0.6, fbm(t * 2.5 + 70.0));
      float clouds = max(smoothstep(0.5, 0.68, cover), puffs * 0.8);
      float shade = smoothstep(0.5, 0.68, weather(c + vec2(0.035, -0.03)));
      col *= 1.0 - 0.45 * shade * (1.0 - clouds);
      vec3 white = vec3(0.97, 0.98, 1.0) * (0.72 + 0.28 * clamp((cover - lee) * 22.0 + 0.6, 0.0, 1.0));
      col = mix(col, white, clouds * 0.96);

      col *= 0.012 + lit * 1.2;
      float rim = pow(1.0 - nz, 2.6);
      col = mix(col, vec3(0.3, 0.56, 1.0) * (0.2 + lit), rim * 0.9);
      col += vec3(0.55, 0.8, 1.0) * smoothstep(0.01, 0.0, R - d) * 0.5 * (0.25 + lit);
      return vec4(mix(halo, col, disc) , disc);
    }

    void main() {
      vec2 st = gl_FragCoord.xy / uRes;
      if (uMode < 0.5) {
        vec3 m = milky(vec2((st.x - 0.5) * uAspect, st.y - 0.5));
        gl_FragColor = vec4(sqrt(min(m * 4.0, 1.0)), 1.0);
      } else {
        gl_FragColor = planet(vec2((st.x - 0.5) * uAspect, uRadius - ${CAP} + st.y * ${SPAN}));
      }
    }
  `;

  // Every frame: the baked Milky Way, pinpoint stars and far galaxies that drift with scroll,
  // the sun near the top of the home page, and the baked Earth at the bottom of the page.
  const skyFrag = noiseLib + `
    uniform sampler2D uMilky, uPlanet;
    uniform vec2 uRes, uEarth;
    uniform float uFly, uTop, uSun;

    void main() {
      vec2 st = gl_FragCoord.xy / uRes;
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
      vec3 col = texture2D(uMilky, st).rgb;
      col *= col * 0.25;
      float thick = min(1.0, (col.r + col.g + col.b) * 5.0);

      vec2 g = (uv + vec2(0.0, uFly * 0.02)) * 190.0;
      vec2 cell = floor(g);
      float h = hash(cell);
      vec2 at = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.6 + 0.2;
      float pin = smoothstep(0.35, 0.0, length(fract(g) - at)) * step(0.982 - 0.035 * thick, h);
      col += pin * (0.07 + 0.24 * thick + 0.2 * fract(h * 57.0)) * mix(vec3(0.75, 0.84, 1.0), vec3(1.0, 0.9, 0.78), fract(h * 91.0));

      // A few far galaxies: tilted discs with a warm core, some with blue spiral arms.
      vec2 f = (uv + vec2(0.0, uFly * 0.012)) * 1.6;
      vec2 home = floor(f);
      float k = hash(home + 41.0);
      vec2 r = fract(f) - (vec2(hash(home + 5.0), hash(home + 9.0)) * 0.6 + 0.2);
      float ang = k * 6.2832;
      r = vec2(r.x * cos(ang) + r.y * sin(ang), (r.y * cos(ang) - r.x * sin(ang)) * (1.6 + 2.5 * hash(home + 2.0)));
      float far = length(r);
      float arms = 0.5 + 0.5 * cos(2.0 * atan(r.y, r.x) - log(far + 0.002) * 3.5 + k * 30.0);
      float spiral = step(0.72, k);
      vec3 disc = mix(vec3(1.0, 0.9, 0.76), vec3(0.6, 0.74, 1.0), spiral * smoothstep(0.01, 0.06, far));
      float shape = mix(1.0, 0.25 + 0.75 * arms, spiral * smoothstep(0.008, 0.03, far));
      col += step(0.4, k) * (disc * exp(-far * mix(55.0, 30.0, spiral)) * 0.2 * shape + vec3(1.0, 0.88, 0.66) * exp(-far * 220.0) * 0.45);

      if (uSun > 0.0) {
        float wide = step(1.0, uRes.x / uRes.y);
        vec2 sp = vec2(mix(0.17, 0.1, wide) * uRes.x / uRes.y, mix(0.21, 0.3, wide) + uTop * 0.85);
        float ds = length(uv - sp);
        col += vec3(1.0, 0.97, 0.9) * smoothstep(0.03, 0.026, ds) * 1.6;
        col += vec3(1.0, 0.86, 0.66) * 0.0011 / (ds * ds + 0.0007);
        col += vec3(1.0, 0.8, 0.6) * 0.03 * exp(-ds * 3.5);
      }

      float row = (uv.y - uEarth.x - uEarth.y + ${CAP}) / ${SPAN};
      if (row < 1.0) {
        vec4 land = texture2D(uPlanet, vec2(st.x, max(row, 0.0)));
        col = col * (1.0 - land.a) + land.rgb;
      }

      col += (hash(gl_FragCoord.xy + 0.37) - 0.5) / 255.0;
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  // The full-screen passes use attribute slot 0 and the stars use slot 1.
  const link = (vertex, fragment, name, slot) => {
    const made = gl.createProgram();
    gl.attachShader(made, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(made, compile(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(made, slot, name);
    gl.linkProgram(made);
    return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
  };
  const prog = link(vert, frag, 'seed', 1);
  const sky = link(skyVert, skyFrag, 'q', 0);
  const bake = link(skyVert, bakeFrag, 'q', 0);
  if (!prog || !sky || !bake) {
    document.documentElement.classList.add('no-gl');
    return;
  }
  const names = (made, list) => Object.fromEntries(list.map((n) => [n, gl.getUniformLocation(made, n)]));
  const U = names(prog, ['uTime', 'uAspect', 'uDpr', 'uFly', 'uEarth']);
  const S = names(sky, ['uRes', 'uEarth', 'uFly', 'uTop', 'uSun', 'uMilky', 'uPlanet']);
  const B = names(bake, ['uRes', 'uMode', 'uAspect', 'uRadius']);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const seeds = new Float32Array(COUNT * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
  const points = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, points);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

  const flat = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.disableVertexAttribArray(1);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  };
  const dots = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.disableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  };

  gl.disable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 1);

  let dpr = 1;
  let sharp = 1;

  // The canvas never holds more than about 2.5 million pixels, however large or dense the screen.
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.5e6 / (innerWidth * innerHeight))) * sharp;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    paint();
    if (still.matches) draw(0);
    else wake();
  };

  const layers = [];
  function paint() {
    const w = canvas.width;
    const h = canvas.height;
    const sizes = [[Math.ceil(w / 2), Math.ceil(h / 2)], [w, Math.round(h * SPAN)]];
    gl.useProgram(bake);
    gl.disable(gl.BLEND);
    flat();
    gl.uniform1f(B.uAspect, w / h);
    gl.uniform1f(B.uRadius, 0.5 + 0.6 * w / h);
    sizes.forEach(([tw, th], mode) => {
      const old = layers[mode];
      if (old) {
        gl.deleteTexture(old.tex);
        gl.deleteFramebuffer(old.frame);
      }
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + mode);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(0, 0, tw, th);
      gl.uniform2f(B.uRes, tw, th);
      gl.uniform1f(B.uMode, mode);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      layers[mode] = { tex, frame };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(sky);
    gl.uniform1i(S.uMilky, 0);
    gl.uniform1i(S.uPlanet, 1);
  }

  let last = 0;
  let frames = 0;
  let stamp = 0;
  let glide;
  const hud = document.querySelector('[data-hud]');
  const label = `${COUNT.toLocaleString('en-US')} stars`;
  if (hud) hud.textContent = label;

  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.25) || 0;
    last = now;
    const t = still.matches ? 0 : now / 1000;
    const w = canvas.width;
    const h = canvas.height;
    const fly = scrollY / innerHeight;
    glide = still.matches || glide === undefined ? fly : glide + (fly - glide) * Math.min(1, dt * 8);
    // The planet rises over the last screen of the page.
    const left = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY) / innerHeight;
    const radius = 0.5 + 0.6 * w / h;
    const earthY = -0.5 + 0.38 - left * 0.9 - radius;

    gl.disable(gl.BLEND);
    gl.useProgram(sky);
    flat();
    gl.uniform2f(S.uRes, w, h);
    gl.uniform2f(S.uEarth, earthY, radius);
    gl.uniform1f(S.uFly, glide);
    gl.uniform1f(S.uTop, scrollY / innerHeight);
    gl.uniform1f(S.uSun, 'sun' in canvas.dataset ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.useProgram(prog);
    dots();
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uAspect, w / h);
    gl.uniform1f(U.uDpr, dpr);
    gl.uniform1f(U.uFly, glide);
    gl.uniform2f(U.uEarth, earthY, radius);
    gl.drawArrays(gl.POINTS, 0, COUNT);

    if (!still.matches && now < TUNING) tune(now);
    return Math.abs(fly - glide) > 0.0005;
  }

  // A slow machine gets a coarser canvas until the frame rate holds. If a step down does not help,
  // the limit is somewhere else (a 30 Hz screen, a throttled tab) and the tuning stops.
  let before = 0;
  let settled = false;
  function tune(now) {
    frames++;
    if (now - stamp < 1000) return;
    const fps = frames * 1000 / (now - stamp);
    const first = !stamp;
    frames = 0;
    stamp = now;
    if (first) return;
    if (hud) hud.textContent = `${label}, ${Math.round(fps)} fps`;
    if (settled || fps < 10) return;
    if (before && fps < before * 1.1) {
      settled = true;
      return;
    }
    if (fps >= 48) {
      before = 0;
      return;
    }
    before = fps;
    if (sharp > 0.55) {
      sharp *= 0.8;
      resize();
    } else {
      settled = true;
    }
  }

  let raf = 0;
  // The sky is redrawn only while something moves: the first few seconds, while the frame rate is
  // measured, and while a scroll is settling. At rest it is a still picture.
  const TUNING = 6000;
  const loop = (now) => {
    const moving = draw(now);
    raf = moving || now < TUNING ? requestAnimationFrame(loop) : 0;
    if (!raf && hud) hud.textContent = label;
  };
  const wake = () => {
    if (raf || still.matches || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (still.matches || document.hidden) draw(0);
    else wake();
  };

  addEventListener('resize', resize);
  addEventListener('load', () => wake());
  addEventListener('scroll', () => {
    if (still.matches) draw(0);
    else wake();
  }, { passive: true });
  document.addEventListener('visibilitychange', start);
  calm.addEventListener('change', start);

  resize();
  start();
})();
