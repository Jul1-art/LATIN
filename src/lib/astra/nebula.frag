#version 300 es
precision highp float;
// The cloud atlas is also a continuous, tileable flow field. Two depths of
// the same nebula move in different currents. The foreground stars and HUD
// never pass through the distortion.
in vec2 local;
out vec4 frag;
uniform sampler2D sky;
uniform sampler2D flow;
uniform vec4 frame;  // cropped UV scale, horizontal and vertical parallax
uniform vec4 wind;   // slow drift of the field and the foreground dust
uniform vec4 light;  // moving illumination, warp, transition
uniform vec3 tint;
uniform vec3 nextTint;
uniform float mirror;
uniform float aperture; // width of a pixel in the cover's circular sky, 0 in flight
uniform vec4 camera;    // roll and zoom, then the gaze in screen coordinates

vec3 clouds(vec2 uv, vec3 palette, float energy) {
  vec3 gas = texture(sky, uv).rgb;
  // Keep the hot cores white while colouring the cooler dust lanes.
  float shade = max(0.,gas.b - gas.r);
  return max(vec3(0.), gas + shade * palette) * energy;
}
void main() {
  vec2 pos = local * vec2(.5,-.5);
  float radius = length(local);
  if(aperture > 0. && radius > 1.) discard;
  vec2 coord = pos * frame.xy;
  // Move the camera in the texture's aspect ratio. A close eddy shears
  // across the broader current so the gas moves even as the camera turns.
  vec2 rotated = mat2(camera.x, camera.y*1.6, -camera.y/1.6, camera.x) * coord;
  vec2 field = textureLod(flow,vec2(.46,.52)+coord*vec2(.62,.79)+wind.xy,6.1).rg - .5;
  vec2 curl = textureLod(flow,vec2(.35,.46)-coord*vec2(1.24,.8)+wind.xy*vec2(-.91,.6)+field*.089,5.35).gr - .5;
  vec2 drift = field * vec2(.077,.086) + curl*.024 + wind.zw;
  vec2 uv = .5 + rotated + frame.zw + drift + camera.zw * frame.xy * .032;
  // Reflect the overscan at the very edge of a warp instead of dragging a
  // border texel out across the screen.
  uv = 1. - abs(1. - abs(uv));
  vec2 old = vec2(1.-uv.x,uv.y);
  if(mirror > .5) { vec2 temp=old; old=uv; uv=temp; }
  float front = smoothstep(-.25,.35,field.g - .6*field.r + .47*curl.x);
  float pulse = 1. - smoothstep(.015,.34,distance(coord,light.xy));
  float energy = .65 + .23*front + .41*pulse + light.z*.19;
  vec3 col = clouds(uv,nextTint,energy);
  if(light.w<1.) {
    float blend = smoothstep(.0,1.,light.w + .28 * (front-.5) * (1.-abs(2.*light.w-1.)));
    col = mix(clouds(old,tint,energy),col,blend);
    col += vec3(.04,.068,.13)*front*(4.*blend*(1.-blend));
  }
  // An independent translucent wisp, most visible along the margins.
  vec2 veil = vec2(.53,.54)-coord*.67-wind.zw*1.7-curl*.075-camera.zw*.043;
  float thread = max(0.,textureLod(sky,veil,1.75).b-.09);
  col += (vec3(.062,.14,.27)+mix(tint,nextTint,light.w)*.14) * thread * (.32+.98*front);
  float edge = smoothstep(.20,.78,length(pos));
  float bars = smoothstep(.25,.53,abs(pos.y));
  col = mix(col,vec3(.009,.019,.056),.09+.24*edge+.47*bars);
  float alpha = 1.;
  if(aperture > 0.) {
    alpha = 1.-smoothstep(1.-aperture*1.5,1.,radius);
    col *= 1.38;
  }
  frag=vec4(col,1.)*alpha;
}
