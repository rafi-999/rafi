precision highp float;
varying vec3 N,P;
float gauss(float d, float r){d/=r;return exp(-d*d);}
float ramp(float a,float b,float v){return smoothstep(a,b,v);}
void main(){
    vec3 V=normalize(vec3(-P.xy*.127,1.-P.z*.127));
    vec3 n=normalize(N);
    vec3 R=reflect(-V,n);
    float f=max(0.,1.-abs(dot(n,V)));
    float x=R.x,y=R.y,z=R.z;
    float t=y+.29*x+.12*z+.18*sin(3.2*x+1.6*P.y)+.17*P.x-.07;
    float m=.08+.12*(.5+.5*x)+.16*gauss(t,.65);
    m+=.81*ramp(.01,.08,t)*(1.-ramp(.12,.68,t));
    m+=.66*ramp(.69,.98,t);
    m+=.67*gauss(t+.59,.17);
    m-=.2*gauss(t+.24,.16);
    m+=.6*gauss(t+.9,.055);
    m+=.4*gauss(t-.39,.025);
    m+=.17*gauss(t-.435,.008);
    float card=x+.33*y+.19*z+.12*P.y;
    m=mix(m,.045,.83*ramp(.08,.12,card)*(1.-ramp(.13,.32,card)));
    m+=.54*gauss(card-.05,.025);
    m+=.81*gauss(card+.75,.082);
    m+=.8*gauss(card-.91,.028);
    m+=.54*gauss(z-.03,.06);
    m+=.6*pow(f,3.)+.4*pow(f,12.);
    m=max((m-.07)*1.07,.015);
    vec3 metal=vec3(.94,.96,1.02)*m;
    float violet=gauss(t+.46,.24)*(.65+.45*R.x)+.65*gauss(card-.64,.18)+.55*gauss(t-.7,.23)*(.5-.5*R.x);
    metal=mix(metal,metal*vec3(.81,.65,1.08)+vec3(.13,.07,.34),min(violet,1.0));
    metal+=vec3(.16,.1,.32)*gauss(t+.45,.042);
    metal+=vec3(.14,.08,.25)*f;
    gl_FragColor=vec4(metal,1.);
}
