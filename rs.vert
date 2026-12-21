precision highp float;
attribute vec3 position,normal;
uniform vec3 angles;
uniform float zoom;
varying vec3 N,P;
mat2 turn(float a){float s=sin(a), c=cos(a);return mat2(c,s,-s,c);}
vec3 spin(vec3 v){
    v.zx=turn(angles.x)*v.zx;
    v.yz=turn(angles.y)*v.yz;
    v.xy=turn(angles.z)*v.xy;
    return v;
}
void main(){
    P=spin(position);
    N=spin(normal);
    float w=1.0-P.z*.127;
    gl_Position=vec4(P.xy*zoom,-P.z*.68,w);
}
