#version 300 es
precision highp float;

uniform sampler2D dies;
uniform vec3 pose;
uniform float sweep;
uniform float resolution;
in vec2 screen;
out vec4 color;

mat2 rotate(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

vec3 toCoin(vec3 p) {
  p.xy = rotate(-pose.z) * p.xy;
  p.yz = rotate(-pose.x) * p.yz;
  p.xz = rotate(-pose.y) * p.xz;
  return p;
}

vec3 toCamera(vec3 p) {
  p.xz = rotate(pose.y) * p.xz;
  p.yz = rotate(pose.x) * p.yz;
  p.xy = rotate(pose.z) * p.xy;
  return p;
}

float grain(vec2 v) {
  vec3 p = fract(v.xyx * vec3(.1031,.1030,.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x+p.y)*p.z) - .5;
}

// A split softbox, a black flag and a narrow moving strip reflected by the metal.
float studio(vec3 r, vec2 p) {
  float a = dot(r, normalize(vec3(.69, .45, .72)));
  float light = .10 + .53 * smoothstep(-.2, .52, r.y - .15 * r.x);
  light += 1.35 * smoothstep(.35, .94, dot(r, normalize(vec3(-.82, .55, .5))));
  light += 1.5 * smoothstep(.8, .97, a);
  light *= .38 + .62 * smoothstep(.03, .32, abs(r.x + .52 * r.y - .5));
  light += 1.5 * smoothstep(.66, .99, -r.y) + .94 * smoothstep(.7, .98, -r.x);
  float band = (r.x - .42 * r.y) + .51 * (p.x - .44 * p.y) - sweep;
  return light + 1.3 * exp(-9.0 * band * band) + 1.9 * exp(-90.0 * band * band);
}

void main() {
  // Intersect the ray with both caps and the milled edge of a solid cylinder.
  const float halfDepth = .077;
  vec3 eye = toCoin(vec3(0., 0., 5.4));
  vec3 ray = toCoin(vec3(screen * 1.072, -5.4));
  float a = max(dot(ray.xy, ray.xy), .000001);
  float b = dot(eye.xy, ray.xy);
  float delta = b*b - a*(dot(eye.xy,eye.xy) - 1.);
  if (delta < 0.) discard;
  float hit = (-b - sqrt(delta)) / a;
  float side = ray.z > 0. ? -1. : 1.;
  float cap = abs(ray.z) > .00001 ? (side * halfDepth - eye.z) / ray.z : -1.;
  vec3 p = eye + max(hit,cap) * ray;
  if (abs(p.z) > halfDepth + .0001 || dot(p.xy, p.xy) > 1.0001) discard;

  vec3 n;
  float polish, relief, occlusion;
  float speck = grain(floor(p.xy * 510.)) + grain(floor(p.xy * 229.)) * .5;
  vec2 radial = normalize(p.xy + .000001);
  if (cap >= hit) {
    // The two stamps share a height atlas. Reconstruct the bevel normals in local space.
    vec2 uv = (p.xy * vec2(side, -1.) + 1.) * vec2(.25, .5);
    if (side < 0.) uv.x += .5;
    float level = clamp(log2(1120. / resolution) - .56 - .38 * log2(.1 + abs(ray.z) / 5.4), 0., 3.);
    vec2 d = vec2(1. / 2560., 1. / 1280.) * (1.5 + .55 * level);
    float h = textureLod(dies, uv, level).r;
    float west = textureLod(dies, uv - vec2(d.x,0.), level).r;
    float east = textureLod(dies, uv + vec2(d.x,0.), level).r;
    float north = textureLod(dies, uv - vec2(0.,d.y), level).r;
    float south = textureLod(dies, uv + vec2(0.,d.y), level).r;
    vec2 slope = vec2((west - east)*side, south - north);
    vec2 worn = vec2(speck,grain(floor(p.yx * 398.))) * .075;
    float bevel = smoothstep(.967, 1., length(p.xy));
    n = normalize(vec3(slope * 3.7 + worn + radial * (bevel * 1.45 + .105), side));
    relief = smoothstep(.24, .79, h);
    occlusion = clamp(1. + 2.7 * (h - .25 * (west + east + north + south)), .38, 1.);
    polish = .53 + .44 * relief;
  } else {
    float groove = sin(atan(p.y,p.x)*154.);
    float lip = smoothstep(.046,halfDepth,abs(p.z));
    n = normalize(vec3(radial + vec2(-radial.y,radial.x) * groove * .62 * (1. - lip), sign(p.z) * lip));
    relief = .55 + .24 * groove;
    occlusion = .72 + .28 * lip;
    polish = .9;
  }
  n = toCamera(n);
  vec3 incident = normalize(vec3(screen * 1.072, -5.4));
  vec3 r = reflect(incident, n);
  float key = max(0.,dot(n,normalize(vec3(-.56,.74,.54))));
  float value = (.075 + .28 * key + .06 * speck + polish * studio(r, screen)) * occlusion;
  vec3 alloy = mix(vec3(.55,.38,.205),vec3(1.,.82,.53),relief);
  vec3 metal = alloy * value;
  metal += vec3(.31,.045,.012) * max(0.,-n.y) * .62;
  metal += vec3(.27,.20,.14) * pow(1. - max(0.,dot(-incident,n)),4.);
  // Compress the brightest reflections while keeping dark edges on the stamped type.
  vec3 mapped = 1. - exp(-1.45 * metal);
  color = vec4(pow(mapped,vec3(.74)), 1.);
}
