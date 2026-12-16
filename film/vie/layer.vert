#version 330
out vec2 uv;
out vec2 pos;
uniform vec2 screen, centre, dims;
uniform float rot;
void main(){
    uv=vec2(gl_VertexID&1,gl_VertexID>>1);
    vec2 v=(uv-.5)*dims;
    pos=centre+mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*v;
    gl_Position=vec4(pos/screen*2.-1.,0.,1.);
}
