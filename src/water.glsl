uniform sampler2D field;
uniform vec2 center, span, school, velocity;
uniform float time, menu, quality, spin, wave, radius, aspect;
varying vec2 vUv;
float n(vec2 p){return texture2D(field,p/256.).x;}
float fbm(vec2 p){return n(p)*.54+n(p*2.18)*.28+n(p*4.3)*.13+n(p*8.6)*.05;}
float lightNet(vec2 p,float t){
  p+=vec2(n(p*.77+t*.15),n(p*.68-t*.2))*1.18;
  float v=n(p+vec2(.13*t,.0))+.39*n(p*1.93-t*.17);
  float g=abs(v-.69);
  return .37*exp(-g*10.)+.63*exp(-g*44.);
}
void main(){
  vec2 uv=vUv, z=uv-.5;
  float t=time, y=1.-uv.y;
  vec2 world=center+z*span*1.18;
  vec2 rel=z*span+center-school;
  float d=length(rel);
  vec2 p=world*.0024;
  float edge=length(world);
  vec2 wind=vec2(t*.06,-t*.04);
  vec3 col;
  float sun=1.;
  float haze=fbm(p*1.8+wind*.35);
  if(menu>.5){
    float side=smoothstep(.04,.79,uv.x);
    float source=exp(-pow(abs(uv.x-.56-y*.26)*2.,2.)-y*3.);
    col=mix(vec3(.006,.048,.095),vec3(.008,.193,.255),side*(.4+haze*.95));
    col+=vec3(.01,.39,.39)*source*(.72+haze*.65);
    col*=1.-smoothstep(.48,1.3,y)*.86;
    // Foreshortened wavelets on the luminous surface overhead.
    vec2 ceiling=vec2((uv.x-.54)*aspect,1.)/(y+.175);
    float ripples=fbm(ceiling*vec2(4.,3.)+wind);
    float windows=smoothstep(.41,.84,ripples+.13*n(ceiling*vec2(15.,10.)-wind));
    col+=vec3(.32,.68,.67)*windows*source*exp(-y*12.)*1.14;
    sun=.32+side*.83;
  }else{
    float region=edge+(fbm(p*.36)-.5)*530.;
    float abyss=smoothstep(2080.,3060.,region);
    float reef=smoothstep(830.,1530.,region)*(1.-abyss);
    sun=1.-abyss*.95;
    vec2 dir=rel/max(1.,d);
    float band=sin(d*.13-time*7.);
    float wake=exp(-length(rel+velocity*.33)/(radius+48.));
    p+=wake*(dir*band*wave*.058+vec2(dir.y,-dir.x)*spin*.18+velocity*.00018);
    float height=fbm(p*.77);
    float sand=smoothstep(.23,.77,height+(.3-haze)*.61);
    float dim=.47+.61*haze+.27*height;
    float ridges=sin(dot(world,vec2(.061,.098))+height*42.+n(p*4.)*2.);
    col=mix(vec3(.009,.10,.176),vec3(.035,.395,.426),sand)*dim;
    float sediment=quality>.5?n(world*.19)*.36+n(world*.59)*.64:.5;
    col+=vec3(.092,.156,.138)*sand*(.42+.36*ridges+.37*sediment)*height;
    col+=vec3(.018,.04,.034)*(sediment-.5)*sun;
    col*=1.-reef*.22;
    col=mix(col,vec3(.008,.023,.079)+vec3(.026,.013,.055)*haze,abyss);
    float caustic=lightNet(p*2.65,t);
    if(quality>.5)caustic*=.55+lightNet(p*3.86+17.,-t*.7);
    col+=vec3(.16,.42,.34)*caustic*(.125+.8*sand)*sun*dim;
    col+=vec3(.01,.1,.125)*sun*haze;
    col*=.82+.31*fbm(p*.48+wind*.43);
    col+=vec3(.0,.13,.16)*wake*(.15+wave*.38)*(band+1.);
    col+=vec3(.06,.18,.19)*exp(-abs(length(center+z*span)-3400.)*.03);
  }
  // Light through a moving slit in the surface, broadened by depth.
  float a=(uv.x-.54)/(1.+y*.76)-y*.23+.014*sin(t*.17)+center.x*.00003;
  float shaft=n(vec2(a*22.,t*.097))*.56+n(vec2(a*57.,t*.11))*.29+n(vec2(a*135.,t*.15))*.15;
  float beams=pow(max(0.,shaft),3.)*exp(-y*2.7)*sun;
  col+=vec3(.32,.68,.66)*beams*(menu>.5?1.32:.67);
  col*=max(.39,1.-dot(z,z)*1.13);
  col+=.016*(texture2D(field,gl_FragCoord.xy/256.).r-.5);
  gl_FragColor=vec4(col,1.);
}