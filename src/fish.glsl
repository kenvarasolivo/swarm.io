varying vec2 coord;
varying vec3 tint;
varying vec4 swim;
varying vec4 gene;
void main(){
  float phase=swim.x, bend=swim.y, speed=swim.z, glow=swim.w;
  float x=-coord.x, w=max(x,0.);
  
  float wave=(.026+.088*w)*sin(phase-w*2.85)*smoothstep(-.4,1.4,w);
  float y=coord.y-wave-bend*w*w*.12;
  float a=abs(y);
  float aa=clamp(fwidth(y)*.59,.012,.16);
  float fade=1.-smoothstep(1.7,3.8,w);
  // Pear-shaped mantle with transparent rim and a bright teardrop centre.
  float body=length(vec2((x-.14)*1.48,y*(3.28+1.85*w)));
  float core=length(vec2((x+.035)*2.65,y*(5.6+2.7*w)));
  float edge=1.-smoothstep(1.-aa*3.,1.+aa*3.,body);
  float halo=exp(-2.8*length(vec2(x*.74,y)));
  float spine=exp(-a*(14.+w*3.))*smoothstep(-.12,.28,x)*exp(-w*.88);
  float finPos=.14+.25*sin(2.85*(x-.06))+.048*cos(phase);
  float fins=smoothstep(.0,.4,x)*(1.-smoothstep(.49,1.07,x))*
    (1.-smoothstep(.0,.12+aa,abs(a-finPos)));
  float split=.044+.132*sin(clamp((w-1.08)*3.1,0.,3.14159));
  float fluke=smoothstep(.78,1.54,w)*(1.-smoothstep(1.55,2.25+gene.w*.55,w));
  float silk=exp(-abs(a-split)*15.)*fluke;
  float trail=exp(-a*7.)*exp(-w*(1.08-gene.x*.38))*smoothstep(.12,.7,x);
  vec3 hot=mix(vec3(.85,1.,.98),vec3(1.,.68,.17),gene.z);
  vec3 hue=mix(tint,vec3(.74,.37,1.),gene.w*smoothstep(.32,1.47,x));
  vec3 light=hue*(halo*.33+edge*(.39+body*.085)+spine+fins*.52+silk*.61+trail*(.54+speed*.4))*fade;
  light+=hot*(exp(-core*core*1.34)*1.18+.13*edge+.23*spine);
  light+=hue*exp(-abs(body-1.)*8.)*.35;
  light+=hot*exp(-abs(y)*18.)*smoothstep(.15,.43,x)*exp(-x*1.5)*.64;
  light*=1.-.52*exp(-abs(x+.19)*16.-abs(a-.154)*27.);
  gl_FragColor=vec4(light*glow*(1.+gene.x*.13)*(1.-gene.y*.23),1.);
}