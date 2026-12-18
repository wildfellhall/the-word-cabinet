
// Sharp-mitred rose-and-ribbon giltwork, evaluated as a carved height field.
export const frameRelief = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float roundCord(float d, float width, float height) {
  float raisedWidth=width*(height>1.4&&width<1.1?1.25:1.0);
  float r = clamp(abs(d)/raisedWidth,0.0,1.0);
  return sqrt(max(0.0,1.0-r*r))*height;
}
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));
}
float curve(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) {
  float distance = 1000.0;
  vec2 last = a;
  for (int i=1;i<=12;i++) {
    float t = float(i)/12.0, s=1.0-t;
    vec2 next = s*s*s*a+3.0*s*s*t*b+3.0*s*t*t*c+t*t*t*d;
    distance = min(distance,segment(p,last,next));
    last=next;
  }
  return distance;
}
float volute(vec2 p, vec2 center, float radius, float phase) {
  // A tapering spiral with an open eye at its centre.
  float distance = 1000.0;
  vec2 last = center+radius*vec2(cos(phase),sin(phase));
  for (int i=1;i<=26;i++) {
    float t=float(i)/26.0;
    float a=phase+t*7.5, r=mix(radius,1.1,t);
    vec2 next=center+r*vec2(cos(a),sin(a));
    distance=min(distance,segment(p,last,next));
    last=next;
  }
  return distance;
}
float leaf(vec2 p, vec2 center, float angle, vec2 size) {
  p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*(p-center);
  float offset=(size.y*size.y-size.x*size.x)/(2.0*size.x);
  float d=length(vec2(abs(p.x)+offset,p.y))-offset-size.x;
  if (d>0.0) return 0.0;
  // A domed leaf with an engraved midrib and fine oblique veins.
  float h=sqrt(clamp(-d/size.x,0.0,1.0))*2.5;
  h-=exp(-abs(p.x)*3.2)*.55;
  h-=pow(.5+.5*cos(p.y*2.0+abs(p.x)*1.7),12.0)*.16;
  h-=exp(-pow((d+size.x*.18)/.20,2.0))*.12;
  return max(0.0,h);
}

float petal(vec2 p,float angle,float radius,float ring,float lift) {
  vec2 axis=vec2(cos(angle),sin(angle));
  vec2 q=vec2(dot(p,vec2(-axis.y,axis.x)),dot(p,axis)-radius*ring);
  q/=vec2(radius*.40,radius*.53);
  float r=length(q);
  if(r>=1.0)return 0.0;
  // Each petal is a cupped casting with a turned lip and its own sloping face.
  float dome=pow(max(0.0,1.0-r*r),.65);
  float rim=exp(-pow((r-.80)/.12,2.0));
  float h=lift+2.1*dome+1.20*rim+.75*q.y;
  h-=exp(-pow((q.x+.24*q.y)/.075,2.0))*.18;
  return max(0.0,h)*smoothstep(0.0,.15,1.0-r);
}
float rose(vec2 p,float radius) {
  if(length(p)>radius*1.06)return 0.0;
  float h=0.0;
  // Overlapping, individually modelled petals; three offset tiers form the bud.
  for(int i=0;i<5;i++){
    float angle=float(i)*1.256637+.28;
    h=max(h,petal(p,angle,radius,.45,.75));
    h=max(h,petal(p,angle+.57,radius*.66,.42,2.6));
  }
  for(int i=0;i<3;i++)h=max(h,petal(p-vec2(radius*.035),float(i)*2.094395+.4,radius*.32,.31,4.15));
  return h;
}
float acanthus(vec2 p,vec2 center,float angle,vec2 size) {
  p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*(p-center);
  float t=p.y/size.y;
  if(abs(t)>=1.0)return 0.0;
  // Scalloped lobes fold out from a raised midrib into deep chased veins.
  p.x-=size.x*.23*sin(t*2.5);
  float envelope=pow(1.0-t*t,.63);
  float width=size.x*envelope*(.84+.16*cos(t*18.0));
  float across=abs(p.x)/width;
  if(across>=1.0)return 0.0;
  float h=4.9*pow(1.0-across*across,.60)*sqrt(envelope);
  h+=roundCord(p.x,.50,.72)*envelope;
  h-=pow(.5+.5*cos(p.y*1.65-abs(p.x)*1.45),18.0)*.58*envelope;
  h-=exp(-pow((across-.80)/.065,2.0))*.30*envelope;
  return max(0.0,h);
}
float cornerBouquet(vec2 p) {
  vec2 q=vec2(max(p.x,p.y),min(p.x,p.y));
  // Broad pierced C-scrolls support the flowers; the square mitre stays exposed.
  float h=roundCord(curve(q,vec2(31,29),vec2(48,76),vec2(84,66),vec2(84,37)),1.65,4.4);
  h=max(h,roundCord(curve(q,vec2(34,29),vec2(45,13),vec2(76,13),vec2(84,32)),1.30,3.8));
  h=max(h,roundCord(volute(q,vec2(82,40),11.8,-.3),1.05,3.5));
  h=max(h,roundCord(curve(q,vec2(73,36),vec2(103,13),vec2(115,47),vec2(145,36)),1.16,3.2));
  h=max(h,roundCord(curve(q,vec2(59,53),vec2(86,68),vec2(112,51),vec2(122,37)),.83,2.8));
  h=max(h,roundCord(volute(q,vec2(118,36),8.4,.35),.82,2.7));
  h=max(h,acanthus(q,vec2(41,21),-1.02,vec2(5.1,17.0)));
  h=max(h,acanthus(q,vec2(64,30),-1.16,vec2(5.8,18.5)));
  h=max(h,acanthus(q,vec2(61,48),1.03,vec2(5.1,17.5)));
  h=max(h,acanthus(q,vec2(99,31),-1.04,vec2(4.3,14.5)));
  h=max(h,acanthus(q,vec2(101,48),1.08,vec2(3.8,13.3)));
  h=max(h,acanthus(q,vec2(132,32),-1.10,vec2(3.5,12.0)));
  h=max(h,rose(q-vec2(84,31),8.6));
  h=max(h,rose(q-vec2(125,36),6.2));
  // The principal rose sits above the stems; a pendant bud breaks the inner edge.
  h=max(h,rose(p-vec2(39,39),19.5));
  h=max(h,rose(p-vec2(56,56),7.5));
  h=max(h,leaf(p,vec2(61,61),-.78,vec2(3.0,9.0))*1.4);
  h=max(h,roundCord(length(p-vec2(66,66)),1.7,3.1));
  return h;
}
float floralCrest(vec2 p) {
  vec2 q=vec2(abs(p.x),p.y);
  float h=roundCord(curve(q,vec2(5,40),vec2(24,68),vec2(68,62),vec2(77,36)),1.55,4.0);
  h=max(h,roundCord(curve(q,vec2(27,35),vec2(48,14),vec2(68,22),vec2(75,37)),1.3,3.5));
  h=max(h,roundCord(volute(q,vec2(68,40),11.0,-.15),1.05,3.1));
  h=max(h,roundCord(curve(q,vec2(71,36),vec2(87,47),vec2(102,33),vec2(110,28)),1.0,2.8));
  h=max(h,acanthus(q,vec2(21,49),1.04,vec2(4.8,14.0)));
  h=max(h,acanthus(q,vec2(43,30),-1.1,vec2(4.5,14.5)));
  h=max(h,acanthus(q,vec2(52,51),1.04,vec2(3.5,12.0)));
  h=max(h,acanthus(q,vec2(91,33),-1.1,vec2(3.8,12.5)));
  h=max(h,rose(q-vec2(28,37),8.2));
  h=max(h,rose(p-vec2(0,39),13.4));
  // A small ribbon and droplet finish the central floral mount.
  h=max(h,roundCord(curve(q,vec2(0,53),vec2(14,42),vec2(19,57),vec2(1,56)),1.15,3.4));
  h=max(h,roundCord(curve(q,vec2(2,57),vec2(8,68),vec2(18,60),vec2(24,63)),1.45,3.2));
  h=max(h,roundCord(length(p-vec2(0,57)),2.4,4.8));
  return h;
}
float floralGarland(vec2 p) {
  vec2 q=vec2(abs(p.x),p.y);
  float h=roundCord(curve(q,vec2(0,42),vec2(21,67),vec2(53,59),vec2(70,36)),1.12,3.5);
  h=max(h,roundCord(curve(q,vec2(9,39),vec2(28,23),vec2(46,31),vec2(48,43)),.90,3.0));
  h=max(h,roundCord(volute(q,vec2(44,43),9.2,-.16),.86,2.9));
  h=max(h,acanthus(q,vec2(18,43),-.90,vec2(4.2,12.0)));
  h=max(h,acanthus(q,vec2(33,52),1.03,vec2(3.8,11.2)));
  h=max(h,acanthus(q,vec2(58,40),-.95,vec2(3.6,10.5)));
  h=max(h,rose(p-vec2(0,42),10.4));
  h=max(h,rose(q-vec2(65,35),5.1));
  h=max(h,roundCord(length(q-vec2(53,55)),1.0,2.4));
  return h;
}
float outerDistance(vec2 p,vec2 size) {
  vec2 q=abs(p-size*.5)-(size*.5-vec2(7.0));
  return max(q.x,q.y);
}
float relief(vec2 p,vec2 size) {
  vec2 q=min(p,size-p);
  float edge=min(q.x,q.y), d=-outerDistance(p,size);
  float along=q.x<q.y?p.y:p.x;
  float span=q.x<q.y?size.y:size.x;

  float h=0.0;
  if(d>0.0&&d<37.0) {
    h=1.35;
    h=max(h,roundCord(d-1.2,.95,2.2));
    h=max(h,roundCord(d-5.8,3.2,4.7));
    // Oblique gadrooning across the convex outer moulding.
    if(d>3.0&&d<9.0)h-=pow(.5+.5*cos(along*1.1+d*.67),18.0)*.37;
    h=max(h,roundCord(d-10.2,.65,2.8));
    if(d>11.0&&d<14.5)h=.9;
    float pearl=length(vec2(mod(along,5.0)-2.5,d-12.7));
    h=max(h,roundCord(pearl,.88,2.55));
    h=max(h,roundCord(d-15.1,.56,2.3));
    // Raised rose-and-acanthus work fills the face of the rail itself.
    if(d>16.0&&d<33.2) {
      vec2 frieze=vec2(mod(along,54.0)-27.0,d);
      float stem=24.4+2.2*sin(frieze.x*.116355);
      float chased=roundCord(d-stem,.62,1.7);
      chased=max(chased,acanthus(frieze,vec2(-12,23.5),-1.1,vec2(2.8,9.2))*.62);
      chased=max(chased,acanthus(frieze,vec2(12,25.0),1.1,vec2(2.8,9.2))*.62);
      chased=max(chased,rose(frieze-vec2(0,24.3),5.8)*.66);
      h+=chased;
      h=max(h,roundCord(d-32.4,.44,2.15));
    }
    h=max(h,roundCord(d-35.3,1.45,3.35));
    // A narrow milled edge and tiny cross-cuts surround the broader chased band.
    if(d>34.4&&d<36.1)h-=pow(.5+.5*cos(along*2.3+d*.8),18.0)*.18;
    if(d>22.0&&d<23.0)h-=pow(.5+.5*cos(along*3.1),12.0)*.12;
  }
  float decoration=0.0;
  float ornamentScale=mix(.84,1.0,smoothstep(400.0,750.0,size.x));
  float cornerSpan=153.0*ornamentScale+6.0;
  // Each garland fits a complete interval. The central floral mount never
  // truncates the scrolls or leaves of a neighbouring repeat.
  if(edge>27.0&&edge<72.0) {
    bool horizontal=q.y<=q.x;
    float middleGap=117.0*ornamentScale;
    float start=cornerSpan,end=span-cornerSpan;
    if(horizontal){
      if(along<span*.5)end=span*.5-middleGap;
      else start=span*.5+middleGap;
    }
    float available=end-start;
    if(available>90.0&&along>start&&along<end){
      float period=available/max(1.0,floor(available/146.0));
      vec2 r=vec2((mod(along-start,period)-period*.5)*146.0/period,edge-5.0);
      decoration=floralGarland(r);
    }
  }
  if(q.x<cornerSpan&&q.y<cornerSpan) {
    decoration=max(decoration,cornerBouquet((q-vec2(6.0))/ornamentScale));
  }
  vec2 crest=vec2(p.x-size.x*.5,q.y-6.0)/ornamentScale;
  if(abs(crest.x)<117.0&&crest.y<75.0)decoration=max(decoration,floralCrest(crest));
  // Cast floral mounts stand proud of the moulding, instead of being flattened
  // into its height with a maximum operation. Their gaps expose the rail below.
  h+=decoration*1.22;
  return h;
}
`;
