import { useEffect, useRef } from 'react';
import { mountMetalSurface } from './MetalSurfaceRenderer';

// The local font is converted to a distance field at runtime, solely to model
// lettering into the procedural metal. There are no image assets or downloads.
function letteringField(): { data: Uint8Array; width: number; height: number } {
  const scale=4,width=560*scale,height=118*scale,count=width*height;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true})!;
  context.scale(scale,scale);context.font='400 48px "Pinyon Script"';context.letterSpacing='0px';
  context.textAlign='center';context.fillStyle='white';context.strokeStyle='white';context.lineWidth=.70;context.strokeText('The Word Cabinet',280,76.5);context.fillText('The Word Cabinet',280,76.5);
  const pixels=context.getImageData(0,0,width,height).data;
  const distanceTo=(inside:boolean)=>{
    const field=new Float32Array(count);
    for(let i=0;i<count;i++)field[i]=(pixels[i*4+3]>=128)===inside?0:10000;
    const diagonal=Math.SQRT2;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=y*width+x;let v=field[i];
      if(x)v=Math.min(v,field[i-1]+1);
      if(y){v=Math.min(v,field[i-width]+1);if(x)v=Math.min(v,field[i-width-1]+diagonal);if(x+1<width)v=Math.min(v,field[i-width+1]+diagonal);}
      field[i]=v;
    }
    for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){
      const i=y*width+x;let v=field[i];
      if(x+1<width)v=Math.min(v,field[i+1]+1);
      if(y+1<height){v=Math.min(v,field[i+width]+1);if(x)v=Math.min(v,field[i+width-1]+diagonal);if(x+1<width)v=Math.min(v,field[i+width+1]+diagonal);}
      field[i]=v;
    }
    return field;
  };
  const toInk=distanceTo(true),toEmpty=distanceTo(false),data=new Uint8Array(count*4);
  for(let i=0;i<count;i++){
    const signed=(toEmpty[i]-toInk[i])/scale;
    data[i*4]=Math.round(Math.max(0,Math.min(1,.5+signed/16))*255);
    data[i*4+1]=pixels[i*4+3];data[i*4+2]=0;data[i*4+3]=255;
  }
  return {data,width,height};
}

export function PlaqueSurface(){
  const host=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const element=host.current;if(!element)return;
    let disposed=false;
    let dispose:(()=>void)|undefined;
    const initialize=async()=>{
      await document.fonts.load('400 48px "Pinyon Script"');
      if(disposed)return;
      try{dispose=mountMetalSurface(element,'plaque',letteringField());}
      catch{element.dataset.renderer='css';}
    };
    void initialize().catch(()=>{if(!disposed)element.dataset.renderer='css';});
    return ()=>{disposed=true;dispose?.();};
  },[]);
  return <span ref={host} className="plaque-surface" data-renderer="css" aria-hidden="true"/>;
}
