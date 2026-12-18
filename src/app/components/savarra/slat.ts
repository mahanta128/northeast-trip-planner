/**
 * Slat renderer: redraws images as rows of vertical bars whose width follows
 * brightness (dark → wide bar, bright → thin bar). Ported in spirit from the
 * MotionSites "Savarra" design, trimmed to still images and canvases.
 *
 * The canvas is transparent: only the bars are painted, so the section's CSS
 * background shows through. Levels (blackPoint/whitePoint) are live: tween a
 * layer's `levels` object with GSAP and the next frame picks it up.
 */

export interface Levels {
  blackPoint: number;
  whitePoint: number;
  gamma?: number;
  threshold?: number;
}

export interface SlatLayer {
  /** An image URL, or a canvas already drawn (used for the wordmark and band). */
  src: string | HTMLCanvasElement;
  /** [x, y, width, height] as fractions of the canvas, from the top left. */
  rect: [number, number, number, number];
  /** If set, height follows width with this aspect ratio (w / h) instead of rect[3]. */
  aspect?: number;
  grid?: [number, number];
  levels: Levels;
  /** Bar colour, e.g. "#245438". */
  fill: string;
  fillOpacity?: number;
  flipX?: boolean;
  /** Pixels darker than this (0–1) are treated as empty. */
  cut?: number;
  /** Fade bars out toward the bottom of the layer over this fraction of its height. */
  fade?: number;
  /** Fade bars out toward the left and right edges over this fraction of its width. */
  fadeX?: number;
  /** Over this bottom fraction of the layer, bars widen until they are solid. */
  solid?: number;
  /** Bar width range, in cells. */
  minWidth?: number;
  maxWidth?: number;
  /** Moves the layer, in fractions of the canvas; tween these with GSAP. */
  offset?: { x: number; y: number };
}

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
uniform sampler2D u_tex;
uniform vec4 u_rect;      // x, y (GL px, bottom left), w, h
uniform vec2 u_grid;
uniform vec4 u_levels;    // black, white, gamma, threshold
uniform vec2 u_widths;    // min, max (cells)
uniform vec4 u_fill;
uniform float u_cut;
uniform float u_flipX;
uniform float u_fade;
uniform float u_fadeX;
uniform float u_solid;
uniform vec2 u_texel;

bool empty(vec4 t) {
  return t.a < 0.01 || (t.r < u_cut && t.g < u_cut && t.b < u_cut);
}

void main() {
  vec2 lc = (gl_FragCoord.xy - u_rect.xy) / u_rect.zw;
  if (lc.x < 0.0 || lc.y < 0.0 || lc.x > 1.0 || lc.y > 1.0) discard;

  vec2 ci = floor(lc * u_grid);
  vec2 cc = (ci + 0.5) / u_grid;
  vec2 uv = vec2(cc.x, 1.0 - cc.y);
  if (u_flipX > 0.5) uv.x = 1.0 - uv.x;

  vec4 t = texture2D(u_tex, uv);
  if (empty(t)) discard;
  // Erode ragged edges: every neighbour must be filled too.
  for (int dx = -1; dx <= 1; dx++) {
    for (int dy = -1; dy <= 1; dy++) {
      if (dx == 0 && dy == 0) continue;
      if (empty(texture2D(u_tex, uv + vec2(float(dx), float(dy)) * u_texel))) discard;
    }
  }

  vec3 rgb = pow(t.rgb, vec3(u_levels.z));
  rgb = clamp((rgb * 255.0 - u_levels.x) / (u_levels.y - u_levels.x), 0.0, 1.0);
  float br = (rgb.r + rgb.g + rgb.b) / 3.0;
  if (u_fade > 0.0) br = mix(br, 1.0, 1.0 - smoothstep(0.0, u_fade, lc.y));
  if (u_fadeX > 0.0) br = mix(br, 1.0, 1.0 - smoothstep(0.0, u_fadeX, min(lc.x, 1.0 - lc.x)));
  if (u_solid > 0.0) br = mix(br, -0.05, 1.0 - smoothstep(0.0, u_solid, lc.y));
  if (br > u_levels.w / 255.0) discard;

  float lw = (1.0 - br) * (u_widths.y - u_widths.x) + u_widths.x;
  float lx = fract(lc.x * u_grid.x);
  if (abs(lx - 0.5) >= lw * 0.5) discard;
  gl_FragColor = u_fill;
}`;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();
function loadImage(url: string) {
  let p = imageCache.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
    imageCache.set(url, p);
  }
  return p;
}

/** Draws the source down to (grid × 3) px by repeated halving, on black, so each cell reads one averaged tone. */
function averaged(src: CanvasImageSource & { width: number; height: number }, gx: number, gy: number) {
  const tw = gx * 3, th = gy * 3;
  let cur: CanvasImageSource = src;
  let w = (src as HTMLImageElement).naturalWidth || src.width;
  let h = (src as HTMLImageElement).naturalHeight || src.height;
  while (w / 2 > tw && h / 2 > th) {
    const c = document.createElement("canvas");
    c.width = Math.round(w / 2);
    c.height = Math.round(h / 2);
    const x = c.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(cur, 0, 0, c.width, c.height);
    cur = c; w = c.width; h = c.height;
  }
  const out = document.createElement("canvas");
  out.width = tw; out.height = th;
  const x = out.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, tw, th);
  x.imageSmoothingQuality = "high";
  x.drawImage(cur, 0, 0, tw, th);
  return out;
}

export function slatCanvas(canvas: HTMLCanvasElement, layers: SlatLayer[]) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return { destroy() {}, ready: Promise.resolve() };

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = {
    rect: U("u_rect"), grid: U("u_grid"), levels: U("u_levels"), widths: U("u_widths"),
    fill: U("u_fill"), cut: U("u_cut"), flipX: U("u_flipX"), fade: U("u_fade"), fadeX: U("u_fadeX"), solid: U("u_solid"), texel: U("u_texel"),
  };

  const textures: (WebGLTexture | null)[] = layers.map(() => null);
  const ready = Promise.all(
    layers.map(async (layer, i) => {
      const grid = layer.grid ?? [100, 100];
      const src = typeof layer.src === "string" ? await loadImage(layer.src).catch(() => null) : layer.src;
      if (!src) return;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, averaged(src, grid[0], grid[1]));
      textures[i] = tex;
    }),
  ).then(() => undefined);

  let W = 0, H = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = Math.max(1, Math.round(canvas.clientWidth * dpr));
    H = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const draw = () => {
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    layers.forEach((l, i) => {
      const tex = textures[i];
      if (!tex) return;
      const grid = l.grid ?? [100, 100];
      const [rx, ry, rw, rh0] = l.rect;
      const ox = l.offset?.x ?? 0, oy = l.offset?.y ?? 0;
      const rh = l.aspect ? (rw * W) / l.aspect / H : rh0;
      const x = (rx + ox) * W, w = rw * W, h = rh * H;
      const y = H - (ry + oy) * H - h;
      const lv = l.levels;
      const [r, g, b] = hexToRgb(l.fill);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform4f(u.rect, x, y, w, h);
      gl.uniform2f(u.grid, grid[0], grid[1]);
      const wp = Math.abs(lv.whitePoint - lv.blackPoint) < 0.5 ? lv.blackPoint + 0.5 : lv.whitePoint;
      gl.uniform4f(u.levels, lv.blackPoint, wp, lv.gamma ?? 1, lv.threshold ?? 255);
      gl.uniform2f(u.widths, l.minWidth ?? -0.02, l.maxWidth ?? 1.02);
      gl.uniform4f(u.fill, r, g, b, l.fillOpacity ?? 1);
      gl.uniform1f(u.cut, l.cut ?? 0.035);
      gl.uniform1f(u.flipX, l.flipX ? 1 : 0);
      gl.uniform1f(u.fade, l.fade ?? 0);
      gl.uniform1f(u.fadeX, l.fadeX ?? 0);
      gl.uniform1f(u.solid, l.solid ?? 0);
      gl.uniform2f(u.texel, 1 / (grid[0] * 3), 1 / (grid[1] * 3));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  };

  // Render only while near the viewport.
  let visible = false, raf = 0;
  const loop = () => { draw(); raf = visible ? requestAnimationFrame(loop) : 0; };
  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    },
    { rootMargin: "20% 0px 20% 0px" },
  );
  io.observe(canvas);
  ready.then(draw);

  return {
    ready,
    destroy() {
      visible = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      textures.forEach((t) => t && gl.deleteTexture(t));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** Seeded LCG (×16807 mod 2³¹−1), as in the reference. */
export function lcg(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** "RHINOTREK" drawn white on black, split into columns of random brightness with drips. */
export function wordmarkTexture(text: string, fontFamily: string, cols: number) {
  const W = 2400, H = 440;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, W, H);
  x.fillStyle = "#fff";
  x.font = `800 300px ${fontFamily}`;
  x.textBaseline = "alphabetic";
  const m = x.measureText(text);
  x.save();
  x.translate(W / 2, 352);
  x.scale((W * 0.98) / m.width, 1.08);
  x.fillText(text, -m.width / 2, 0);
  x.restore();

  const data = x.getImageData(0, 0, W, H);
  const rand = lcg(7);
  const cw = W / cols;
  const out = x.createImageData(W, H);
  for (let ci = 0; ci < cols; ci++) {
    const v = 0.7 + rand() * 0.2;
    const x0 = Math.floor(ci * cw), x1 = Math.floor((ci + 1) * cw);
    let top = H, bottom = -1;
    for (let px = x0; px < x1; px++) {
      for (let py = 0; py < H; py++) {
        if (data.data[(py * W + px) * 4] > 127) { top = Math.min(top, py); bottom = Math.max(bottom, py); }
      }
    }
    const dripUp = rand() * rand() * 60, dripDown = rand() * rand() * 90;
    const sx0 = x0 + (cw * 0.33), sx1 = x1 - (cw * 0.33);
    for (let px = x0; px < x1; px++) {
      for (let py = 0; py < H; py++) {
        const i = (py * W + px) * 4;
        let on = data.data[i] > 127;
        if (!on && bottom >= 0 && px >= sx0 && px <= sx1) {
          on = (py >= top - dripUp && py < top) || (py > bottom && py <= bottom + dripDown);
        }
        const val = on ? Math.round(v * 255) : 0;
        out.data[i] = out.data[i + 1] = out.data[i + 2] = val;
        out.data[i + 3] = 255;
      }
    }
  }
  x.putImageData(out, 0, 0);
  return c;
}

/** Per-column vertical gradient for the dark → light band between sections. */
export function bandTexture() {
  const W = 600, H = 200;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  const rand = lcg(11);
  for (let i = 0; i < W; i++) {
    const lift = 0.5 + 0.3 * Math.sin((i / W) * 2.2 * Math.PI + 1.3) + rand() * 0.12;
    const start = (0.6 - lift * 0.4) * H;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgb(4,4,4)");
    g.addColorStop(Math.max(0.01, Math.min(0.98, start / H)), "rgb(60,60,60)");
    g.addColorStop(1, "rgb(255,255,255)");
    x.fillStyle = g;
    x.fillRect(i, 0, 1, H);
  }
  return c;
}
