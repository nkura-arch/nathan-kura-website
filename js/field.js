(() => {
  const canvas = document.getElementById('field');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) {
    document.documentElement.classList.add('no-gl');
    return;
  }

  // ?static renders one frame per section instead of animating.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // ?n=5000 sets the particle count, for comparing frame rates.
  const query = new URLSearchParams(location.search);
  const fixed = query.has('static');
  const still = { get matches() { return fixed || calm.matches; } };
  const asked = Math.floor(Number(query.get('n')));
  const COUNT = asked >= 100 && asked <= 60000 ? asked : innerWidth < 760 ? 12000 : 30000;

  let state = 7;
  const rnd = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());

  const galaxy = (i) => {
    if (i % 7 === 0) return [gauss() * 0.13, gauss() * 0.1, gauss() * 0.13];
    const r = 0.12 + Math.pow(rnd(), 0.65) * 1.2;
    const a = r * 3.4 + (i % 3) * 2.094 + gauss() * 0.16 / (r + 0.3);
    return [Math.cos(a) * r, gauss() * 0.05 * (1.4 - r), Math.sin(a) * r];
  };

  const helix = (i) => {
    const turns = 3.2 * Math.PI;
    if (i % 4 === 0) {
      const t = (Math.floor(rnd() * 24) + 0.5) / 24 * 2 - 1;
      const u = rnd() * 2 - 1;
      const ph = t * turns;
      return [t * 1.05, Math.cos(ph) * 0.42 * u, Math.sin(ph) * 0.42 * u];
    }
    const t = rnd() * 2 - 1;
    const ph = t * turns + (i % 2) * Math.PI;
    return [t * 1.05 + gauss() * 0.012, Math.cos(ph) * 0.42 + gauss() * 0.018, Math.sin(ph) * 0.42 + gauss() * 0.018];
  };

  // A band around a limb with alternating current passing through it.
  const current = (i) => {
    if (i % 2 === 0) {
      const a = rnd() * 6.2832;
      const b = rnd() * 6.2832;
      const tube = 0.05 * Math.sqrt(rnd());
      return [Math.cos(a) * (1 + Math.cos(b) * tube), Math.sin(a) * (1 + Math.cos(b) * tube), Math.sin(b) * tube];
    }
    const x = rnd() * 1.8 - 0.9;
    const lane = (i >> 1) % 5;
    const env = 1 - (x / 0.9) * (x / 0.9);
    return [x, Math.sin(x * 9 + lane * 0.7) * 0.34 * env + gauss() * 0.006, (lane - 2) * 0.09];
  };

  const nodes = Array.from({ length: 16 }, () => {
    const v = [gauss(), gauss(), gauss()];
    const k = 1.15 * Math.cbrt(rnd()) / Math.hypot(...v);
    return v.map((c) => c * k);
  });
  const edges = [];
  nodes.forEach((n, a) => {
    nodes
      .map((m, b) => [Math.hypot(n[0] - m[0], n[1] - m[1], n[2] - m[2]), b])
      .sort((p, q) => p[0] - q[0])
      .slice(1, 3)
      .forEach(([, b]) => edges.push([a, b]));
  });
  const web = (i) => {
    const pick = i % 10;
    if (pick === 0) return [gauss() * 0.7, gauss() * 0.7, gauss() * 0.7];
    if (pick < 4) {
      const n = nodes[Math.floor(rnd() * nodes.length)];
      return n.map((c) => c + gauss() * 0.07);
    }
    const [a, b] = edges[Math.floor(rnd() * edges.length)];
    const t = rnd();
    return nodes[a].map((c, k) => c + (nodes[b][k] - c) * t + gauss() * 0.022);
  };

  // A ruled square sheet with light leaving it in five diffraction orders.
  const sail = (i) => {
    let p;
    if (i % 5 < 3) {
      p = [(Math.floor(rnd() * 44) / 43 - 0.5) * 1.3, (rnd() - 0.5) * 1.3, 0];
    } else {
      const order = Math.floor(rnd() * 5) - 2;
      const d = rnd() * 1.5;
      const ang = order * 0.3;
      const back = i % 5 === 4 && order === 0 ? -1 : 1;
      p = [Math.sin(ang) * d + gauss() * 0.02, gauss() * 0.02 * (1 + d), -Math.cos(ang) * d * back];
    }
    const c = Math.cos(0.75);
    const s = Math.sin(0.75);
    return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s];
  };

  const orbit = (i) => {
    if (i % 3 === 0) {
      const a = rnd() * 6.2832;
      const r = 1.05 + rnd() * 0.3;
      return [Math.cos(a) * r, gauss() * 0.008 + Math.cos(a) * r * 0.32, Math.sin(a) * r];
    }
    const v = [gauss(), gauss(), gauss()];
    const k = 0.62 / Math.hypot(...v);
    return v.map((c) => c * k);
  };

  // The seventh slot starts as the galaxy and is replaced by the logo once its image loads.
  const shapes = [galaxy, helix, current, web, sail, orbit, galaxy];

  const vert = `
    attribute vec3 p0, p1, p2, p3, p4, p5, p6;
    attribute vec3 seed;
    uniform float uFrom, uTo, uMix, uTime, uAspect, uScale, uDpr, uAlpha, uHolo, uFly;
    uniform vec2 uOffset, uMouse, uRot, uEarth;
    varying vec3 vCol;
    varying float vA;

    vec3 pick(float i) {
      return p0 * (1.0 - min(1.0, abs(i)))
        + p1 * (1.0 - min(1.0, abs(i - 1.0)))
        + p2 * (1.0 - min(1.0, abs(i - 2.0)))
        + p3 * (1.0 - min(1.0, abs(i - 3.0)))
        + p4 * (1.0 - min(1.0, abs(i - 4.0)))
        + p5 * (1.0 - min(1.0, abs(i - 5.0)))
        + p6 * (1.0 - min(1.0, abs(i - 6.0)));
    }

    // Star colours run from blue-white to warm white, and most are close to plain white.
    vec3 starlight(float t) {
      float k = fract(t);
      return mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.9, 0.76), k) * 0.35 + 0.65;
    }

    void main() {
      float m = uMix * uMix * (3.0 - 2.0 * uMix);
      float delay = clamp((m - seed.y * 0.35) / 0.65, 0.0, 1.0);
      vec3 p = mix(pick(uFrom), pick(uTo), delay);

      float burst = 1.0 - abs(delay * 2.0 - 1.0);
      vec3 n = vec3(sin(seed.x * 91.7 + uTime * 0.7), cos(seed.x * 57.3 + uTime * 0.6), sin(seed.x * 33.1 - uTime * 0.5));
      p += n * (0.012 + burst * 0.4 * seed.y);

      float scan = 0.7 + 0.3 * sin(p.y * 80.0 - uTime * 3.0);
      p.x += uHolo * 0.025 * step(0.985, sin(p.y * 23.0 + uTime * 4.0));

      float cy = cos(uRot.x), sy = sin(uRot.x);
      p = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
      float cx = cos(uRot.y), sx = sin(uRot.y);
      p = vec3(p.x, p.y * cx - p.z * sx, p.z * cx + p.y * sx);

      float z = p.z + 3.2;
      vec2 s = p.xy * uScale * 2.2 / z;
      s.x /= uAspect;
      s += uOffset;

      vec2 d = s - uMouse;
      d.x *= uAspect;
      float push = exp(-dot(d, d) * 16.0) * 0.07;
      s += normalize(d + 0.0001) * push / vec2(uAspect, 1.0);

      // A few points in every hundred are background stars. Near ones slide past faster on scroll than far ones.
      float star = step(0.92, seed.z);
      float near = fract(seed.x * 7.31 + seed.y * 3.17);
      near *= near;
      vec2 sky = vec2(fract(seed.x * 13.7) * 2.0 - 1.0, (fract(seed.y * 29.3 + uFly * mix(0.03, 0.5, near)) * 2.0 - 1.0) * 1.1);
      s = mix(s, sky, star);

      gl_Position = vec4(s, 0.0, 1.0);
      gl_PointSize = (1.0 + seed.y * 1.7) * uDpr * uScale * 3.2 / z;
      vCol = starlight(seed.x * 37.0);
      vA = (0.1 + 0.9 * seed.y * seed.y) * uAlpha * mix(1.0, 1.1 + 0.7 * scan, uHolo);
      gl_PointSize = mix(gl_PointSize, (1.0 + near * 3.2) * uDpr, star);
      vA = mix(vA, 0.3 + 0.6 * near, star);
      vA *= 0.8 + 0.2 * sin(uTime * (0.6 + seed.z * 2.0) + seed.x * 40.0);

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
      float pin = smoothstep(0.35, 0.0, length(fract(g) - at)) * step(0.965 - 0.05 * thick, h);
      col += pin * (0.1 + 0.35 * thick + 0.3 * fract(h * 57.0)) * mix(vec3(0.75, 0.84, 1.0), vec3(1.0, 0.9, 0.78), fract(h * 91.0));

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
        vec2 sp = vec2(mix(0.3, 0.1, wide) * uRes.x / uRes.y, mix(0.21, 0.3, wide) + uTop * 0.85);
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
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    document.documentElement.classList.add('no-gl');
    return;
  }
  const flat = (fragment) => {
    const made = gl.createProgram();
    gl.attachShader(made, compile(gl.VERTEX_SHADER, skyVert));
    gl.attachShader(made, compile(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(made, 0, 'q');
    gl.linkProgram(made);
    return made;
  };
  const sky = flat(skyFrag);
  const bake = flat(bakeFrag);
  const hasSky = gl.getProgramParameter(sky, gl.LINK_STATUS) && gl.getProgramParameter(bake, gl.LINK_STATUS);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const S = {};
  ['uRes', 'uEarth', 'uFly', 'uTop', 'uSun', 'uMilky', 'uPlanet'].forEach((n) => {
    S[n] = gl.getUniformLocation(sky, n);
  });
  const B = {};
  ['uRes', 'uMode', 'uAspect', 'uRadius'].forEach((n) => {
    B[n] = gl.getUniformLocation(bake, n);
  });
  gl.useProgram(prog);

  // The backdrop borrows attribute slot 0, so remember what the particles keep there.
  let slot0;
  const attach = (name, data, size) => {
    const loc = gl.getAttribLocation(prog, name);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    if (loc === 0) slot0 = { buf, size };
    return buf;
  };
  const buffers = [];
  shapes.forEach((shape, k) => {
    const data = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) data.set(shape(i), i * 3);
    buffers.push(attach('p' + k, data, 3));
  });
  const seeds = new Float32Array(COUNT * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
  attach('seed', seeds, 3);

  const U = {};
  ['uFrom', 'uTo', 'uMix', 'uTime', 'uAspect', 'uScale', 'uDpr', 'uAlpha', 'uHolo', 'uFly', 'uOffset', 'uMouse', 'uRot', 'uEarth'].forEach((n) => {
    U[n] = gl.getUniformLocation(prog, n);
  });

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 1);

  const sections = [...document.querySelectorAll('[data-shape]')];
  const cur = { from: 0, to: 0, mix: 1, ox: 0, oy: 0, alpha: 0, holo: 0, mx: 2, my: 2, rx: 0, ry: 0 };
  const want = { shape: 0, ox: 0, oy: 0, alpha: 1, holo: 0, mx: 2, my: 2, rx: 0, ry: 0 };
  let live = COUNT;
  let dpr = 1;
  let phone = false;
  let sharp = 1;

  // The canvas never holds more than about 2.5 million pixels, however large or dense the screen.
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.5e6 / (innerWidth * innerHeight))) * sharp;
    phone = innerWidth < 760;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    paint();
    locate();
  };

  const layers = [];
  function paint() {
    if (!hasSky) return;
    const w = canvas.width;
    const h = canvas.height;
    const sizes = [[Math.ceil(w / 2), Math.ceil(h / 2)], [w, Math.round(h * SPAN)]];
    gl.useProgram(bake);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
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
    gl.enable(gl.BLEND);
    gl.useProgram(sky);
    gl.uniform1i(S.uMilky, 0);
    gl.uniform1i(S.uPlanet, 1);
    if (slot0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, slot0.buf);
      gl.vertexAttribPointer(0, slot0.size, gl.FLOAT, false, 0, 0);
    }
    gl.useProgram(prog);
  }

  function locate() {
    const mid = innerHeight * 0.5;
    let active = sections[0];
    for (const el of sections) {
      if (el.getBoundingClientRect().top <= mid) active = el;
    }
    if (!active) return;
    const side = active.dataset.side;
    want.shape = Number(active.dataset.shape);
    want.holo = want.shape === 6 ? 1 : 0;
    want.alpha = Number(active.dataset.dim || 1) * (phone ? 0.4 : 1);
    want.ox = phone ? 0 : side === 'right' ? 0.42 : side === 'left' ? -0.42 : 0;
    want.oy = phone ? 0.18 : 0;
    if (still.matches) draw(0);
  }

  let last = 0;
  let frames = 0;
  let stamp = 0;
  const hud = document.querySelector('[data-hud]');
  const count = COUNT.toLocaleString('en-US');
  if (hud) hud.textContent = `${count} particles`;

  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.25) || 0;
    last = now;

    if (want.shape !== cur.to) {
      if (cur.mix >= 0.5) cur.from = cur.to;
      cur.to = want.shape;
      cur.mix = 0;
    }
    if (still.matches) {
      cur.mix = 1;
      Object.assign(cur, { ox: want.ox, oy: want.oy, alpha: want.alpha, holo: want.holo });
    } else {
      cur.mix = Math.min(1, cur.mix + dt / 1.6);
      const k = 1 - Math.pow(0.002, dt);
      for (const key of ['ox', 'oy', 'alpha', 'holo', 'mx', 'my', 'rx', 'ry']) cur[key] += (want[key] - cur[key]) * k;
    }

    const t = still.matches ? 0 : now / 1000;
    const aspect = canvas.width / canvas.height;
    const fly = scrollY / innerHeight + t * 0.01;
    cur.fly = still.matches || cur.fly === undefined ? fly : cur.fly + (fly - cur.fly) * Math.min(1, dt * 8);
    // The planet rises over the last screen of the page.
    const left = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY) / innerHeight;
    const radius = 0.5 + 0.6 * aspect;
    const earthY = -0.5 + 0.38 - left * 0.9 - radius;

    gl.clear(gl.COLOR_BUFFER_BIT);
    if (hasSky) {
      gl.useProgram(sky);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(S.uRes, canvas.width, canvas.height);
      gl.uniform2f(S.uEarth, earthY, radius);
      gl.uniform1f(S.uFly, cur.fly);
      gl.uniform1f(S.uTop, scrollY / innerHeight);
      gl.uniform1f(S.uSun, 'sun' in canvas.dataset ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (slot0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, slot0.buf);
        gl.vertexAttribPointer(0, slot0.size, gl.FLOAT, false, 0, 0);
      }
      gl.useProgram(prog);
    }
    gl.uniform2f(U.uEarth, earthY, radius);
    gl.uniform1f(U.uFrom, cur.from);
    gl.uniform1f(U.uTo, cur.to);
    gl.uniform1f(U.uMix, cur.mix);
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uAspect, aspect);
    gl.uniform1f(U.uScale, phone ? 0.8 : 1);
    gl.uniform1f(U.uDpr, dpr);
    gl.uniform1f(U.uAlpha, cur.alpha);
    gl.uniform1f(U.uFly, cur.fly);
    gl.uniform2f(U.uOffset, cur.ox, cur.oy);
    gl.uniform2f(U.uMouse, cur.mx, cur.my);
    // The logo faces the viewer and sways; every other shape keeps turning.
    const h = cur.holo;
    gl.uniform1f(U.uHolo, h);
    gl.uniform2f(U.uRot, t * 0.09 * (1 - h) + Math.sin(t * 0.6) * 0.28 * h + cur.rx, 0.32 * (1 - h) + cur.ry);
    gl.drawArrays(gl.POINTS, 0, live);

    if (hud && !still.matches) {
      if (now - stamp > 1000) {
        hud.textContent = `${live.toLocaleString('en-US')} particles, ${Math.round(frames * 1000 / (now - stamp))} fps`;
      }
    }
    if (!still.matches) tune(now);
  }

  // Slow machines get a coarser canvas first, then fewer particles, until the frame rate holds.
  // If a step down does not help, the limit is somewhere else (a 30 Hz screen, a throttled tab) and the tuning stops.
  let before = 0;
  let settled = false;
  function tune(now) {
    frames++;
    if (now - stamp < 1000) return;
    const fps = frames * 1000 / (now - stamp);
    const first = !stamp;
    frames = 0;
    stamp = now;
    if (first || settled || fps < 10) return;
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
    } else if (live > 8000) {
      live = Math.floor(live * 0.75);
    } else {
      settled = true;
    }
  }

  const mark = canvas.dataset.mark;
  if (mark) {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      let px;
      try {
        px = ctx.getImageData(0, 0, c.width, c.height).data;
      } catch (err) {
        return;
      }
      const pos = new Float32Array(COUNT * 3);
      const tall = 1.55;
      let i = 0;
      for (let tries = 0; i < COUNT && tries < COUNT * 80; tries++) {
        const x = Math.floor(rnd() * c.width);
        const y = Math.floor(rnd() * c.height);
        if (px[(y * c.width + x) * 4 + 3] < 128) continue;
        pos[i * 3] = (x / c.width - 0.5) * tall * c.width / c.height;
        pos[i * 3 + 1] = (0.5 - y / c.height) * tall;
        pos[i * 3 + 2] = (rnd() - 0.5) * 0.16;
        i++;
      }
      if (i < COUNT) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[6]);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      if (still.matches) draw(0);
    };
    img.src = mark;
  }

  let raf = 0;
  const loop = (now) => {
    draw(now);
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    cancelAnimationFrame(raf);
    if (still.matches || document.hidden) draw(0);
    else raf = requestAnimationFrame(loop);
  };

  addEventListener('resize', resize);
  addEventListener('scroll', locate, { passive: true });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    want.mx = (e.clientX / innerWidth) * 2 - 1;
    want.my = 1 - (e.clientY / innerHeight) * 2;
    want.rx = want.mx * 0.35;
    want.ry = -want.my * 0.2;
  });
  document.addEventListener('visibilitychange', start);
  calm.addEventListener('change', start);

  resize();
  cur.from = cur.to = want.shape;
  cur.ox = want.ox;
  cur.oy = want.oy;
  start();
})();
