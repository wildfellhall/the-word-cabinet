
export const plaqueRelief = `
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float segment(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));}
float cord(float d,float width,float height){float raisedWidth=width*(height>1.4&&width<1.1?1.22:1.0);float t=clamp(abs(d)/raisedWidth,0.0,1.0);return sqrt(max(0.0,1.0-t*t))*height;}
float curve(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){
  float distance=1000.0;vec2 last=a;
  for(int i=1;i<=12;i++){float t=float(i)/12.0,s=1.0-t;vec2 next=s*s*s*a+3.0*s*s*t*b+3.0*s*t*t*c+t*t*t*d;distance=min(distance,segment(p,last,next));last=next;}
  return distance;
}
float leaf(vec2 p,vec2 center,float angle,vec2 size){
  p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*(p-center);
  float t=p.y/size.y;if(abs(t)>=1.0)return 0.0;
  float envelope=pow(1.0-t*t,.64),width=size.x*envelope*(.9+.1*cos(t*18.0));
  float across=abs(p.x)/width;if(across>=1.0)return 0.0;
  float h=3.6*pow(1.0-across*across,.6)*sqrt(envelope);
  h-=exp(-abs(p.x)*3.0)*.65;
  h-=pow(.5+.5*cos(p.y*2.6-abs(p.x)*1.7),14.0)*.28;
  h-=exp(-pow((across-.78)/.075,2.0))*.18*envelope;
  return max(0.0,h);
}
float rose(vec2 p,float radius){
  float r=length(p),a=atan(p.y,p.x),edge=radius*(.90+.09*cos(a*5.0+.4));
  if(r>edge)return 0.0;
  float h=.55+1.5*sqrt(max(0.0,1.0-pow(r/edge,2.0)));
  float petal=r-radius*(.74+.10*cos(a*5.0+.4));
  h+=cord(petal,radius*.15,1.3);h-=exp(-pow((petal+radius*.09)/.27,2.0))*.46;
  vec2 q=p-vec2(radius*.07,-radius*.05);
  float inner=length(q)-radius*(.45+.09*cos(atan(q.y,q.x)*4.0+1.2));
  h+=cord(inner,radius*.12,1.5);h-=exp(-pow((inner+radius*.08)/.24,2.0))*.48;
  h-=pow(.5+.5*cos(a*23.0+r*.8),20.0)*.14*smoothstep(radius*.35,radius*.85,r);
  h=max(h,cord(length(p)-radius*(.16+.035*cos(a*3.0)),radius*.08,3.7));
  return max(0.0,h);
}
float ornament(vec2 p){
  vec2 q=vec2(min(p.x,560.0-p.x),p.y);
  float h=0.0;
  if(q.x<114.0){
    h=cord(curve(q,vec2(88,42),vec2(72,25),vec2(49,31),vec2(52,53)),1.15,3.2);
    h=max(h,cord(curve(q,vec2(53,55),vec2(33,71),vec2(17,60),vec2(24,47)),1.0,2.8));
    h=max(h,cord(curve(q,vec2(24,47),vec2(32,36),vec2(43,49),vec2(32,54)),.77,2.45));
    h=max(h,cord(curve(q,vec2(83,81),vec2(65,101),vec2(43,79),vec2(53,67)),1.0,2.8));
    h=max(h,cord(curve(q,vec2(48,48),vec2(32,24),vec2(12,38),vec2(17,49)),.63,2.15));
    h=max(h,cord(curve(q,vec2(53,73),vec2(28,91),vec2(16,68),vec2(24,62)),.72,2.2));
    h=max(h,cord(curve(q,vec2(67,40),vec2(57,19),vec2(80,19),vec2(85,30)),.63,2.2));
    h=max(h,cord(curve(q,vec2(75,77),vec2(90,70),vec2(97,86),vec2(85,91)),.46,1.8));
    h=max(h,cord(curve(q,vec2(39,65),vec2(30,61),vec2(29,73),vec2(37,74)),.42,1.7));
    h=max(h,leaf(q,vec2(35,33),-.85,vec2(3.8,11.2)));
    h=max(h,leaf(q,vec2(34,82),.75,vec2(3.8,11.0)));
    h=max(h,leaf(q,vec2(62,27),-.57,vec2(3.1,8.4)));
    h=max(h,leaf(q,vec2(76,91),.90,vec2(3.3,9.0)));
    h=max(h,leaf(q,vec2(83,33),1.1,vec2(2.1,6.4)));
    h=max(h,rose(q-vec2(53,60),11.5));
    h=max(h,cord(length(q-vec2(18,58)),1.4,2.8));
  }
  vec2 crown=vec2(abs(p.x-280.0),p.y);
  if(crown.x<47.0&&p.y<24.0){
    h=max(h,cord(curve(crown,vec2(7,17),vec2(15,6),vec2(31,8),vec2(39,19)),.76,2.35));
    h=max(h,rose(p-vec2(280,15),6.5));
    h=max(h,leaf(crown,vec2(23,14),1.12,vec2(2.2,6.7)));
  }
  if(p.x>109.0&&p.x<451.0){
    vec2 rim=vec2(mod(p.x-112.0,28.0)-14.0,min(p.y,121.0-p.y));
    if(rim.y<33.0&&rim.y>17.0){
      float stem=25.2+1.65*sin(rim.x*.2244);
      float g=cord(rim.y-stem,.46,1.5);
      g=max(g,leaf(rim,vec2(-6,24.8),-.94,vec2(1.6,4.8)));
      g=max(g,leaf(rim,vec2(6,25.2),.94,vec2(1.6,4.8)));
      g=max(g,rose(rim-vec2(0,25.1),2.7));
      h=max(h,g);
    }
  }
  return h;
}
float outline(vec2 p){
  vec2 q=abs(p-vec2(280.0,60.5));
  vec2 box=q-vec2(175.0,29.0);
  float body=length(max(box,0.0))+min(max(box.x,box.y),0.0)-13.0;
  float shoulder=length(vec2(q.x-191.0,q.y))-24.5;
  // Joined concave and convex shoulders give the cast metal a continuous contour.
  float blend=clamp(.5+.5*(shoulder-body)/7.0,0.0,1.0);
  return mix(shoulder,body,blend)-7.0*blend*(1.0-blend);
}
float letterDistance(vec2 p){return (texture2D(uLettering,p/vec2(560.0,118.0)).r-.5)*16.0;}
float heightAt(vec2 p){
  float d=-outline(p);
  float decoration=ornament(p);
  if(d<=0.0)return decoration;
  vec2 q=p-vec2(280.0,60.5);
  // A convex face is recessed behind a rolled, beaded, and steeply bevelled rim.
  float face=2.45+1.65*max(0.0,1.0-pow(q.y/34.0,2.0))*(1.0-.28*pow(q.x/205.0,2.0));
  float h=mix(1.0,face,smoothstep(8.7,13.0,d));
  h=max(h,cord(d-2.0,1.8,3.6));
  h=max(h,cord(d-7.8,1.85,4.7));
  h=max(h,cord(d-10.3,.50,3.45));
  if(d>3.8&&d<6.7){
    float along=abs(q.x)<181.0?p.x:p.y;
    h=max(h,cord(length(vec2(mod(along-112.0,7.0)-3.5,d-5.1)),.78,2.7));
  }
  // A fine incised sight line and hand-chased flourishes border the lettering.
  h-=cord(d-14.1,.32,.42);
  if(d>1.2&&d<3.1){
    float along=abs(q.x)<181.0?p.x:p.y;
    h-=pow(.5+.5*cos(along*2.3+d*.7),16.0)*.19;
  }
  if(d>13.0){
    vec2 side=vec2(abs(q.x),q.y);
    float tendril=length((side-vec2(171.5,-18.2))/vec2(6.0,2.5))-1.0;
    h-=cord(tendril,.15,.33);
    // Burnished raised script follows the worked field, with a small bevel.
    float lettering=smoothstep(-.24,.68,letterDistance(p));
    h+=lettering*1.15;
  }
  h+=decoration*.50;
  return max(0.0,h)*smoothstep(0.0,.55,d);
}
`;
