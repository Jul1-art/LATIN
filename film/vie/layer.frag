#version 330
in vec2 uv;
in vec2 pos;
out vec4 result;
uniform sampler2D img;
uniform sampler2D nextImg;
uniform vec4 color;
uniform vec4 grade; // exposure, contrast, saturation, duotone
uniform vec4 aperture; // centre xy, radius and edge feather in design units
uniform vec4 bounds; // clipping rectangle
uniform vec4 ramp; // gradient along canvas, start & end
uniform vec3 wipe; // start, feather, end (local layer coordinates)
uniform int mode; // 0 solid, 1 image, 2 stencil, 3 disc, 4 arc, 5 falloff, 6 knockout
uniform vec3 tones;
uniform vec4 windowRect;
uniform vec4 arc;
uniform vec2 dims;
uniform float texMix;
uniform float skew;
const float PI=3.14159265;
void main(){
    vec2 p=pos;
    if(p.x<bounds.x || p.y<bounds.y || p.x>bounds.z || p.y>bounds.w) discard;
    float a=color.a;
    if(aperture.z!=0.){
        float dist=distance(p,aperture.xy)-abs(aperture.z);
        a*=1.-smoothstep(-aperture.w,aperture.w,dist*sign(aperture.z));
    }
    if(ramp.xy!=vec2(0.)){
        float t=dot(ramp.xy,p);
        a*=smoothstep(ramp.z,ramp.w,t);
    }
    if(wipe.x>0. || wipe.z<1.){
        float x=uv.x + skew*(uv.y-.5);
        a*=smoothstep(wipe.x-wipe.y,wipe.x,x)*(1.-smoothstep(wipe.z,wipe.z+wipe.y,x));
    }
    if(a<=.001) discard;
    vec3 c=color.rgb;
    if(mode==1 || mode==2){
        vec4 pic=texture(img,uv);
        if(texMix>0.) pic=mix(pic,texture(nextImg,uv),texMix);
        a*=pic.a;
        if(mode==1){
            vec3 x=pic.rgb;
            float L=dot(x,vec3(.2126,.7152,.0722));
            x=mix(vec3(L),x,grade.z);
            x=(x-.42)*grade.y+.42;
            x*=grade.x;
            if(grade.w!=0.){
                float v=clamp(((L-.42)*grade.y+.42)*grade.x,0.,1.);
                if(grade.w<0.) v=1.-v;
                x=mix(tones,c,v);
            }else{
                x=x*c+tones*(1.-clamp(L,0.,1.));
            }
            c=x;
        } else a*=pic.r;
    }else if(mode==6){
        vec2 maskUV=(pos-windowRect.xy)/windowRect.zw+.5;
        float ink=texture(img,maskUV).r;
        if(max(abs(maskUV.x-.5),abs(maskUV.y-.5))<.5)a*=1.-ink;
    }else if(mode>=3){
        vec2 delta=(uv-.5)*dims;
        float d=length(delta);
        float aa=max(fwidth(d)*.62,.42);
        float rim=arc.x;
        a*=1.-smoothstep(rim-aa,rim+aa,d);
        if(arc.y>0.)a*=smoothstep(arc.y-aa,arc.y+aa,d);
        if(mode==4){
            float ang=mod(atan(delta.y,delta.x)-arc.z+2.*PI,2.*PI);
            if(ang>arc.w) discard;
        }
        if(mode==5)a*=1.-smoothstep(0.,rim,d);
    }
    result=vec4(c,a);
}
