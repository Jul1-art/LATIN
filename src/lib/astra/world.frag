#version 300 es
precision highp float;

// Each draw integrates an orthographic ray through one small planetary system.
// Coordinates are in planet radii. +Z points at the camera, +Y points up.
in vec2 local;
out vec4 frag;
uniform sampler2D surface;
uniform vec4 pose;       // rotation, roll, inclination, radius in pixels
uniform vec4 material;   // ring extent, rocky, black hole, opacity
uniform vec3 night;
uniform vec3 ocean;
uniform vec3 ice;
uniform vec3 air;
uniform float print;
const float PI=3.14159265359;
mat2 rot(float a) { float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
float sq(float x) { return x*x; }
float band(float x,float a,float b,float f) { return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x)); }
float grain(vec2 p) {
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec4 hole(vec2 p,float px) {
  float t=pose.x*6.;
  float r=length(p), a=atan(p.y,p.x);
  vec3 purple=vec3(.56,.16,1.0), hot=vec3(1.,.50,.12);
  // Direct image of the disk, and lensed images above and below the horizon.
  float bend=exp(-sq(p.x*.84));
  float upper=p.y-.87*bend;
  float lower=p.y+.76*bend;
  float direct=length(vec2(p.x,p.y*5.25));
  float arc=length(vec2(p.x,upper*4.25));
  float ring=length(vec2(p.x,lower*6.));
  float turbulence=texture(surface,vec2(fract(a/(2.*PI)+.5-t*.17),r*.48+.09*sin(a*2.-t))).r;
  float flow=.82+.22*sin(86.*r+4.*a-t*4.)+.14*sin(55.*r-a*3.+t*9.);
  float disk=(exp(-4.*sq(direct-.94))*.95+exp(-7.*sq(arc-.7))*.87+exp(-6.*sq(ring-.74))*.45);
  disk*=flow*(.63+.8*turbulence)*(1.-smoothstep(1.25,1.75,abs(p.x)));
  float edge=smoothstep(.59-px,.62+px,r);
  float line=exp(-abs(r-.62)*28.);
  disk*=max(edge,(1.-smoothstep(.05,.18,abs(p.y)))*.52);
  vec3 col=purple*exp(-r*1.78)*1.25+mix(hot,purple,smoothstep(.7,1.45,r))*(disk*1.37+line*.89);
  col+=vec3(1.,.8,.4)*(sq(disk)*.75+line*.72);
  col=mix(vec3(.004,.002,.014),col,max(edge,min(1.,disk*1.45)));
  float alpha=max(1.-smoothstep(.7,1.3,r),min(1.,disk*1.8+.65*exp(-1.6*r)));
  return vec4(col,alpha);
}

// The last destination lights itself. Give its photosphere independent
// currents, and let streamers fall off smoothly before the sprite boundary.
vec4 sun(vec2 p, float px) {
  float r=length(p), z=sqrt(max(0.,1.-r*r));
  float t=pose.x, a=atan(p.y,p.x)/(2.*PI);
  vec2 uv=vec2(atan(p.x,z)/(2.*PI)+t,.5-asin(clamp(p.y,-1.,1.))/PI);
  vec3 terrain=texture(surface,uv).rgb;
  float hot=texture(surface,vec2(uv.x*2.-t*2.5,uv.y*.81+.23*terrain.g)).r;
  float grain=terrain.r*.52+terrain.b*.26+hot*.42;
  vec3 core=mix(vec3(.98,.17,.04),vec3(1.,.77,.2),smoothstep(.27,.81,grain));
  core+=vec3(.23,.52,.7)*(smoothstep(.63,.96,grain)*.89+.48*z);
  core+=vec3(.5,.71,.6)*pow(1.-z,2.7);
  float outside=max(0.,r-1.);
  float flare=texture(surface,vec2(a*2.+.24*t,.36+.27*outside)).r;
  float corona=exp(-outside*(14.-9.*flare))*(.42+.41*flare)+exp(-outside*38.)*.78;
  corona*=1.-smoothstep(1.42,1.78,r);
  float disk=1.-smoothstep(1.-px,1.+px,r);
  return mix(vec4(vec3(1.,.47,.09)*corona,min(1.,corona*.82)),vec4(core,1.),disk);
}
void main() {
  float r=length(local), px=1./pose.w;
  vec2 q=rot(pose.y)*local;
  if(material.z>1.5) { frag=sun(q,px)*material.w; return; }
  if(material.z>.5) { frag=hole(q,px)*material.w; return; }
  if(r>max(1.78,material.x+.14)) discard;
  float z=sqrt(max(0.,1.-r*r));
  vec3 n=vec3(local,z);
  vec3 light=normalize(vec3(-.87,.64,.265));
  vec3 l=vec3(rot(pose.y)*light.xy,light.z);
  float si=sin(pose.z),co=cos(pose.z);
  vec3 axis=vec3(0.,co,si);
  vec3 ray=vec3(q,-q.y*co/si);
  float rr=length(ray);
  float ndl=dot(n,light);
  float facing=clamp(ndl+.23,0.,1.);
  float halo=exp(-max(0.,r-1.)*9.2)*(.075+.23*facing)+exp(-abs(r-1.)*79.)*(.23+.86*facing);
  halo+=.042*exp(-max(0.,r-1.)*3.8);
  vec4 outp=vec4(air*halo,halo*.68);
  if(r<1.+px*1.6) {
    vec3 globe=vec3(q.x,dot(axis,vec3(q,z)),co*z-si*q.y);
    vec2 uv=vec2(atan(globe.x,globe.z)/(2.*PI)+.5+pose.x, .5-asin(clamp(globe.y,-1.,1.))/PI);
    vec3 map=texture(surface,uv).rgb;
    float sun=smoothstep(-.16,.48,ndl);
    float terminator=smoothstep(-.38,.44,ndl);
    float rim=pow(max(0.,1.-z),2.65);
    float shadow=1.;
    if(material.x>0.) {
      float t=-globe.y/dot(axis,l);
      float hit=length(vec3(q,z)+l*t);
      if(t>0.) shadow-=.47*band(hit,1.21,material.x,.046)*(.76+.22*sin(hit*51.));
    }
    vec3 color;
    if(material.y<.5) {
      float v=map.r*.91+map.g*.20+map.b*.14-.12;
      color=mix(night*.77,ocean,smoothstep(.075,.59,v));
      color=mix(color,ice,smoothstep(.49,.945,v)*.97);
      color+=vec3((map.g-.51)*.19+(map.b-.44)*.07);
      color+=.10*ice*smoothstep(.66,.83,map.g);
    } else {
      float v=map.r;
      color=mix(night*1.6,ocean,smoothstep(.10,.49,v));
      color=mix(color,ice,smoothstep(.38,.86,v));
      color+=vec3(.23*(map.b-.44));
      color=mix(color,ice*1.14,map.g*.69);
      float glint=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),21.);
      color+=vec3(glint*.55)*(1.-smoothstep(.27,.51,v))*(1.-map.g);
    }
    float ambient=.05+.09*terminator;
    color=max(vec3(.01),color)*(ambient+shadow*(.9*sqrt(max(ndl,0.))+.19*sun));
    color+=night*(.37+.20*pow(1.-z,1.5));
    color+=air*(.12*pow(1.-z,1.6)+.13*facing*pow(1.-z,1.4));
    color+=mix(air,vec3(.89,1.,1.),facing)*rim*(.3+1.24*facing);
    color+=air*exp(-sq((1.-r)*64.))*(.095+.33*facing);
    color+=vec3(.16,.055,.24)*pow(1.-z,1.6)*(1.-sun);
    color+=vec3((grain(gl_FragCoord.xy)-.5)*.009);
    outp=mix(outp,vec4(color,1.),1.-smoothstep(1.-px*.9,1.+px*.9,r));
  }
  if(material.x>0. && rr>=1.11 && rr<=material.x+.06 && (r>1. || ray.z>z)) {
    float u=(rr-1.12)/(material.x-1.12);
    float edge=px/(material.x-1.12);
    float area=band(u,.035,.985,max(.006,edge*2.));
    float filaments=.52+.17*sin(u*164.)+.12*sin(u*475.)+.105*sin(u*66.+1.4)+.16*sin(u*321.);
    float lines=mix(.48,filaments,smoothstep(40.,230.,pose.w));
    float width=max(.002,edge*1.5);
    float alpha=area*(.26+.42*lines+.21*band(u,.21,.66,.025)+.14*band(u,.72,.86,.024));
    alpha*=1.-.82*band(u,.658,.709,width);
    alpha*=1.-.68*band(u,.865,.885,width);
    alpha*=.48+.52*smoothstep(.045,.26,u);
    float lit=mix(.19,1.,smoothstep(.90,1.035,length(cross(ray,l)))+step(0.,dot(ray,l))*(1.-smoothstep(.90,1.035,length(cross(ray,l)))));
    vec3 ring=mix(air,vec3(1.,.91,.81),.55+.23*sin(u*10.))*(.68+.55*lines);
    ring+=ice*(.22*band(u,.51,.66,width)+.29*band(u,.76,.78,width));
    ring*=lit*(1.05-.16*ray.x);
    // Hold the fine outer bands against the light paper at the sides.
    if (print > .5) ring *= 1. - .36*smoothstep(1.18,1.7,r);
    outp=vec4(mix(outp.rgb,ring,alpha),outp.a+alpha*(1.-outp.a));
  }
  if (print > .5) {
    // Keep a trace of blue in the shadow and the outer atmosphere of the print.
    float value = dot(outp.rgb,vec3(.22,.71,.07));
    vec3 paper = vec3(1.,.99,.96) * value;
    outp.rgb = mix(paper, outp.rgb, .24 + .18*smoothstep(.93,1.04,r));
  }
  frag=outp*material.w;
}
