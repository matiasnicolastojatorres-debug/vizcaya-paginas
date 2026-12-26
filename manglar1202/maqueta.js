{const BASE = window.MANGLAR_BASE;
// Maqueta 3D: dibuja el apartamento, lleva la cámara por el recorrido y permite caminar libre.
{
const D = window.MAQUETA;
for (const q of D.PARTES) if (typeof q.p == 'string') { const b = atob(q.p), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); q.p = Array.from(new Int16Array(a.buffer), v => v / 4000); }
const {FOTOS, VISTAS, ESP, PASO, CAMS, MAT} = D;
const cv = document.getElementById('lienzo');
const gl = cv.getContext('webgl2', {antialias: true});
const MAX = 4; // cuántas fotos originales se mezclan a la vez
const VS = `#version 300 es
in vec3 p;in vec2 t;in vec4 k;in vec3 l,n;uniform mat4 M;uniform vec2 E;out vec2 T;out vec3 P,LU,NO;out vec4 Q,K;invariant gl_Position;
void main(){vec3 q=p;if(E.y!=0.)q.x=2.*E.x-q.x;P=p;T=t;K=k;LU=l;NO=n;gl_Position=M*vec4(q,1);Q=gl_Position;}`;
// Solo profundidad: se usa para saber qué ve cada foto y para no pintar de más
const FS0 = `#version 300 es
precision highp float;in vec2 T;in vec3 P;in vec4 Q,K;uniform float red;out vec4 o;void main(){if(red>.5&&distance(T,vec2(.5))>.5)discard;o=vec4(1);}`;
// Color: textura de base + las fotos originales más cercanas, proyectadas desde donde se sacaron
const FS = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 T;in vec3 P,LU,NO;in vec4 Q,K;uniform sampler2D lz;uniform float bri;
uniform sampler2D s,c0,c1,c2,c3,d0,d1,d2,d3;uniform int m,nf;uniform vec2 E;uniform float red,base,ext;uniform vec3 ojo;
uniform mat4 FM[4];uniform vec4 FP[4],FG[4],FV[4],FT[4];uniform float FR[4];out vec4 o;
uniform sampler2D mk,b0,b1,b2,b3;uniform highp sampler2DArrayShadow som;uniform int nl,bv;uniform vec4 LP[16],LB[16];uniform vec4 LC[16];uniform vec3 amb,cen,hor,sol;uniform float N0,noche,tie,fue;
float az2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rui(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(az2(i),az2(i+vec2(1,0)),f.x),mix(az2(i+vec2(0,1)),az2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*rui(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
const vec3 LUNA=vec3(.8765,.4087,.2546);
float sombra(int i,vec3 X){vec3 d=X-LP[i].xyz,a=abs(d);float z;vec2 u;float c;
  if(a.x>=a.y&&a.x>=a.z){z=a.x;u=d.yz/z;c=d.x>0.?0.:1.;}else if(a.y>=a.z){z=a.y;u=d.xz/z;c=d.y>0.?2.:3.;}else{z=a.z;u=d.xy/z;c=d.z>0.?4.:5.;}
  z=z*.985-.015;float r=(12.05/11.95-1.2/(11.95*z))*.5+.5,capa=LC[i].w*6.+c;vec2 v=u*.5+.5;float s=0.;
  for(int k=0;k<9;k++){vec2 o=(vec2(k%3,k/3)-1.)*.0085;s+=texture(som,vec4(clamp(v+o,.003,.997),capa,r));}return s/9.;}
vec3 lamparas(vec3 X,vec3 N,vec3 V,bool piso,float sv){vec3 S=vec3(0);
  for(int i=0;i<nl;i++){vec3 d=LP[i].xyz-X;float D=dot(d,d);if(D>64.)continue;vec3 L=d*inversesqrt(D);float k=LP[i].w,g=1.;
    if(k<.5)g=mix(.05,1.,smoothstep(.05,.45,L.z));else if(k<1.5)g=mix(.12,1.,smoothstep(.1,.75,L.z));else if(k>2.5)g=max(0.,L.x*1.0+.05);
    vec2 e=max(LB[i].xy-X.xy,X.xy-LB[i].zw);float dentro=1.-smoothstep(0.,.5,max(e.x,e.y));
    float nd=mix(dot(N,L),.45,sv*.75);vec3 c=LC[i].rgb;S+=c*dentro*(k>2.5?.02:.055)/(1.+.10*D);
    if(nd>-.45){float s=mix(sombra(i,X+N*.012),.75,sv*.5);if(s>0.){float at=g/(D+.35);S+=c*s*at*clamp(nd*.7+.3,0.,1.);if(piso){vec3 R=reflect(-V,N);S+=c*s*at*pow(max(dot(R,L),0.),90.)*1.6;}}}
  }return S;}
vec3 curva(vec3 x){x=1.-exp(-1.3*x);return pow(x,vec3(1./2.2));}
vec3 relit(vec3 c,vec3 X,vec3 N,vec3 V,float sv){if(N0<=0.)return c;bool piso=N.z>.95&&X.z<.04;c=mix(c,vec3(.12),smoothstep(.22,.36,c.b-c.r)*smoothstep(.62,.8,c.b)*step(N.z,.5));c.b=mix(c.b,min(c.b,c.r),.75);c.g=mix(c.g,min(c.g,c.r),.6);return mix(c,curva(pow(c,vec3(2.2))*(amb+lamparas(X,N,V,piso,sv)*mix(.25,1.,noche))),N0);}
vec3 elCielo(vec3 d,bool nub){float h=max(d.z,0.);vec3 c=mix(hor,cen,1.-exp(-h*4.2));float cs=dot(normalize(d.xy),normalize(sol.xy)),b=smoothstep(-.12,.02,sol.z)*(1.-smoothstep(.08,.5,sol.z));
  c+=vec3(.42,.17,.02)*b*pow(max(cs*.5+.5,0.),3.)*exp(-h*7.);float sd=dot(d,sol);c+=vec3(1.,.85,.6)*smoothstep(.99985,.99995,sd)*step(0.,sol.z);
  if(noche>0.){vec2 g=vec2(atan(d.y,d.x)*95.,asin(d.z)*95.);vec2 id=floor(g);float r=az2(id);if(r>.93){vec2 q=fract(g)-.5-(vec2(az2(id+3.),az2(id+9.))-.5)*.7;c+=vec3(.9,.95,1.)*noche*smoothstep(.10,.0,length(q))*(r-.925)*20.*smoothstep(.03,.25,h)*(.75+.25*sin(tie*2.+r*900.));}
    float l=dot(d,LUNA);c+=noche*(vec3(.95,.93,.86)*smoothstep(.99984,.99988,l)*(.82+.25*fbm(d.yz*160.))+vec3(.16,.18,.22)*pow(max(l,0.),420.)+vec3(.05,.06,.08)*pow(max(l,0.),24.));}
  if(fue>0.)for(int j=0;j<6;j++){float t0=tie*.27+float(j)*.19,n=floor(t0),t=t0-n,s=az2(vec2(n+3.,float(j)*7.+1.));vec2 q=vec2(atan(d.y,d.x)-1.05-(s-.5)*1.3,asin(d.z)-.17-.13*az2(vec2(s*9.,n)));q.y+=.05*t*t;float r=length(q);if(r>.17)continue;
    float ray=26.+floor(s*16.),a=(atan(q.y,q.x)/6.28318+.5)*ray,id=floor(a),R=(1.-exp(-5.*t))*.115*(.72+.28*az2(vec2(id,s))),da=(fract(a)-.5)*6.28318/ray*r,cola=smoothstep(R-.03-.02*t,R,r)*smoothstep(R+.0016,R,r);vec3 k=mix(vec3(1.,.62,.25),s<.33?vec3(1.,.35,.3):s<.66?vec3(.45,.85,1.):vec3(.75,1.,.5),.6);
    c+=fue*noche*(k*cola*exp(-da*da*3e5)*2.2+k*.10*exp(-r*r*160.))*pow(1.-t,1.4)*smoothstep(0.,.03,t);}
  if(nub){vec2 p=d.xy/(h+.09)*.85+vec2(tie*.0035,tie*.0016);float n=fbm(p*1.1+fbm(p*.6)*.6),q=smoothstep(.54,.80,n)*smoothstep(.0,.09,h)*(1.-smoothstep(.42,.58,h))*.85;vec3 k=mix(vec3(1.),mix(hor,vec3(1),.25),N0)*mix(1.,.16,noche)-(n-.54)*.25*(1.-noche);c=mix(c,max(k,vec3(0)),q*mix(1.,.45,noche));}
  return c;}
vec3 afuera(vec3 c,vec3 d,vec3 k,float C){vec3 l=pow(c,vec3(2.2))*amb;float parp=.88+.12*sin(tie*.35+az2(floor(T*vec2(300.,150.)))*40.);
  vec3 r=mix(c,pow(1.-exp(-1.15*l),vec3(1./2.2))*vec3(.96,.98,1.06),N0);r+=vec3(1.,.72,.38)*k.b*noche*parp*.95;
  if(k.g>.01){vec2 p=d.xy/max(-d.z,.004)*36.;float w=rui(p*vec2(.05,.05)+tie*.32)+rui(p*.11-tie*.45);r*=mix(1.,.86+.14*w,k.g);
    vec3 re=mix(r,hor*.62+r*.35,N0*.55*(1.-noche*.4));r=mix(r,re,k.g);float ch=smoothstep(1.12,1.62,w+rui(p*.23+tie*.8)*.5);
    float lu=pow(max(dot(normalize(d.xy),normalize(LUNA.xy)),0.),160.);r+=vec3(.75,.78,.8)*k.g*noche*lu*(.18+ch);r+=vec3(.5)*k.g*(1.-noche)*ch*.16;}
  return mix(r,elCielo(d,true),k.r*max(N0,1.-C));}
vec3 horneada(){if(LU.z<=0.)return vec3(1);vec3 l=pow(texture(lz,LU.xy).rgb,vec3(2.2))*2.;return mix(vec3(1),l,LU.z*(1.-.55*N0));}
vec3 interior(vec3 R){vec3 c=mix(vec3(.30,.28,.26),vec3(.62,.60,.57),smoothstep(-.35,.15,R.z));c=mix(c,vec3(.50,.47,.43),smoothstep(.35,.8,R.z));
  float v=smoothstep(.45,.62,R.y)*smoothstep(-.35,-.2,R.z)*(1.-smoothstep(.42,.52,R.z));return mix(c,vec3(1.),v*.9)*mix(vec3(1),amb,N0);}
vec3 cromo(vec3 R,vec3 X){vec3 c=interior(R);float q=sin(R.x*4.3+R.y*3.1+R.z*5.2+(X.x+X.y)*4.+X.z*7.),l=smoothstep(-.35,.15,q);return c*mix(.22,1.5,l)*mix(1.,.55,smoothstep(.1,.5,-R.z))+.10*smoothstep(.75,1.,q);}
float ventana(vec3 X,vec3 R,float x0,float x1,float yv){if(R.y<.02)return 0.;float t=(yv-X.y)/R.y;if(t<0.)return 0.;vec3 h=X+R*t;float b=.05+.16*t;return smoothstep(x0-b,x0+b,h.x)*(1.-smoothstep(x1-b,x1+b,h.x))*smoothstep(.2-b,.2+b,h.z)*(1.-smoothstep(2.4-b,2.4+b,h.z));}
vec3 tejido(vec3 N){if(K.g<.5)return texture(s,T,-.8).rgb;vec3 a=pow(abs(N),vec3(5));a/=a.x+a.y+a.z;vec3 X=P*K.r;return texture(s,X.yz,-.6).rgb*a.x+texture(s,X.xz,-.6).rgb*a.y+texture(s,X.xy,-.6).rgb*a.z;}
float lin(float d){return .048/(300.08-(2.*d-1.)*299.92);}
float hondo(sampler2D d,vec2 u,float r){vec2 a=vec2(r,r*1.4);float z=texture(d,u).r;z=min(z,texture(d,u+vec2(a.x,0)).r);z=min(z,texture(d,u-vec2(a.x,0)).r);z=min(z,texture(d,u+vec2(0,a.y)).r);z=min(z,texture(d,u-vec2(0,a.y)).r);return lin(z)*1000.;}
void suma(int i,sampler2D c,sampler2D d,sampler2D b_,vec2 of,vec3 N,vec3 V,inout vec3 S,inout float W,inout float C){
  vec4 q=FM[i]*vec4(P,1);if(q.w<.05)return;vec2 n=q.xy/q.w;float b=min(1.-abs(n.x),1.-abs(n.y));if(b<=0.)return;
  float cerca=FP[i].w;vec3 L=normalize(FP[i].xyz-P);vec2 u=n*.5+.5;
  C=max(C,cerca*smoothstep(0.,.006,b));
  float w=FG[i].w*mix(smoothstep(0.,.28,b),1.,cerca);
  vec4 R=FT[i];vec2 v=vec2(u.x,1.-u.y);if(R.z>0.){vec2 e=min(v-R.xy,R.zw-v);w*=1.-smoothstep(-.02,.01,min(e.x,e.y));}
  if(m==2)w*=FV[i].w*(1.-N0);if(ext<.5)w*=cerca;
  if(ext>.5)w*=mix(smoothstep(8.,14.,hondo(d,u,FR[i]*1.6)),1.,cerca);
  else{float z=hondo(d,u,FR[i]),g=(q.w-z)/z;w*=mix(1.-smoothstep(.02+.03/z,.05+.07/z,g),1.,cerca);w*=mix(smoothstep(.02,.3,dot(N,L)),1.,cerca);}
  w/=.03+max(0.,1.-dot(V,L));if(!(w>0.))return;w=w*w*.04;
  vec3 x=texture(c,v+of).rgb;if(ext>.5){float l=max(x.r,max(x.g,x.b)),a=l-min(x.r,min(x.g,x.b));w*=mix(smoothstep(.22,.42,l+a),1.,cerca)*cerca*cerca*40.;float r=dot((v-.5)*vec2(1512.,FT[i].w<0.?-FT[i].w:1008.),(v-.5)*vec2(1512.,FT[i].w<0.?-FT[i].w:1008.))/810000.;vec3 g=FG[i].xyz;g=min(mix(g,vec3(1.12),clamp(g.g-2.,0.,1.)),vec3(1.9))*exp(-FV[i].xyz*min(r,1.1));x=mix(x,min(x*g,vec3(1)),cerca*(1.-smoothstep(.12,.26,a))*(1.-smoothstep(.5,.72,l)));}if(ext<.5){float r=dot((v-.5)*vec2(1512.,FT[i].w<0.?-FT[i].w:1008.),(v-.5)*vec2(1512.,FT[i].w<0.?-FT[i].w:1008.))/810000.;
    vec3 g=FG[i].xyz*exp(-FV[i].xyz*min(r,1.1));float lx=dot(x,vec3(.3,.6,.1));g=mix(g,mix(g*smoothstep(.0,.13,lx),vec3(1.12),smoothstep(.26,.5,lx)),clamp(g.g-2.,0.,1.));vec3 y=x*g;y=mix(y,.831+.157*(1.-exp(-(y-.831)/.157)),step(.831,y)*clamp((g-1.05)*6.,0.,1.));
    float an=float(textureSize(c,0).x);vec3 q0=textureLod(b_,u,3.).rgb,q1=textureLod(c,v,log2(an/31.)).rgb;y=mix(y,x*clamp((q0+.02)/(q1+.02),.55,1.9),(1.-cerca)*.9);x=min(y,vec3(1));}
  S+=x*w;W+=w;}
void main(){if(E.y!=0.&&(P.x-E.x)*E.y<.004)discard;vec2 of=vec2(0);vec3 mm=vec3(0);vec3 V=normalize(ojo-P),N=cross(dFdx(P)*100.,dFdy(P)*100.);float ln=length(N);N=ln>1e-9&&ln<1e9?N/ln:V;if(dot(NO,NO)>.2){vec3 q=normalize(NO);N=dot(q,N)<0.?-q:q;}float gg=0.;
if(m==4){o=vec4(texture(s,vec2(1.-T.x,1.-T.y)).rgb*K.a,1);return;}if(m==5){float r=distance(T,vec2(.5))*2.;float a=max(0.,1.-r);o=vec4(K.rgb*(a*a*a*.8+pow(a,9.))*K.a,0);return;}
if(m==0){if(red>.5&&distance(T,vec2(.5))>.5)discard;if(ext>.5){mm=texture(mk,T).rgb;vec2 p=-V.xy/max(V.z,.004)*36.;of=mm.g*(vec2(rui(p*.06+tie*.4),rui(p*.06-tie*.35+9.))-.5)*vec2(.0022,.0014);}o=vec4(texture(s,T+of).rgb,1);if(ext<.5)o.rgb*=horneada();}
else if(m==6){vec3 F=dot(N,V)<0.?-N:N;o=vec4(tejido(F)*horneada(),1);gg=bri;}
else if(m==1){float l=K.a>1.5||LU.z>0.?1.:.80+.20*abs(N.x*.35+N.y*.55+N.z*.75);if(K.a>2.5&&K.a<3.5&&LU.z<=0.){vec3 n=dot(N,V)<0.?-N:N;l=.60+.26*n.z+.20*max(0.,n.y)+.05*n.x;l*=mix(.72,1.,smoothstep(.0,.62,P.z))*(1.+.05*(az2(floor(P.xy*900.)+floor(P.z*900.))-.5));l=clamp(l+.12,.35,1.08);}o=vec4(K.rgb*l*horneada(),min(K.a,1.));if(K.a>3.5){vec3 F=dot(N,V)<0.?-N:N,R=reflect(-V,F);float fr=pow(1.-max(dot(F,V),0.),4.);if(K.a<4.5)o.rgb=mix(o.rgb*.45,min(cromo(R,P)*1.2,1.)*mix(vec3(1),K.rgb/.74,.6),.82);else gg=.55;}else if(K.a==1.)gg=.12;}
else if(m==3){float r=distance(T,vec2(.5))*2.;float a=smoothstep(1.,.94,r)*(smoothstep(.70,.76,r)*.85+.22);o=vec4(1,1,1,a*K.a*mix(.8,.28,noche));return;}
else o=vec4(texture(s,Q.xy/Q.w*.5+.5).rgb*.93+.01,1);
if(dot(N,V)<0.)N=-N;if(gg>0.){vec3 R=reflect(-V,N);float fr=.05+.6*pow(1.-max(dot(N,V),0.),4.);o.rgb+=(interior(R)-o.rgb*.4)*gg*fr;}
if(m==0&&ext<.5&&N.z>.95&&P.z<.03&&N0<1.){vec3 R=reflect(-V,N);float fr=.045+.75*pow(1.-max(dot(N,V),0.),3.5),v=P.y>-.55&&P.x<0.?0.:P.x>0.?ventana(P,R,.34,2.62,0.):P.x>-3.15&&P.y>-3.7?ventana(P,R,-2.86,-.46,0.):ventana(P,R,-5.54,-3.40,-.6);o.rgb+=(1.-N0)*v*fr*(1.02-o.rgb);}
if(ext<.5){vec3 e=max(o.rgb-.84,0.);o.rgb=min(o.rgb,vec3(.84))+.16*(1.-exp(-e/.16));}vec3 S=vec3(0);float W=0.,C=0.;if(nf>0){
suma(0,c0,d0,b0,of*vec2(1.6,1.),N,V,S,W,C);if(nf>1)suma(1,c1,d1,b1,of*vec2(1.6,1.),N,V,S,W,C);if(nf>2)suma(2,c2,d2,b2,of*vec2(1.6,1.),N,V,S,W,C);if(nf>3)suma(3,c3,d3,b3,of*vec2(1.6,1.),N,V,S,W,C);}
if(o.a<.98){o.a*=1.-C;o.rgb*=mix(vec3(1),amb,N0);return;}o.a=1.;
if(nf>0&&W>0.)o.rgb=mix(o.rgb,S/W,ext>.5?W/(W+base*base*36.):C);
if(ext>.5){if(bv==0)o.rgb=afuera(o.rgb,-V,mm,C);return;}
if(m==2)return;
if(m==1&&K.a>1.5&&K.a<2.5&&N0>0.){float e=0.;for(int i=0;i<nl;i++)if(LP[i].w<2.5&&distance(P,LP[i].xyz)<.42)e=max(e,min(1.,LC[i].r*.6));o.rgb=mix(o.rgb,mix(relit(K.rgb*.7,P,N,V,0.),vec3(1.,.93,.79),e),N0);return;}
o.rgb=relit(o.rgb,P,N,V,C);}`;
// Profundidad en colores: para saber qué punto de la casa se tocó
const FS1 = FS0.replace('o=vec4(1);', 'float z=gl_FragCoord.z;vec3 e=fract(z*vec3(1.,255.,65025.));e-=e.yzz*vec3(1./255.,1./255.,0.);o=vec4(e,1);');
// ---- Luz: hora del día (sol real de Punta del Este en enero), lámparas con sombra y tele ----
// La terraza mira al norte (confirmado).
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rampa = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const CIELO = [ // altura del sol, luz ambiente, cielo arriba, horizonte
  [-14, [.030, .040, .070], [.012, .022, .060], [.055, .075, .145]], [-6, [.060, .080, .150], [.045, .085, .215], [.33, .28, .39]], [-1, [.21, .20, .27], [.15, .24, .46], [.88, .53, .37]],
  [4, [.52, .42, .35], [.25, .41, .66], [.97, .72, .48]], [12, [.84, .78, .72], [.22, .45, .76], [.80, .84, .89]], [26, [1, 1, 1], [.12, .39, .74], [.66, .83, .95]]
];
const LAMPARAS = [ // nombre, posición de la luz, tipo (0 cuelga, 1 techo, 2 velador, 3 tele), fuerza, ambiente x0 y0 x1 y1
  ['Lámpara del living', [-4.75, -2.11, 1.90], 0, 3.6, [-6.34, -7.67, -1.8, -.6]], ['Lámpara del comedor', [-5.14, -5.73, 1.65], 0, 2.7, [-6.34, -7.67, -1.8, -.6]], ['Focos de la cocina', [-3.2, -6.05, 2.24], 1, 3.4, [-6.34, -7.67, -1.8, -.6]],
  ['Focos del dormitorio', [-1.62, -1.5, 2.26], 1, 3.6, [-3.1, -3.7, -.13, 0]], ['Velador', [-2.9, -1.36, .74], 2, .35, [-3.1, -3.7, -.13, 0]], ['Focos de la suite', [1.49, -1.88, 2.26], 1, 3.6, [0, -4.4, 2.95, 0]],
  ['Luz del pasillo', [-1, -4.27, 2.24], 1, 2.3, [-1.8, -4.95, -.1, -3.6]], ['Luz del pasillo', [-.45, -5.25, 2.24], 1, 1.8, [-.85, -5.7, 0, -4.9]], ['Luz del baño', [-.9, -6.38, 2.26], 1, 3, [-1.7, -7.75, -.05, -5.6]],
  ['Luz del baño', [.8, -6.38, 2.19], 1, 3, [.05, -7.75, 1.56, -5.6]], ['Luz del antebaño', [.34, -5.24, 2.21], 1, 2, [-.05, -5.6, 1.56, -4.4]], ['Luz del vestidor', [2.05, -6, 2.46], 1, 3, [1.62, -7.67, 2.95, -4.4]],
  ['Focos de la terraza', [-4.45, .49, 2.31], 1, 2.6, [-6.45, -.55, 3.15, 1.9]], ['Focos de la terraza', [-1.75, .49, 2.31], 1, 2.2, [-6.45, -.55, 3.15, 1.9]], ['Focos de la terraza', [1.63, .49, 2.31], 1, 2.2, [-6.45, -.55, 3.15, 1.9]],
  ['Tele', [-3.72, -2.13, 1.56], 3, 1.5, [-6.34, -7.67, -1.8, -.6]]
].map(([n, p, k, f, b], i) => ({n, p, k, f, b, i, si: k != 3, v: k != 3 ? 1 : 0, c: k == 2 ? [1, .66, .36] : [1, .76, .52]}));
const luz = {hora: 13, noche: 0, N: 0, amb: [1, 1, 1], cen: CIELO[5][2], hor: CIELO[5][3], sol: [0, 0, 1], lamparas: LAMPARAS, t: 0};
function ponHora(h) {
  luz.hora = h; const R = Math.PI / 180, la = -34.9 * R, de = -22 * R, H = (h - 12.78) * 15 * R, se = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), el = Math.asin(se);
  const az = Math.atan2(-Math.cos(de) * Math.sin(H), Math.sin(de) * Math.cos(la) - Math.cos(de) * Math.cos(H) * Math.sin(la)), m = Math.PI / 2 - az, e = el / R; luz.sol = [Math.cos(el) * Math.cos(m), Math.cos(el) * Math.sin(m), se];
  let i = 0; while (i < CIELO.length - 2 && e > CIELO[i + 1][0]) i++; const A = CIELO[i], B = CIELO[i + 1], k = Math.max(0, Math.min(1, (e - A[0]) / (B[0] - A[0])));
  luz.amb = mezcla(A[1], B[1], k); luz.cen = mezcla(A[2], B[2], k); luz.hor = mezcla(A[3], B[3], k); luz.N = 1 - rampa(e, 12, 26); luz.noche = 1 - rampa(e, -5, 5); luz.altura = e; sucio = true;
}



const cam = {pos: [0, 0, 1.5], yaw: 0, pit: 0, f: 700, lente: 1, ox: 0, oy: 0};
const TOPE = .5, FONDO = [237 / 255, 235 / 255, 230 / 255];
let alto = false, sucio = true, lista = false, U = {}, partes = {};
ponHora(13);
const escala = () => Math.max(cv.clientWidth, cv.clientHeight * 1.15) / 1512;

if (gl) {
  const programa = f => {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h);
    }
    ['p', 't', 'k', 'l', 'n'].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr);
    return {pr, u: new Proxy({}, {get: (c, n) => n in c ? c[n] : c[n] = gl.getUniformLocation(pr, n)})};
  };
  const celu = Math.min(screen.width, screen.height) < 700, FSm = celu ? FS.replace('for(int k=0;k<9;k++){vec2 o=(vec2(k%3,k/3)-1.)*.0085;', 'for(int k=0;k<4;k++){vec2 o=(vec2(k&1,k>>1)-.5)*.012;').replace('return s/9.;', 'return s*.25;') : FS; // en el celular, sombras más livianas
  const color = programa(FSm), hondura = programa(FS0), dedo = programa(FS1); U = color.u; gl.useProgram(color.pr);
  gl.uniform1i(U.s, 0); for (let i = 0; i < 4; i++) { gl.uniform1i(U['c' + i], 1 + i); gl.uniform1i(U['d' + i], 5 + i); gl.uniform1i(U['b' + i], 11 + i); } gl.uniform1i(U.lz, 15); gl.uniform1i(U.mk, 9); gl.uniform1i(U.som, 10);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const borde = () => { for (const n of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, n, gl.CLAMP_TO_EDGE); };

  const caja = p => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; p.forEach((v, i) => { a[i % 3] = Math.min(a[i % 3], v); b[i % 3] = Math.max(b[i % 3], v); }); return {c: a.map((v, i) => (v + b[i]) / 2), r: Math.hypot(...a.map((v, i) => b[i] - v)) / 2}; };
  // normales suaves para lo curvo (lo plano usa la de cada cara)
  const normales = q => {
    if (q.a < 3 && q.b < 3 || !['solido', 'mat', 'luz'].includes(q.t)) return null; const A = q.a + 1, B = q.b + 1, p = q.p, r = new Float32Array(p.length), P = (i, j) => (j * A + i) * 3, dist = (a, b) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]);
    const cie = q.a > 3 && dist(P(0, B >> 1), P(q.a, B >> 1)) < 1e-3;
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) {
      const c = P(i, j); let x = 0, y = 0, z = 0;
      for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        let i2 = i + a, j2 = j + b; if (i2 < 0) { if (!cie) continue; i2 = q.a - 1; } if (i2 > q.a) { if (!cie) continue; i2 = 1; } if (j2 < 0 || j2 > q.b) continue;
        const u = P(i2, j), w = P(i, j2), d = P(i2, j2), s = a * b; // la diagonal evita que los polos queden sin normal
        for (const [m, n] of [[u, w], [u, d], [d, w]]) { const e = [0, 1, 2].map(k => p[m + k] - p[c + k]), f = [0, 1, 2].map(k => p[n + k] - p[c + k]); x += s * (e[1] * f[2] - e[2] * f[1]); y += s * (e[2] * f[0] - e[0] * f[2]); z += s * (e[0] * f[1] - e[1] * f[0]); }
      }
      const l = Math.hypot(x, y, z); if (l > 1e-12) { r[c] = x / l; r[c + 1] = y / l; r[c + 2] = z / l; }
    }
    return r;
  };
  const malla = lista => {
    const v = [], ix = []; let n0 = 0;
    for (const q of lista) {
      const A = q.a + 1, c = q.c || [232, 228, 221], al = q.t == 'luz' ? 2 : q.g ? q.g : q.n?.startsWith('t_si') ? 3 : q.t == 'vidrio' ? q.al : 1, N = normales(q), L = q.l, lw = L ? q.lw ?? 1 : 0;
      const mt = q.t == 'mat' && MAT[q.m], gi = mt && mt[2] | q.m == 'melamina' && q.h > q.w, o1 = mt ? n0 * .37 % 1 : 0, o2 = mt ? n0 * .61 % 1 : 0;
      for (let j = 0; j <= q.b; j++) for (let i = 0; i < A; i++) { const k = (j * A + i) * 3; const u = i / q.a, w = j / q.b, tx = mt ? [u * q.w / mt[0], w * q.h / mt[0]] : [u, w]; if (!q.v && !!gi != (q.n == 'm_mesa_p')) tx.reverse(); v.push(q.p[k], q.p[k + 1], q.p[k + 2], tx[0] + (mt && mt[2] ? o1 : 0), tx[1] + (mt && mt[2] ? o2 : 0), ...(mt ? [1 / mt[0], q.x, 0] : [c[0] / 255, c[1] / 255, c[2] / 255]), al, L ? L[0] + u * L[2] : 0, L ? L[1] + w * L[3] : 0, lw, N ? N[k] : 0, N ? N[k + 1] : 0, N ? N[k + 2] : 0); }
      for (let j = 0; j < q.b; j++) for (let i = 0; i < q.a; i++) { const k = n0 + j * A + i; ix.push(k, k + 1, k + A, k + 1, k + A + 1, k + A); }
      n0 += A * (q.b + 1);
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 2, 12], [2, 4, 20], [3, 3, 36], [4, 3, 48]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 60, o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
    return {vao, m: ix.length};
  };
  const de = t => D.PARTES.filter(q => q.t == t);
  partes = {
    lisos: [0, 1].map(u => malla(D.PARTES.filter(q => (q.t == 'solido' || q.t == 'luz') && q.u == u && !q.n.startsWith('l_vtv2')))),
    mats: Object.entries(MAT).flatMap(([k, [, b]]) => [0, 1].map(u => ({u, k, b, l: D.PARTES.filter(q => q.m == k && q.u == u)}))).filter(o => o.l.length).map(({l, ...o}) => ({...o, ...malla(l)})),
    hoja: malla(D.PARTES.filter(q => q.n.startsWith('l_vtv2'))), // parante de la hoja del ventanal que se abre al pasar
    vidrios: de('vidrio').map(q => malla([q])),
    fotos: de('foto').map(q => ({...malla([q]), n: q.n, u: q.u, r: q.r, la: q.la, ext: q.n == 'exterior', caja: caja(q.p)})),
    puntos: malla(Object.entries(CAMS).map(([k, c]) => { const [x, y] = c.pos, r = .17; return {a: 1, b: 1, c: [255, 255, 255], t: 'foto', p: [x - r, y - r, .03, x + r, y - r, .03, x - r, y + r, .03, x + r, y + r, .03]}; })),
    espejos: de('espejo').map(q => ({...malla([q]), n: q.n}))
  };
  { const q = D.PARTES.find(q => q.n == 'm_tele'), p = q.p.map((v, i) => i % 3 ? v : v - .014); partes.tele = malla([{...q, p}]); }
  partes.opacos = de('espejo').map(q => malla([{...q, t: 'solido', c: [178, 172, 162]}]));
  D.PARTES = null;

  const pinto = (u, src, unidad, rep) => { const im = Object.assign(new Image, {crossOrigin: 'anonymous'}), x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unidad); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(u)); gl.activeTexture(gl.TEXTURE0);
    im.onload = () => { gl.activeTexture(gl.TEXTURE0 + unidad); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (rep) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const n of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, n, rep == 2 ? gl.MIRRORED_REPEAT : gl.REPEAT); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } else { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); borde(); } gl.activeTexture(gl.TEXTURE0); extra--; sucio = true; };
    extra++; im.src = src; return x; };
  let extra = 0; pinto([186, 186, 186, 255], BASE + 'datos/luz.webp', 15, 0);
  { const T = {}; for (const q of partes.mats) q.x = T[q.k] ||= pinto([200, 190, 180, 255], `${BASE}datos/mat/${q.k}.webp`, 0, 1 + MAT[q.k][2]); }
  const materiales = () => { gl.uniform1i(U.m, 6); for (const q of partes.mats) { if (alto && q.u) continue; gl.uniform1f(U.bri, q.b); gl.bindTexture(gl.TEXTURE_2D, q.x); dibuja(q); } };
  const porNombre = {}; let hechas = 0;
  for (const q of partes.fotos) (porNombre[q.n] ||= []).push(q);
  window.TEXTURAS = l => {
    for (const [n, src] of l) {
      const q = porNombre[n].shift(), im = Object.assign(new Image, {crossOrigin: 'anonymous'});
      im.onload = () => {
        q.x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q.x);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); borde();
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        hechas++; sucio = true; lista = hechas == partes.fotos.length;
        dispatchEvent(new CustomEvent('maqueta-carga', {detail: hechas / partes.fotos.length}));
      };
      im.src = src;
    }
  };

  // Mirada a nivel: para subir o bajar la vista se corre el encuadre y las paredes quedan a plomo.
  let cercano = .05; // en la vista 009 la cámara está en la puerta abierta: se saltea la hoja corrediza que queda pegada
  const matriz = () => {
    const W = cv.clientWidth, H = cv.clientHeight, s = escala(), c = cam.lente * Math.max(-TOPE, Math.min(TOPE, cam.pit)), p = cam.pit - c, a = cam.yaw;
    const d = [Math.cos(p) * Math.cos(a), Math.cos(p) * Math.sin(a), Math.sin(p)], r = [Math.sin(a), -Math.cos(a), 0];
    const E = [r, [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]], d];
    const fx = 2 * cam.f * s / W, fy = 2 * cam.f * s / H, n = cercano, F = 300, o = cam.oy - fy * Math.tan(c), P = cam.pos, t = E.map(e => -(e[0] * P[0] + e[1] * P[1] + e[2] * P[2])), m = [];
    for (let i = 0; i < 4; i++) { const g = k => i < 3 ? E[k][i] : t[k], z = g(2); m.push(fx * g(0) + cam.ox * z, fy * g(1) + o * z, (F + n) / (F - n) * z - (i == 3 ? 2 * F * n / (F - n) : 0), z); }
    return new Float32Array(m);
  };
  const espejoVisible = M => {
    let me = null, dm = 1e9; if (alto) return null;
    for (const e of ESP) {
      if ((cam.pos[0] - e.x) * e.s < .05) continue;
      const X = [0, 1, .5].flatMap(i => [0, 1].map(j => { const v = [e.x, e.y[0] + (e.y[1] - e.y[0]) * i, e.z[j]]; return [0, 1, 2, 3].map(r => v[0] * M[r] + v[1] * M[4 + r] + v[2] * M[8 + r] + M[12 + r]); }));
      if (!X.some(q => q[3] > 0) || [0, 1].some(i => X.every(q => q[i] > q[3]) || X.every(q => q[i] < -q[3]))) continue;
      let d = Math.hypot(cam.pos[0] - e.x, cam.pos[1] - (e.y[0] + e.y[1]) / 2); if (e.n == 's_espejo' && cam.pos[0] > 0 && cam.pos[1] > -4.4) d -= 50; const ym = (e.y[0] + e.y[1]) / 2, n = Math.ceil(d / .05); for (let i = 1; i < n - 4; i++) if (!libre(cam.pos[0] + (e.x - cam.pos[0]) * i / n, cam.pos[1] + (ym - cam.pos[1]) * i / n)) d += .4; if (d < dm) { dm = d; me = e; }
    }
    return me;
  };
  let ft, fb, rb;
  const lienzoEspejo = () => {
    if (fb) { gl.deleteTexture(ft); gl.deleteRenderbuffer(rb); gl.deleteFramebuffer(fb); }
    ft = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); borde();
    rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, cv.width, cv.height);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ft, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  };
  const dibuja = ({vao, m}) => { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, m, gl.UNSIGNED_INT, 0); };
  let frente = [1, 0]; // para saltear las piezas que quedan atrás de la cámara
  const seVe = q => q.ext || (q.caja.c[0] - cam.pos[0]) * frente[0] + (q.caja.c[1] - cam.pos[1]) * frente[1] > -q.caja.r;
  const PASA = [-3.95, -.55]; let abierta = 0, MA = null; // el ventanal se abre a medida que uno se acerca a cruzarlo
  const correHoja = (u, M, k) => { if (!k) return dibuja(partes.hoja); const A = new Float32Array(M); for (let i = 0; i < 4; i++) A[12 + i] -= M[i] * .86 * k; gl.uniformMatrix4fv(u.M, false, A); dibuja(partes.hoja); gl.uniformMatrix4fv(u.M, false, M); };
  const soloHondo = (u, todo, M) => { // dibuja nada más que la profundidad
    for (const q of partes.fotos) { if ((alto && q.u && !todo) || (!todo && !alto && !seVe(q))) continue; gl.uniform1f(u.red, q.r); dibuja(q); }
    gl.uniform1f(u.red, 0); partes.lisos.forEach((q, i) => { if (todo || !(alto && i)) dibuja(q); }); for (const q of partes.mats) if (todo || !(alto && q.u)) dibuja(q); partes.opacos.forEach(dibuja); M ? correHoja(u, M, abierta) : dibuja(partes.hoja);
  };

  // ---- Fotos originales: se piden a medida que hacen falta y se sueltan las más viejas ----
  const chico = Math.min(screen.width, screen.height) < 700, USO = chico ? 3 : MAX, GUARDA = chico ? 9 : 15;
  const V = Object.entries(CAMS).map(([k, c]) => { const [r, u, d] = c.ejes; return {k, ...c, r, u, d, estado: 0, alfa: 0, uso: 0}; }), porClave = Object.fromEntries(V.map(v => [v.k, v]));
  for (const v of V) { // matriz de la cámara que sacó la foto
    const sx = 2 * v.f / 1512, sy = 2 * v.f / v.alto, oy = 1 - 2 * v.cy / v.alto, n = .08, F = 300, t = [v.r, v.u, v.d].map(e => -(e[0] * v.pos[0] + e[1] * v.pos[1] + e[2] * v.pos[2]));
    v.M = new Float32Array(16); for (let i = 0; i < 4; i++) { const g = j => i < 3 ? [v.r, v.u, v.d][j][i] : t[j], z = g(2); v.M.set([sx * g(0), sy * g(1) + oy * z, (F + n) / (F - n) * z - (i == 3 ? 2 * F * n / (F - n) : 0), z], i * 4); }
  }
  partes.cubre = (v, a) => { // ¿la foto tapa toda la pantalla? si no llega, se vería su recuadro sobre la maqueta
    const W = cv.clientWidth, H = cv.clientHeight, F = a.f * escala(), c = (a.lente ?? 1) * acota(a.pit, -TOPE, TOPE), p = a.pit - c, d = [Math.cos(p) * Math.cos(a.yaw), Math.cos(p) * Math.sin(a.yaw), Math.sin(p)], r = [Math.sin(a.yaw), -Math.cos(a.yaw), 0], u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
    return [-1, 1].every(x => [-1, 1].every(y => { const X = (x - (a.ox || 0)) * W / 2 / F, Y = (y - (a.oy || 0)) * H / 2 / F + Math.tan(c), P = d.map((q, i) => a.pos[i] + 3 * (q + r[i] * X + u[i] * Y)), q = [0, 1, 3].map(k => P[0] * v.M[k] + P[1] * v.M[4 + k] + P[2] * v.M[8 + k] + v.M[12 + k]); return q[2] > 0 && Math.abs(q[0]) < q[2] && Math.abs(q[1]) < q[2]; }));
  };
  partes.encuadra = (k, a) => { const v = porClave[k]; for (let m = 1.012; v && m < 1.55; m *= 1.02) if (partes.cubre(v, {...a, f: a.f * m})) return a.f * m; return a.f; };
  let pidiendo = 0, reloj = 0; const cola = [];
  const pide = v => { if (v.estado || pidiendo >= 3) return; v.estado = 1; pidiendo++; const s = document.createElement('script'); s.src = `${BASE}datos/vistas/${v.k}.js`; s.onload = () => s.remove(); s.onerror = () => { v.estado = 9; pidiendo--; s.remove(); }; document.head.append(s); };
  window.VISTA = async (k, b64) => {
    const v = porClave[k], b = atob(b64), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    try { v.im = await createImageBitmap(new Blob([a], {type: 'image/webp'}), chico ? {resizeWidth: 1536, resizeQuality: 'high'} : {}); v.estado = 2; cola.push(v); } catch (e) { v.estado = 9; }
    pidiendo--; sucio = true;
  };
  const suelta = v => { gl.deleteTexture(v.bas); gl.deleteTexture(v.tex); gl.deleteTexture(v.hon); v.tex = v.hon = null; v.estado = 0; v.alfa = 0; };
  const sube = v => { // pasa la foto a la placa y calcula qué se veía desde ahí
    gl.activeTexture(gl.TEXTURE0); v.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v.im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); borde(); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); v.im.close(); v.im = null;
    const w = 1008, h = Math.round(1008 * v.alto / 1512); v.hon = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, v.hon); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const n of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, n, gl.NEAREST); borde();
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, v.hon, 0); gl.drawBuffers([gl.NONE]); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(hondura.pr); gl.uniformMatrix4fv(hondura.u.M, false, v.M); gl.uniform2f(hondura.u.E, 0, 0); soloHondo(hondura.u, true); gl.deleteFramebuffer(f); // la misma vista con la textura de base: sirve para emparejar el tono de esta foto con el resto
    const bw = 252, bh = Math.round(252 * v.alto / 1512), r2 = gl.createRenderbuffer(), g = gl.createFramebuffer(); v.bas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, v.bas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); borde();
    gl.bindRenderbuffer(gl.RENDERBUFFER, r2); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, bw, bh); gl.bindFramebuffer(gl.FRAMEBUFFER, g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, v.bas, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r2);
    gl.viewport(0, 0, bw, bh); gl.clearColor(.8, .78, .75, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(color.pr); gl.uniform1i(U.bv, 1); gl.uniform1i(U.nf, 0); gl.uniform1i(U.nl, 0); gl.uniform1f(U.N0, 0); gl.uniformMatrix4fv(U.M, false, v.M); gl.uniform3f(U.ojo, ...v.pos); gl.uniform2f(U.E, 0, 0);
    for (const q of partes.fotos) { if (!q.x) continue; gl.uniform1i(U.m, 0); gl.uniform1f(U.ext, q.ext ? 1 : 0); gl.uniform1f(U.red, q.r); gl.bindTexture(gl.TEXTURE_2D, q.x); dibuja(q); } gl.uniform1f(U.ext, 0); gl.uniform1i(U.m, 6); for (const q of partes.mats) { gl.uniform1f(U.bri, q.b); gl.bindTexture(gl.TEXTURE_2D, q.x); dibuja(q); } gl.uniform1i(U.m, 1); partes.lisos.forEach(dibuja); gl.uniform1i(U.bv, 0);
    gl.bindTexture(gl.TEXTURE_2D, v.bas); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.deleteFramebuffer(g); gl.deleteRenderbuffer(r2); v.estado = 3; v.alfa = 0;
  };
  // ---- Sombras de las lámparas: seis caras por lámpara, se calculan una sola vez ----
  const LADO = chico ? 256 : 512, som = gl.createTexture(); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D_ARRAY, som); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, LADO, LADO, LAMPARAS.length * 6);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, b);
  const sombras = () => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, LADO, LADO); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.useProgram(hondura.pr); gl.uniform2f(hondura.u.E, 0, 0);
    LAMPARAS.forEach((l, i) => { for (let c = 0; c < 6; c++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, som, 0, i * 6 + c); gl.drawBuffers([gl.NONE]); gl.clear(gl.DEPTH_BUFFER_BIT);
      const e = c >> 1, s = c & 1 ? -1 : 1, [u, v] = [[1, 2], [0, 2], [0, 1]][e], n = .05, F = 12, M = new Float32Array(16), P = l.p; M[u * 4] = 1; M[12] = -P[u]; M[v * 4 + 1] = 1; M[13] = -P[v]; M[e * 4 + 3] = s; M[15] = -s * P[e]; M[e * 4 + 2] = s * (F + n) / (F - n); M[14] = -s * P[e] * (F + n) / (F - n) - 2 * F * n / (F - n);
      gl.uniformMatrix4fv(hondura.u.M, false, M); soloHondo(hondura.u, true);
    } }); gl.deleteFramebuffer(f); gl.useProgram(color.pr); gl.activeTexture(gl.TEXTURE0);
  };
  // ---- Vista exterior: dónde hay cielo, mar y ventanas ----
  const mk = gl.createTexture(); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, mk); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); gl.activeTexture(gl.TEXTURE0);
  { const im = Object.assign(new Image, {crossOrigin: 'anonymous'}); im.onload = () => { gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, mk); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); borde(); gl.activeTexture(gl.TEXTURE0); sucio = true; }; im.src = BASE + 'datos/exterior.webp'; }
  // ---- Tele: pasa las fotos del edificio y tiñe el living con su color ----
  const TV = {si: false, t: 0, im: [], c: Object.assign(document.createElement('canvas'), {width: 640, height: 360}), m: Object.assign(document.createElement('canvas'), {width: 1, height: 1}), tex: gl.createTexture()}, tc = TV.c.getContext('2d'), tm = TV.m.getContext('2d', {willReadFrequently: true});
  const pintaTele = () => {
    if (!TV.im.length) TV.im = [['piscina', 'Piscina exterior'], ['climatizada', 'Piscina climatizada'], ['gimnasio', 'Gimnasio'], ['sauna', 'Sauna'], ['juegos', 'Sala de juegos'], ['cancha', 'Cancha']].map(([f, n]) => { const i = Object.assign(new Image, {crossOrigin: 'anonymous'}); i.src = `${BASE}fotos/${f}.jpg`; return {i, n}; });
    const k = TV.t / 5, n = Math.floor(k), pone = (q, u, a) => { const {i, n} = TV.im[q % TV.im.length]; if (!i.naturalWidth) return; const e = Math.max(640 / i.naturalWidth, 360 / i.naturalHeight) * (1.04 + .1 * u), w = i.naturalWidth * e, h = i.naturalHeight * e; tc.globalAlpha = a; tc.drawImage(i, (640 - w) * (.3 + .4 * u), (360 - h) / 2, w, h); tc.fillStyle = '#0b120e99'; tc.fillRect(0, 306, 640, 54); tc.fillStyle = '#fff'; tc.font = '600 25px Urbanist,sans-serif'; tc.fillText(n, 24, 341); };
    tc.globalAlpha = 1; tc.fillStyle = '#05070a'; tc.fillRect(0, 0, 640, 360); pone(n, k - n, 1); if (k - n > .86) pone(n + 1, 0, (k - n - .86) / .14);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TV.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, TV.c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); borde();
    tm.drawImage(TV.c, 0, 0, 1, 1); const [r, g, b] = tm.getImageData(0, 0, 1, 1).data; LAMPARAS[15].c = [r, g, b].map(v => (v / 255) ** 1.6 * 2.2);
  };
  // ---- Resplandor alrededor de cada luz encendida ----
  const halo = {vao: gl.createVertexArray(), b: gl.createBuffer(), m: 0}; gl.bindVertexArray(halo.vao); gl.bindBuffer(gl.ARRAY_BUFFER, halo.b); [[0, 3, 0], [1, 2, 12], [2, 4, 20]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); });
  { const ix = []; for (let i = 0; i < 16; i++) ix.push(...[0, 1, 2, 1, 3, 2].map(k => k + i * 4)); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW); }
  const resplandor = () => {
    if (luz.N < .02) return; const v = [], a = cam.yaw, r = [Math.sin(a), -Math.cos(a), 0]; let n = 0;
    for (const l of LAMPARAS) { if (l.k == 3 || l.v < .02 || alto && l.k == 1) continue; const d = l.p.map((x, i) => cam.pos[i] - x), L = Math.hypot(...d) || 1, c = l.p.map((x, i) => x + d[i] / L * .13), R = l.k == 0 ? .55 : l.k == 2 ? .3 : .34, f = l.v * luz.N * (.25 + .75 * luz.noche) * .5; if (L < .3) continue;
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = (x - .5) * 2 * R, q = (y - .5) * 2 * R; v.push(c[0] + r[0] * p, c[1] + r[1] * p, c[2] + q, x, y, ...l.c, f); } n++; }
    if (!n) return; gl.bindVertexArray(halo.vao); gl.bindBuffer(gl.ARRAY_BUFFER, halo.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.uniform1i(U.m, 5); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, 0); gl.depthMask(true); gl.disable(gl.BLEND);
  };
  let hechasSombras = false;
  const ponLuz = dt => {
    luz.t += dt; if (TV.si) { TV.t += dt; pintaTele(); }
    for (const l of LAMPARAS) { const d = l.si ? 1 : 0; if (l.v != d) { l.v += (d - l.v) * (1 - Math.exp(-dt * 14)); if (Math.abs(d - l.v) < .01) l.v = d; sucio = true; } }
    if (luz.N > 0 && !hechasSombras && lista) { sombras(); hechasSombras = true; }
    const A = hechasSombras && luz.N > 0 ? LAMPARAS.filter(l => l.v > .005) : [];
    gl.useProgram(color.pr); gl.uniform1i(U.nl, A.length); gl.uniform1i(U.bv, 0); gl.uniform1f(U.N0, luz.N); gl.uniform1f(U.noche, luz.noche); gl.uniform1f(U.tie, luz.t); gl.uniform1f(U.fue, luz.fuegos || 0); gl.uniform3f(U.amb, ...luz.amb); gl.uniform3f(U.cen, ...luz.cen); gl.uniform3f(U.hor, ...luz.hor); gl.uniform3f(U.sol, ...luz.sol);
    if (A.length) { gl.uniform4fv(U.LP, A.flatMap(l => [...l.p, l.k])); gl.uniform4fv(U.LB, A.flatMap(l => l.b)); gl.uniform4fv(U.LC, A.flatMap(l => [...l.c.map(c => c * l.f * l.v), l.i])); }
  };
  partes.TV = TV;
  // qué punto de la casa hay en un pixel de la pantalla
  let ptex, pfb, prb;
  partes.toca = (x, y) => {
    if (!pfb) { ptex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ptex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); prb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, prb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, 1, 1); pfb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, pfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ptex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, prb); }
    const W = cv.clientWidth, H = cv.clientHeight, M = matriz(), o = new Uint8Array(4); frente = [Math.cos(cam.yaw), Math.sin(cam.yaw)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, pfb); gl.viewport(-Math.round(x), -Math.round(H - 1 - y), W, H); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
    gl.useProgram(dedo.pr); gl.uniformMatrix4fv(dedo.u.M, false, M); gl.uniform2f(dedo.u.E, 0, 0); soloHondo(dedo.u, false, M); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, o); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(color.pr); sucio = true;
    const z = o[0] / 255 + o[1] / 65025 + o[2] / 16581375, w = 2 * cercano * 300 / (300 + cercano - (2 * z - 1) * (300 - cercano)), nx = 2 * x / W - 1, ny = 1 - 2 * y / H, c = cam.lente * Math.max(-TOPE, Math.min(TOPE, cam.pit)), p = cam.pit - c, a = cam.yaw, F = cam.f * escala();
    const d = [Math.cos(p) * Math.cos(a), Math.cos(p) * Math.sin(a), Math.sin(p)], r = [Math.sin(a), -Math.cos(a), 0], u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]], X = (nx - cam.ox) * W / 2 / F, Y = (ny - cam.oy) * H / 2 / F + Math.tan(c);
    return cam.pos.map((v, i) => v + w * (d[i] + r[i] * X + u[i] * Y));
  };
  partes.proyecta = q => { const M = matriz(), v = [0, 1, 3].map(r => q[0] * M[r] + q[1] * M[4 + r] + q[2] * M[8 + r] + M[12 + r]); return v[2] < .1 ? null : [(v[0] / v[2] + 1) / 2 * cv.clientWidth, (1 - v[1] / v[2]) / 2 * cv.clientHeight, v[2]]; };
  const eligeFotos = dt => { // las que mejor muestran lo que se está mirando; al estar justo en una foto, queda solo esa
    if (alto || cam.pos[2] > 2.6) return [];
    const c = cam.lente * Math.max(-TOPE, Math.min(TOPE, cam.pit)), p = cam.pit, d = [Math.cos(p) * Math.cos(cam.yaw), Math.cos(p) * Math.sin(cam.yaw), Math.sin(p)];
    for (const v of V) { v.lejos = Math.hypot(...v.pos.map((x, i) => x - cam.pos[i])); const co = v.d[0] * d[0] + v.d[1] * d[1] + v.d[2] * d[2]; v.ang = Math.acos(Math.max(-1, Math.min(1, co))); { const h = v.c > 0 ? 1.35 : 1, va = v.lejos < .05 * h && v.ang < .24 * h && partes.cubre(v, cam) ? 1 : 0; v.c ??= 0; if (v.c != va) { v.c = va ? Math.min(1, v.c + dt / .18) : Math.max(0, v.c - dt / .12); sucio = true; } } v.s = (v.lejos / .75 + Math.acos(Math.max(-1, Math.min(1, co))) / .75) * (v.pro ? 1 : 1.2) * ((v.k == '062' || v.k == '064') && v.lejos > .2 ? 9 : 1); } // esas dos tienen la luz amarilla del vestidor
    const L = V.filter(v => v.estado != 9).sort((a, b) => a.s - b.s); reloj++; let n = 0;
    for (const v of L) { if (n++ >= USO + 3) break; v.uso = reloj; if (!v.estado) pide(v); }
    if (cola.length && !partes.apurado && !extra) { sube(cola.shift()); sucio = true; const G = V.filter(v => v.estado == 3).sort((a, b) => a.uso - b.uso); while (G.length > GUARDA) suelta(G.shift()); }
    const A = L.filter(v => v.estado == 3), corte = A[USO]?.s ?? 9; let r = A.slice(0, USO), t = 0;
    for (const v of A) if (v.alfa < 1) { v.alfa = Math.min(1, v.alfa + dt * 2.5); sucio = true; }
    for (const v of r) { v.w = Math.max(0, 1 - v.s / corte) * v.alfa / (v.s * v.s + .012); t += v.w; }
    r = r.filter(v => v.w > t * .002); for (const v of r) v.w /= t; return r;
  };
  const ponFotos = L => {
    gl.uniform1i(U.nf, L.length); if (!L.length) return;
    const s = Math.min(...L.map(v => v.s)), k = Math.max(0, Math.min(1, (s - .8) / 1.8)), a = Math.max(...L.map(v => v.alfa)); gl.uniform1f(U.base, .018 + .30 * k * k + (1 - a) * 3);
    const P = [], G = [], X = [], T = [], M = [], R = [];
    L.forEach((v, i) => {
      const cerca = suave1(v.c || 0); P.push(...v.pos, cerca); G.push(...v.gan, v.w); X.push(...v.vig, cerca); T.push(...(v.tapa || [0, 0, 0, -v.alto])); M.push(...v.M); R.push(Math.min(.020, .001 + .015 * v.lejos));
      gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.activeTexture(gl.TEXTURE5 + i); gl.bindTexture(gl.TEXTURE_2D, v.hon); gl.activeTexture(gl.TEXTURE11 + i); gl.bindTexture(gl.TEXTURE_2D, v.bas);
    });
    gl.activeTexture(gl.TEXTURE0); gl.uniform4fv(U.FP, P); gl.uniform4fv(U.FG, G); gl.uniform4fv(U.FV, X); gl.uniform4fv(U.FT, T); gl.uniformMatrix4fv(U.FM, false, M); gl.uniform1fv(U.FR, R);
  };
  const suave1 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  const escena = (reflejo, me) => {
    gl.uniform2f(U.E, reflejo ? me.x : 0, reflejo ? me.s : 0); gl.uniform1i(U.m, 0); gl.uniform1f(U.ext, 0);
    for (const q of partes.fotos) {
      if (!q.x || (alto && q.u) || (!reflejo && !alto && !seVe(q))) continue;
      const L = q.la, P = cam.pos, afuera = L && !reflejo && (P[0] - L[0]) * L[3] + (P[1] - L[1]) * L[4] + (P[2] - L[2]) * L[5] < 0;
      if (afuera) { gl.uniform1i(U.m, 1); dibuja(q); gl.uniform1i(U.m, 0); continue; }
      if (q.ext) gl.uniform1f(U.ext, 1); gl.uniform1f(U.red, q.r); gl.bindTexture(gl.TEXTURE_2D, q.x); dibuja(q); if (q.ext) gl.uniform1f(U.ext, 0);
    }
    if (TV.si) { gl.uniform1i(U.m, 4); gl.bindTexture(gl.TEXTURE_2D, TV.tex); dibuja(partes.tele); }
    materiales(); gl.uniform1i(U.m, 1); partes.lisos.forEach((q, i) => { if (!(alto && i)) dibuja(q); }); correHoja(U, MA, abierta);
    partes.espejos.forEach((q, i) => {
      if (!me || q.n != me.n) return dibuja(partes.opacos[i]);
      if (reflejo) return;
      gl.uniform1i(U.m, 2); gl.bindTexture(gl.TEXTURE_2D, ft); dibuja(q); gl.uniform1i(U.m, 1);
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    partes.vidrios.forEach(dibuja); if (suelto && !reflejo && !alto && partes.verPuntos !== false) { gl.uniform1i(U.m, 3); dibuja(partes.puntos); }
    gl.depthMask(true); gl.disable(gl.BLEND); if (!reflejo) resplandor();
  };
  let baja = 1, lentos = 0, rapidos = 0; // si el equipo no llega, baja la definición solo mientras se mueve
  partes.pinta = (dt, moviendo) => {
    const r = (chico ? Math.min(devicePixelRatio || 1, 2) : Math.max(1.5, Math.min(devicePixelRatio || 1, 2))) * (moviendo ? baja : 1), w = cv.clientWidth * r | 0, h = cv.clientHeight * r | 0;
    if (!w || !h) return;
    if (moviendo) { if (dt > .026) { rapidos = 0; if (++lentos > 8) { baja = Math.max(chico ? .6 : .66, baja * .85); lentos = 0; } } else { lentos = Math.max(0, lentos - .5); if (dt < .019 && baja < 1 && ++rapidos > 150) { baja = Math.min(1, baja / .85); rapidos = 0; } } }
    partes.apurado = false; const L = eligeFotos(dt); partes.enUso = L; ponLuz(dt);
    if (cv.width != w || cv.height != h || !fb) { cv.width = w; cv.height = h; lienzoEspejo(); }
    { const p = porClave['009'].pos; cercano = .05 + .7 * suave1(1.3 - Math.hypot(...p.map((x, i) => x - cam.pos[i])) / .16) * suave1((Math.cos(cam.yaw - Math.atan2(CAMS['009'].ejes[2][1], CAMS['009'].ejes[2][0])) - .80) / .12); abierta = alto ? 0 : suave1((1.75 - Math.hypot(cam.pos[0] - PASA[0], cam.pos[1] - PASA[1])) / .8); }
    const M = MA = matriz(), me = espejoVisible(M); frente = [Math.cos(cam.yaw), Math.sin(cam.yaw)]; gl.enable(gl.DEPTH_TEST);
    for (const [reflejo, b] of me ? [[true, fb], [false, null]] : [[false, null]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(...(alto ? mezcla(mezcla(FONDO, [.80, .66, .55], luz.N), [.055, .085, .075], luz.noche) : cam.pos[1] > -.6 ? mezcla(luz.hor, luz.cen, .925) : [.45, .44, .42].map((v, i) => v * mezcla([1, 1, 1], luz.amb, luz.N)[i])), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!reflejo) { gl.useProgram(hondura.pr); gl.uniformMatrix4fv(hondura.u.M, false, M); gl.uniform2f(hondura.u.E, 0, 0); gl.colorMask(false, false, false, false); soloHondo(hondura.u, false, M); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); }
      gl.useProgram(color.pr); gl.uniformMatrix4fv(U.M, false, M); gl.uniform3f(U.ojo, ...cam.pos);
      if (reflejo) { gl.uniform1i(U.nf, 0); gl.bindTexture(gl.TEXTURE_2D, null); } else ponFotos(L);
      escena(reflejo, me); gl.depthFunc(gl.LESS);
    }
  };
  partes.adelanta = ks => { for (const k of ks) { const v = porClave[k]; if (v && !v.estado) pide(v); } };
  partes.V = V; partes.chico = chico; partes.espera = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
}

// ---- Por dónde se puede caminar ----
const celda = (x, y) => [(x - PASO.x) / PASO.c | 0, (y - PASO.y) / PASO.c | 0];
const libre = (x, y) => { const [i, j] = celda(x, y); return i >= 0 && j >= 0 && i < PASO.w && j < PASO.h && PASO.m[j * PASO.w + i] == '1'; };
const VEC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const aire = (() => { // distancia de cada celda a la pared o mueble más cercano
  const d = new Float32Array(PASO.w * PASO.h).fill(99), cola = [];
  for (let k = 0; k < d.length; k++) if (PASO.m[k] != '1') { d[k] = 0; cola.push(k); }
  for (let q = 0; q < cola.length; q++) { const k = cola[q], x = k % PASO.w, y = k / PASO.w | 0; for (const [a, b] of VEC.slice(0, 4)) { const u = x + a, v = y + b, z = v * PASO.w + u; if (u >= 0 && v >= 0 && u < PASO.w && v < PASO.h && d[z] > d[k] + 1) { d[z] = d[k] + 1; cola.push(z); } } }
  return d;
})();
const hastaLibre = (() => { // para lo que no es caminable: a cuántas celdas queda lo libre
  const d = new Float32Array(PASO.w * PASO.h).fill(99), cola = [];
  for (let k = 0; k < d.length; k++) if (PASO.m[k] == '1') { d[k] = 0; cola.push(k); }
  for (let q = 0; q < cola.length; q++) { const k = cola[q], x = k % PASO.w, y = k / PASO.w | 0; for (const [a, b] of VEC.slice(0, 4)) { const u = x + a, v = y + b, z = v * PASO.w + u; if (u >= 0 && v >= 0 && u < PASO.w && v < PASO.h && d[z] > d[k] + 1) { d[z] = d[k] + 1; cola.push(z); } } }
  return (x, y) => { const [i, j] = celda(x, y); return i >= 0 && j >= 0 && i < PASO.w && j < PASO.h ? d[j * PASO.w + i] : 99; };
})();
const cercana = ([x, y]) => { let [a, b] = celda(x, y), m = 1e9, r = 0; for (let k = 0; k < aire.length; k++) if (aire[k] > 0) { const e = (k % PASO.w - a) ** 2 + ((k / PASO.w | 0) - b) ** 2; if (e < m) { m = e; r = k; } } return r; };
function camino(A, B) { // lista de puntos [x,y] que esquiva paredes y muebles, ya suavizada
  const ini = cercana(A), fin = cercana(B), c = new Float32Array(aire.length).fill(1e9), de = new Int32Array(aire.length).fill(-1), cubos = [[ini]]; c[ini] = 0;
  for (let n = 0; n < cubos.length; n++) for (const k of cubos[n] || []) {
    if ((c[k] * 2 | 0) != n) continue; if (k == fin) { n = 1e9; break; }
    const x = k % PASO.w, y = k / PASO.w | 0;
    for (const [a, b] of VEC) { const z = (y + b) * PASO.w + x + a; if (!(aire[z] > 0)) continue; const g = c[k] + Math.hypot(a, b) * (1 + 6 / (aire[z] + .5)) * (PASO.y + (y + b) * PASO.c > -.05 ? 5 : 1) + (Math.abs(PASO.y + (y + b) * PASO.c + .6) < .35 && PASO.x + (x + a) * PASO.c < -3.4 ? Math.abs(PASO.x + (x + a) * PASO.c + 3.95) * 9 : 0); if (g < c[z] - 1e-4) { c[z] = g; de[z] = k; (cubos[Math.max(n, g * 2 | 0)] ||= []).push(z); } }
  }
  let L = []; for (let k = fin; k >= 0; k = de[k]) L.unshift([PASO.x + (k % PASO.w + .5) * PASO.c, PASO.y + ((k / PASO.w | 0) + .5) * PASO.c]);
  L = [A.slice(0, 2), ...L, B.slice(0, 2)];
  for (let v = 0; v < 60; v++) L = L.map((p, i) => i && i < L.length - 1 ? [0, 1].map(e => (L[i - 1][e] + 2 * p[e] + L[i + 1][e]) / 4) : p);
  const s = [0]; for (let i = 1; i < L.length; i++) s.push(s[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const largo = s[s.length - 1];
  return {largo, en: u => { const t = Math.max(0, Math.min(1, u)) * largo; let i = 1; while (i < s.length - 1 && s[i] < t) i++; const k = (t - s[i - 1]) / (s[i] - s[i - 1] || 1); return [0, 1].map(e => L[i - 1][e] + (L[i][e] - L[i - 1][e]) * k); }};
}

// ---- Recorrido guiado ----
const suave = k => k * k * (3 - 2 * k), acota = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const parejo = k => k * k * k * (k * (k * 6 - 15) + 10); // arranca y frena sin tirones
const giro = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const deLado = () => cv.clientWidth > cv.clientHeight * 1.15;
function aerea(final) { // vista desde arriba, con lugar para el título
  const l = deLado(), W = cv.clientWidth;
  return {pos: [-1.65, -10.3, 10.6], yaw: Math.PI / 2, pit: -1.02, f: (l ? .47 : .94) * W / escala() * 1.22, lente: 0, ox: l && !final ? .36 : 0, oy: l ? -.03 : final ? .1 : -.3, alto: true};
}
function paso(a, b, C, k) { // al cruzar el ventanal gira afuera, no contra el marco
  const sale = a.pos[1] < -.6 && b.pos[1] > -.6, entra = a.pos[1] > -.6 && b.pos[1] < -.6, g0 = sale ? .62 : .42, g1 = entra ? .3 : .5; // cámara en la fracción k del camino C entre las vistas a y b
  const m = parejo(entra ? acota((k - .2) / .8) : sale ? acota(k / .85) : k), largo = Math.max(C.largo, .01), P = C.en(m); let rumbo = [0, 0];
  for (let j = 0; j <= 4; j++) { const Q = C.en(Math.min(1, m + (.15 + j * .2) / largo)), R = C.en(Math.max(0, m - .25 / largo)), L = Math.hypot(Q[0] - R[0], Q[1] - R[1]) || 1; rumbo[0] += (Q[0] - R[0]) / L; rumbo[1] += (Q[1] - R[1]) / L; }
  const marcha = Math.atan2(rumbo[1], rumbo[0]), mira = acota((largo - 1.4) / 1.2), directo = giro(a.yaw, b.yaw, m); // en tramos cortos no gira hacia donde camina
  const largoGiro = giro(giro(a.yaw, marcha, parejo(acota(k / g1))), b.yaw, parejo(acota((k - g0) / (1 - g0))));
  return {pos: [...P, a.pos[2] + (b.pos[2] - a.pos[2]) * m + .1 * mira * Math.sin(Math.PI * m)], yaw: giro(directo, largoGiro, suave(mira)), pit: a.pit + (b.pit - a.pit) * m, f: a.f + (b.f - a.f) * m + (Math.min(a.f, b.f, 800) - Math.min(a.f, b.f)) * mira * Math.sin(Math.PI * m)};
}
let PARADAS = [], TRAMOS = [], total = 0;
function recorrido(lista) {
  PARADAS = lista.map(p => typeof p == 'string' ? {...FOTOS[p], f: deLado() && partes.encuadra?.(p, FOTOS[p]) || FOTOS[p].f, lente: 1, ox: 0, oy: 0} : p); TRAMOS = []; total = 0;
  PARADAS.forEach((p, i) => {
    const q = PARADAS[i + 1], quieto = i ? .75 : .25, t = {i, ini: total, quieto, viaje: 0}; total += quieto;
    if (q) { t.aereo = !!(p.aerea || q.aerea); if (!t.aereo) t.camino = camino(p.pos, q.pos); t.viaje = t.aereo ? 1.3 : .55 + .2 * t.camino.largo; total += t.viaje; }
    TRAMOS.push(t);
  });
  return {total, inicio: TRAMOS.map(t => t.ini + (t.i ? t.quieto * .4 : 0))};
}
const encuadre = p => p.aerea ? aerea(p.final) : {...p, f: deLado() ? p.f : p.f * .8};
function enRecorrido(x) { // ubica la cámara en el punto x (0..total); devuelve la parada en pantalla o -1
  x = acota(x, 0, total - 1e-4); const t = TRAMOS.find((t, i) => x < t.ini + t.quieto + t.viaje) || TRAMOS[TRAMOS.length - 1], a = encuadre(PARADAS[t.i]); let k = (x - t.ini - t.quieto) / (t.viaje || 1), r = a;
  if (k > 0) {
    const b = encuadre(PARADAS[t.i + 1]), m = suave(k); r = {};
    for (const n of ['pit', 'f', 'lente', 'ox', 'oy']) r[n] = a[n] + (b[n] - a[n]) * m;
    if (t.aereo) {
      const baja = !!a.alto, c = baja ? b : a, u = baja ? m : 1 - m, h = suave(acota(u * 1.35)); // primero se ubica sobre el ambiente, después baja
      const A = baja ? a : b; r.pos = [A.pos[0] + (c.pos[0] - A.pos[0]) * h, A.pos[1] + (c.pos[1] - A.pos[1]) * h, A.pos[2] + (c.pos[2] - A.pos[2]) * u];
      r.yaw = giro(A.yaw, c.yaw, u); r.pit = A.pit + (c.pit - A.pit) * suave(acota((u - .35) / .65)); r.lente = u; r.alto = r.pos[2] > 2.35;
    } else {
      Object.assign(r, paso(a, b, t.camino, k)); r.alto = false;
    }
  }
  Object.assign(cam, {pos: [...r.pos], yaw: r.yaw, pit: r.pit, f: r.f, lente: r.lente ?? 1, ox: r.ox || 0, oy: r.oy || 0}); alto = !!r.alto; sucio = true;
  return k <= .22 ? t.i : k >= .8 ? t.i + 1 : -1;
}

// ---- Modo libre ----
const LENTE = () => deLado() ? 950 : 640; // caminando: 77° de ancho, para que nada se estire en los bordes
let suelto = false, anim = null, foto = null, arrastre = null, inicio = null, avisa = () => {}, giroV = [0, 0], marchaV = [0, 0, 0]; const te = {};
const suelta = () => { anim = null; if (foto) { foto = null; avisa(); } };
function vuela(b, ya) { // va caminando; "ya" corta directo
  const deArriba = alto; alto = false; Object.assign(cam, {ox: 0, oy: 0, lente: 1}); giroV = [0, 0]; marchaV = [0, 0, 0]; sucio = true;
  const f = {pos: b.pos, yaw: b.yaw, pit: b.pit, f: b.f};
  if (ya || deArriba) { anim = null; Object.assign(cam, f, {pos: [...b.pos]}); return; }
  const a = {pos: [...cam.pos], yaw: cam.yaw, pit: cam.pit, f: cam.f}, C = camino(a.pos, f.pos); anim = {k: 0, a, b: f, C, dura: acota(.9 + C.largo * .55 + Math.abs(giro(0, f.yaw - a.yaw, 1)) * .25, 1, 5.5)};
}
const ajusta = (v, k) => ({...v, f: deLado() ? partes.encuadra?.(k, v) || v.f : v.f * .8});
const ir = (k, ya) => { foto = k; vuela(ajusta(FOTOS[k], k), ya); avisa(); };
function arriba() { foto = null; anim = null; const a = aerea(true); Object.assign(cam, a, {pos: [...a.pos]}); alto = true; sucio = true; avisa(); }
cv.addEventListener('pointerdown', e => { if (!suelto) return; suelta(); giroV = [0, 0]; arrastre = [e.clientX, e.clientY, performance.now()]; inicio = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!arrastre) return; const k = 1 / (cam.f * escala()), dx = (e.clientX - arrastre[0]) * k, dy = (e.clientY - arrastre[1]) * k, t = performance.now(), dt = Math.max(.004, (t - arrastre[2]) / 1000);
  cam.yaw += dx; cam.pit = acota(cam.pit + dy, -1.45, 1.4); giroV = [acota(giroV[0] * .6 + dx / dt * .4, -2.2, 2.2), acota(giroV[1] * .6 + dy / dt * .4, -1.2, 1.2)]; arrastre = [e.clientX, e.clientY, t]; sucio = true;
});
cv.addEventListener('pointercancel', () => arrastre = inicio = null);
cv.addEventListener('pointerup', e => { // tocar un punto = ir a esa foto; tocar el piso = caminar hasta ahí
  if (arrastre && performance.now() - arrastre[2] > 60) giroV = [0, 0]; arrastre = null; if (!inicio || alto || Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) > 6) return; giroV = [0, 0]; if (maqueta.alTocar?.(e.clientX, e.clientY)) return;
  const F = cam.f * escala(), c = acota(cam.pit, -TOPE, TOPE), p = cam.pit - c, u = (e.clientX - cv.clientWidth / 2) / F, v = -(e.clientY - cv.clientHeight / 2) / F + Math.tan(c), a = cam.yaw, h = Math.cos(p) - v * Math.sin(p), z = Math.sin(p) + v * Math.cos(p);
  if (z > -.03) return;
  const k = cam.pos[2] / -z, dx = (Math.cos(a) * h + Math.sin(a) * u) * k, dy = (Math.sin(a) * h - Math.cos(a) * u) * k, L = Math.hypot(dx, dy); let q = [...cam.pos], dentro = libre(q[0], q[1]);
  let cerca = null, m = .32; for (const n in FOTOS) { const o = FOTOS[n].pos, d = Math.hypot(o[0] - cam.pos[0] - dx, o[1] - cam.pos[1] - dy), g = Math.abs(giro(0, FOTOS[n].yaw - a, 1)); if (d + g * .05 < m && L < 7 && Math.hypot(o[0] - cam.pos[0], o[1] - cam.pos[1]) > .15) { m = d + g * .05; cerca = n; } }
  if (cerca) return ir(cerca);
  for (let i = .05; i <= Math.min(L, 6); i += .05) { const x = cam.pos[0] + dx / L * i, y = cam.pos[1] + dy / L * i; if (libre(x, y)) { if (!dentro || libre(x + dx / L * .4, y + dy / L * .4) || i > L - .05) q = [x, y]; dentro = true; } else if (dentro) break; }
  vuela({pos: [q[0], q[1], 1.4], yaw: cam.yaw, pit: cam.pit * .5, f: LENTE()});
});
cv.addEventListener('wheel', e => { if (suelto && alto) { cam.pos[2] = acota(cam.pos[2] + e.deltaY * .005, 4, 16); sucio = true; } }, {passive: true});
addEventListener('keydown', e => { if (suelto && e.target.type != 'range') { te[e.key.toLowerCase()] = 1; if (e.key.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', e => te[e.key.toLowerCase()] = 0); addEventListener('blur', () => { for (const k in te) te[k] = 0; });
addEventListener('resize', () => sucio = true);

let antes = 0, quietoDesde = 0, vivoDesde = 0;
const sinMov = matchMedia('(prefers-reduced-motion:reduce)').matches;
const hayVida = () => !sinMov && (partes.TV?.si || !alto && (cam.pos[1] > -.6 || (Math.sin(cam.yaw) > -.35 && cam.pos[1] > -5.2)));
function cuadro(t) {
  const real = Math.min((t - antes) / 1000, .25), dt = Math.min(real, .05); antes = t; maqueta.antes?.(dt);
  if (suelto) {
    if (anim) { anim.k = Math.min(1, anim.k + dt / anim.dura); const r = paso(anim.a, anim.b, anim.C, anim.k); Object.assign(cam, r); if (anim.k >= 1) { Object.assign(cam, anim.b, {pos: [...anim.b.pos]}); anim = null; } sucio = true; }
    const quiere = [(te.w || te.arrowup ? 1 : 0) - (te.s || te.arrowdown ? 1 : 0), (te.d ? 1 : 0) - (te.a ? 1 : 0), (te.arrowleft ? 1 : 0) - (te.arrowright ? 1 : 0)];
    if (quiere.some(q => q)) suelta();
    const fre = 1 - Math.exp(-dt * 7); marchaV = marchaV.map((v, i) => Math.abs(v + (quiere[i] - v) * fre) < .004 && !quiere[i] ? 0 : v + (quiere[i] - v) * fre); const [v, l, g] = marchaV;
    if (v || l || g) {
      cam.yaw += g * dt * 1.3; const a = cam.yaw, k = alto ? 4 : 1.35, x = cam.pos[0] + (Math.cos(a) * v + Math.sin(a) * l) * dt * k, y = cam.pos[1] + (Math.sin(a) * v - Math.cos(a) * l) * dt * k, h0 = hastaLibre(cam.pos[0], cam.pos[1]), pasa = (x, y) => alto || (h0 ? hastaLibre(x, y) < h0 || Math.hypot(x - cam.pos[0], y - cam.pos[1]) < .06 && hastaLibre(x, y) <= h0 : libre(x, y));
      if (pasa(x, cam.pos[1])) cam.pos[0] = x; if (pasa(cam.pos[0], y)) cam.pos[1] = y; if (!alto && (v || l)) cam.f += (LENTE() - cam.f) * Math.min(1, dt * 1.6); if (!alto) cam.pos[2] += (1.4 - cam.pos[2]) * Math.min(1, dt * 2); sucio = true;
    }
    if (!arrastre && (giroV[0] || giroV[1])) { cam.yaw += giroV[0] * dt; cam.pit = acota(cam.pit + giroV[1] * dt, -1.45, 1.4); const q = Math.exp(-dt * 4.5); giroV = giroV.map(v => Math.abs(v * q) < .004 ? 0 : v * q); sucio = true; }
  }
  if (sucio && gl && maqueta.visible) { sucio = false; quietoDesde = t; partes.nitido = false; vivoDesde = t; partes.pinta(real, true); maqueta.pintada?.(cam, alto); }
  else if (gl && maqueta.visible && !partes.nitido && t - quietoDesde > 160) { partes.nitido = true; vivoDesde = t; partes.pinta(dt, false); }
  else if (gl && maqueta.visible && lista && t - vivoDesde > (partes.chico ? 60 : 32) && hayVida()) { const d = (t - vivoDesde) / 1000; vivoDesde = t; partes.pinta(Math.min(d, .1), false); }
  requestAnimationFrame(cuadro);
}
const maqueta = window.maqueta = {
  hay: !!gl, visible: true, luz, ponHora, tele(si) { partes.TV.si = LAMPARAS[15].si = si; sucio = true; }, toca: (x, y) => partes.toca(x, y), proyecta: q => partes.proyecta(q), camino, alTocar: null, cam, FOTOS, VISTAS, recorrido, enRecorrido, ir, arriba, escala, partes,
  soltar(si) { suelto = si; suelta(); giroV = [0, 0]; marchaV = [0, 0, 0]; for (const k in te) te[k] = 0; sucio = true; }, alCambiar(f) { avisa = f; }, adelanta(l) { partes.adelanta?.(l); },
  get elegida() { return foto; }, get alto() { return alto; }, get lista() { return lista; }, repinta() { sucio = true; }
};
requestAnimationFrame(cuadro);
}

}