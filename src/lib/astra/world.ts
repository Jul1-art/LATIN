import source from './world.frag?raw';
import nebula from './nebula.frag?raw';
import type { Point } from './flight';

// Relative to the original blue-violet atlas. Restrict colour shifts to the
// dust so bright stars retain their temperature through the crossfade.
const dustTints = [
  [0, 0.01, 0.035],
  [0.42, -0.095, -0.08],
  [0.05, 0.44, -0.37],
  [-0.28, 0.27, 0.04],
  [0.68, 0.25, -0.58],
  [0.86, -0.11, -0.41],
];

// Spherical albedo, illuminated crests and atmospheric scattering are specified
// separately so the same terrain can describe both ice worlds and hot planets.
const colors = [
  ['10224e', '1676be', 'abf6ff', '45aaff'],
  ['521936', 'ea6435', 'ffdfa0', 'ff753e'],
  ['29184c', '8851df', 'ffd4fd', 'bc78ff'],
  ['143b4d', '0da396', 'd6ffdf', '2effcf'],
  ['4b2c20', 'dc9538', 'fff8c9', 'ffaf4a'],
  ['2e2055', 'b4467c', 'ffd4bf', 'ff7cbd'],
  ['272948', '657394', 'cbd8ed', '6f89c4'],
];
const rgb = colors.map((list) =>
  list.map((hex) => new Float32Array([0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))),
);
const assets = import.meta.env.BASE_URL + 'assets/astra/';
const vertex = `#version 300 es
uniform float span;
out vec2 local;
void main() {
  vec2 vertex=vec2((gl_VertexID & 1)*2-1, (gl_VertexID >> 1)*2-1);
  local=vertex*span;
  gl_Position=vec4(vertex,0.,1.);
}`;
const cached = new Map<string, HTMLImageElement>();
function load(file: string) {
  let image = cached.get(file);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.src = assets + file + '.webp';
    cached.set(file, image);
  }
  return image;
}

interface Pipeline {
  program: WebGLProgram;
  uniform: Record<string, WebGLUniformLocation | null>;
}
interface WorldGraphics extends Pipeline {
  context: WebGL2RenderingContext;
  maps: WebGLTexture[];
  sky?: Pipeline;
}
function create(canvas: HTMLCanvasElement): WorldGraphics | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  const surface = compile(gl, source, ['span', 'pose', 'material', 'night', 'ocean', 'ice', 'air', 'print']);
  if (!surface) return null;
  gl.useProgram(surface.program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return { context: gl, ...surface, maps: [] };
}
function compile(gl: WebGL2RenderingContext, fragment: string, names: string[]) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (import.meta.env.DEV)
      console.warn(
        'Ad Astra',
        gl.getProgramInfoLog(program),
        gl.getAttachedShaders(program)?.map((shader) => gl.getShaderInfoLog(shader)),
      );
    gl.deleteProgram(program);
    return null;
  }
  const uniform: Pipeline['uniform'] = {};
  for (const name of names) uniform[name] = gl.getUniformLocation(program, name);
  return { program, uniform };
}

// WebGL paints the sky once, then the planets in their bounding squares.
// Canvas handles the moving particles, indicators and comet trails.
export class Worlds {
  private canvas: HTMLCanvasElement;
  private gpu: WorldGraphics | null = null;
  private quality = 1;
  private request: () => void;
  private disposed = false;
  private withSky = false;
  private print = false;
  private ctx: CanvasRenderingContext2D;
  private lost = (event: Event) => {
    event.preventDefault();
    this.gpu = null;
    this.canvas.style.visibility = 'hidden';
    delete this.canvas.dataset.sky;
    this.request();
  };
  private restored = () => {
    this.initialize();
    this.request();
  };

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, request: () => void) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.request = request;
    canvas.addEventListener('webglcontextlost', this.lost);
    canvas.addEventListener('webglcontextrestored', this.restored);
    this.initialize();
  }
  private initialize() {
    const gpu = (this.gpu = create(this.canvas));
    if (!gpu) return;
    this.canvas.style.visibility = '';
    this.upload(gpu, 0, 'clouds');
    this.upload(gpu, 1, 'strata');
    if (this.withSky) this.enableSky(this.print);
  }
  private upload(gpu: WorldGraphics, i: number, file: string) {
    const gl = gpu.context;
    const image = load(file);
    image
      .decode()
      .then(() => {
        if (this.disposed || gpu !== this.gpu) return;
        const map = gl.createTexture();
        if (!map) return;
        gl.bindTexture(gl.TEXTURE_2D, map);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, file === 'nebula' ? gl.CLAMP_TO_EDGE : gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gpu.maps[i] = map;
        this.request();
      })
      .catch(() => {
        if (cached.get(file) === image) cached.delete(file);
      });
  }
  // The magazine shares the same sky as the flight, through a round window.
  enableSky(print = false) {
    this.withSky = true;
    this.print = print;
    const gpu = this.gpu;
    if (!gpu || gpu.sky) return;
    const pipeline = compile(gpu.context, nebula, [
      'span',
      'flow',
      'frame',
      'wind',
      'light',
      'mirror',
      'tint',
      'nextTint',
      'aperture',
      'camera',
    ]);
    if (!pipeline) return;
    gpu.sky = pipeline;
    this.upload(gpu, 2, 'nebula');
  }
  background(
    time: number,
    travel: number,
    vertical: boolean,
    jump: number,
    chapter: number,
    transition: number,
    eye: Point,
    window?: Point & { radius: number },
  ) {
    const gpu = this.gpu;
    if (!gpu?.sky || !gpu.maps[0] || !gpu.maps[2]) return;
    if (!this.canvas.dataset.sky) this.canvas.dataset.sky = 'active';
    const gl = gpu.context,
      { program, uniform: u } = gpu.sky;
    const d = window ? Math.round(2 * window.radius * this.quality) : 0;
    const w = d || this.canvas.width,
      h = d || this.canvas.height;
    const aspect = w / (1.6 * h);
    const slide = 0.031 * Math.sin(travel * 0.00073);
    const roll = 0.063 * Math.sin(time * 0.24) + 0.024 * eye.x;
    const zoom = 1 + 0.034 * Math.sin(time * 0.42) + jump * 0.09;
    if (window) {
      gl.viewport(
        Math.round(window.x * this.quality - d / 2),
        this.canvas.height - Math.round(window.y * this.quality + d / 2),
        d,
        d,
      );
    } else gl.viewport(0, 0, w, h);
    gl.useProgram(program);
    gl.disable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, gpu.maps[2]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gpu.maps[0]);
    gl.uniform1i(u.flow, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(u.span, 1);
    gl.uniform1f(u.aperture, d ? 2 / d : 0);
    gl.uniform4f(u.camera, Math.cos(roll) * zoom, Math.sin(roll) * zoom, eye.x, eye.y);
    gl.uniform4f(
      u.frame,
      0.816 * Math.min(1, aspect),
      0.816 * Math.min(1, 1 / aspect),
      vertical ? 0 : slide,
      vertical ? -slide : 0,
    );
    gl.uniform4f(
      u.wind,
      time * 0.036,
      0.107 * Math.sin(0.37 * time),
      0.063 * Math.sin(time * 0.33) + 0.012 * Math.sin(time * 0.76),
      0.043 * Math.cos(time * 0.45) - 0.008 * Math.sin(time * 0.79),
    );
    gl.uniform4f(
      u.light,
      0.31 * Math.cos(0.67 * time),
      -0.16 * Math.cos(0.67 * time) + 0.09 * Math.sin(0.97 * time),
      jump,
      transition,
    );
    gl.uniform3fv(u.tint, dustTints[Math.max(0, chapter - 1)]);
    gl.uniform3fv(u.nextTint, dustTints[chapter]);
    gl.uniform1f(u.mirror, chapter % 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
    gl.useProgram(gpu.program);
  }
  resize(width: number, height: number, quality: number) {
    this.quality = quality;
    this.canvas.width = Math.round(width * quality);
    this.canvas.height = Math.round(height * quality);
  }
  clear() {
    const gl = this.gpu?.context;
    if (gl) gl.clear(gl.COLOR_BUFFER_BIT);
  }
  draw(
    x: number,
    y: number,
    radius: number,
    type: number,
    tilt: number,
    spin: number,
    rings = 0,
    hole = false,
    alpha = 1,
    pitch = 0.29,
    luminous = false,
  ) {
    const gpu = this.gpu,
      rocky = !hole && (type === 1 || type === 3 || type === 5 || type === 6);
    const map = gpu?.maps[rocky ? 1 : 0];
    if (!gpu || !map) {
      this.fallback(x, y, radius, type, tilt, rings, hole, alpha, luminous);
      return;
    }
    // The effects canvas sits above WebGL. Mask out the distant stars and
    // meteors under each globe before drawing the player's trail and HUD.
    if (this.withSky) {
      const c = this.ctx;
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.globalAlpha = alpha;
      c.fillStyle = '#000';
      c.beginPath();
      c.arc(x, y, radius * (hole ? 0.68 : 1), 0, 2 * Math.PI);
      c.fill();
      c.restore();
    }
    const { context: gl, uniform: u } = gpu;
    const [night, ocean, ice, air] = rgb[type];
    const r = radius * this.quality,
      span = Math.max(1.82, rings + 0.16);
    const half = Math.ceil(span * r);
    gl.viewport(
      Math.round(x * this.quality) - half,
      this.canvas.height - Math.round(y * this.quality) - half,
      half * 2,
      half * 2,
    );
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.uniform1f(u.span, half / r);
    gl.uniform4f(u.pose, spin, tilt, pitch, r);
    gl.uniform4f(u.material, rings, rocky ? 1 : 0, luminous ? 2 : hole ? 1 : 0, alpha);
    gl.uniform1f(u.print, this.print ? 1 : 0);
    gl.uniform3fv(u.night, night);
    gl.uniform3fv(u.ocean, ocean);
    gl.uniform3fv(u.ice, ice);
    gl.uniform3fv(u.air, air);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private fallback(
    x: number,
    y: number,
    r: number,
    type: number,
    tilt: number,
    rings: number,
    hole: boolean,
    alpha: number,
    luminous: boolean,
  ) {
    const c = this.ctx,
      palette = this.print
        ? ['101328', '6477a1', 'f8f7f0', 'abc6ff']
        : luminous
          ? ['ff9c23', 'ffdb55', 'fffcbb', 'ffab28']
          : colors[type];
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.globalAlpha = alpha;
    const ring = (a: number, b: number) => {
      c.lineWidth = r * 0.32;
      c.strokeStyle = '#' + palette[2] + 'b0';
      c.beginPath();
      c.ellipse(0, 0, r * (rings || 1.58) * 0.87, r * 0.47, 0, a, b);
      c.stroke();
    };
    if (rings || hole) ring(Math.PI, Math.PI * 2);
    c.shadowColor = '#' + palette[3];
    c.shadowBlur = Math.min(26, r * 0.3);
    const grad = c.createRadialGradient(-r * 0.49, -r * 0.63, 0, 0, 0, r * 1.08);
    for (const [pos, col] of [
      [0, palette[2]],
      [0.42, palette[1]],
      [0.87, palette[0]],
      [1, luminous ? 'ffdf7c' : '030617'],
    ] as const)
      grad.addColorStop(pos, '#' + col);
    c.fillStyle = hole ? '#050218' : grad;
    c.beginPath();
    c.arc(0, 0, r * (hole ? 0.65 : 1), 0, Math.PI * 2);
    c.fill();
    c.lineWidth = hole ? 3 : 1;
    c.strokeStyle = hole ? '#ffaf66' : '#' + palette[3];
    c.stroke();
    if (rings || hole) ring(0, Math.PI);
    c.restore();
  }
  dispose() {
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.canvas.removeEventListener('webglcontextrestored', this.restored);
    if (!this.gpu) return;
    const { context: gl, maps, program } = this.gpu;
    maps.forEach((map) => gl.deleteTexture(map));
    if (this.gpu.sky) gl.deleteProgram(this.gpu.sky.program);
    delete this.canvas.dataset.sky;
    gl.deleteProgram(program);
    this.gpu = null;
    // Wait for React's strict-mode mount/cleanup cycle. A detached canvas can
    // release its WebGL slot immediately, even after many runs in the same tab.
    queueMicrotask(() => {
      if (!this.canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
    });
  }
}
