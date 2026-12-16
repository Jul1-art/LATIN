#version 330
uniform sampler2D frame;
uniform float grain, fade, focus;
uniform vec2 centre;
uniform vec2 size;
in vec2 uv;
out vec4 result;
float noise(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
}
void main(){
    vec3 c=texture(frame,uv).rgb;
    if(abs(focus)>.00001){
       vec2 v=focus*(uv-centre);
       for(int j=1;j<=12;j++) c+=texture(frame,clamp(uv-v*(float(j)/12.),0.,1.)).rgb;
       c/=13.;
    }
    vec2 px=uv*size;
    float n=noise(floor(px*.5))*.65+noise(floor(px))*.35-.5;
    c+=vec3(n*grain);
    result=vec4(c*fade,1.);
}
