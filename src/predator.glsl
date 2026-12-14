varying vec2 vUv;
uniform float time,rise,charge;
void main(){
  vec2 p=vec2((.72-vUv.x)*4.6,(vUv.y-.5)*3.6);
  float x=p.x,t=time*2.3;
  p.y-=sin(t-x*2.8)*(.026+max(0.,x)*max(0.,x)*.053);
  float y=abs(p.y);
  float h=length(vec2((x-.07)*1.04,p.y*(1.33+max(0.,x)*.73)))-.645;
  float tail=max(y-.16*exp(-x*1.1),max(.4-x,x-3.1));
  float fin=abs(x-(-.28+y*y*.57+.11*sin(t+y*3.)))-max(0.,.59*(1.-pow(y/1.53,.81)));
  fin=max(fin,y-1.53);
  float horn=max(abs(y-.27+.12*sin(x*6.))-.075,max(x+.32,-.89-x));
  float shape=min(min(h,tail),min(fin,horn));
  float shadow=exp(-max(0.,shape)*3.5);
  float mask=1.-smoothstep(-.008,.009,shape);
  float ribs=sin(y*45.+sin(x*14.)+x*11.);
  vec3 c=vec3(.004,.012,.04)+vec3(.019,.032,.066)*(ribs*.11+.9)*exp(-y*1.9);
  c+=vec3(.04,.215,.21)*exp(-abs(shape)*42.);
  float dots=length(vec2(fract(8.*y)-.5,(x+.26-y*y*.56-.11*sin(t+y*3.))*6.));
  float lights=(1.-smoothstep(.03,.24,dots))*smoothstep(.3,.55,y);
  vec3 flame=mix(vec3(.22,.91,.94),vec3(1.,.16,.19),charge);
  c+=flame*(lights*.72+exp(-abs(y-.15*exp(-x*1.2))*100.)*.44*smoothstep(.1,.8,x));
  float eye=length(vec2((x+.435)*.68,y-.222+.36*(x+.435)));
  c+=vec3(1.,.13,.14)*(exp(-eye*22.)+1.-smoothstep(.014,.034,eye));
  gl_FragColor=vec4(c*rise, shadow*.33+mask*(.15+.52*rise));
}