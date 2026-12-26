// Pack the narrow crops into one texture. Every curved strip in a frame can
// then share one vertex upload and one draw, including its original colour grade.
window.createCompactStrip = function(stage, frames, images) {
  const canvas=document.createElement('canvas');
  canvas.className='fn-compact-strip';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:false,stencil:false});
  if(!gl)return null;
  const program=gl.createProgram();
  function shader(type,code){
    const shader=gl.createShader(type);gl.shaderSource(shader,code);
    gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 position, samplePoint;
    attribute vec4 grade;
    attribute vec2 wash;
    varying vec3 sampleAt;
    varying vec4 tint;
    varying vec2 veil;
    void main(){
      gl_Position=vec4(position.xy,0.,position.z);
      sampleAt=samplePoint;tint=grade;veil=wash;
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    uniform sampler2D atlas;
    uniform float movement;
    varying vec3 sampleAt;
    varying vec4 tint;
    varying vec2 veil;
    void main(){
      vec3 rgb=texture2D(atlas,sampleAt.xy).rgb;
      vec3 gray=vec3(.213,.715,.072);
      vec3 ink=mix(vec3(dot(rgb,gray)),rgb,tint.x);
      vec3 warm=vec3(dot(ink,vec3(.393,.769,.189)),dot(ink,vec3(.349,.686,.168)),dot(ink,vec3(.272,.534,.131)));
      ink=(mix(ink,warm,veil.y)-.5)*tint.y+.5;
      ink=mix(ink*tint.z,vec3(1.),veil.x);
      float relief=sampleAt.z, shoulder=movement*(1.-relief)*tint.w;
      ink=mix(ink,vec3(dot(ink,gray)),shoulder*.48)*(1.-shoulder*.14);
      gl_FragColor=vec4(mix(ink,rgb,relief*tint.w),1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  const movement=gl.getUniformLocation(program,'movement');
  const maxSteps=19,stride=12;
  const vertices=new Float32Array(frames.length*(maxSteps+1)*2*stride);
  const indices=new Uint16Array(frames.length*maxSteps*6);
  for(let i=0;i<frames.length;i++){
    const start=i*(maxSteps+1)*2;
    for(let k=0;k<maxSteps;k++){
      const a=start+2*k;
      indices.set([a,a+1,a+2,a+2,a+1,a+3],6*(i*maxSteps+k));
    }
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW);
  for(const [name,size,offset] of [['position',3,0],['samplePoint',3,3],['grade',4,6],['wash',2,10]]){
    const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride*4,4*offset);
  }
  const cols=Math.ceil(Math.sqrt(frames.length)),rows=Math.ceil(frames.length/cols);
  const side=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const tw=Math.min(160,Math.floor(side/cols)),th=Math.min(592,Math.floor(side/rows));
  const aw=cols*tw,ah=rows*th;
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,aw,ah,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  const tile=document.createElement('canvas');tile.width=tw;tile.height=th;
  const ctx=tile.getContext('2d'), keys=[];
  let width,height,used=0,lost=false;
  stage.append(canvas);
  canvas.addEventListener('webglcontextlost',()=>{lost=true;canvas.hidden=true;stage.querySelectorAll('[data-meshed]').forEach(b=>b.removeAttribute('data-meshed'));});
  function key(w,h,letter){return Math.round(w/h*10000)+'/'+Math.round(letter/h*1000);}
  return {
    prepare(i,w,h,letter){
      const img=images[i], f=frames[i],k=key(w,h,letter);
      if(lost||keys[i]===k||(img&&(!img.complete||!img.naturalWidth)))return;
      ctx.setTransform(tw/w,0,0,th/h,0,0);ctx.fillStyle=f.plate||f.ground;ctx.fillRect(0,0,w,h);
      if(img){
        const [l,t,cw,ch]=f.crop||[0,0,1,1],[fx,fy]=f.focus||[.5,.5];
        const iw=img.naturalWidth,ih=img.naturalHeight,s=Math.max(w/(iw*cw),h/(ih*ch));
        ctx.drawImage(img,l*iw+(iw*cw-w/s)*fx,t*ih+(ih*ch-h/s)*fy,w/s,h/s,0,0,w,h);
      }else if(f.glyph){
        ctx.font='italic '+letter+'px Georgia';ctx.textAlign='left';ctx.fillStyle=f.ink;
        // Match .fn-art's intrinsic grid width, tracking and optical offset.
        // Centring by the crop's width instead would shift the glyph at drag start.
        const m=ctx.measureText(f.glyph);
        const left=Math.max(0,(w-(m.width-.09*letter))/2)-.04*letter;
        ctx.fillText(f.glyph,left,h/2+(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2);
      }
      gl.texSubImage2D(gl.TEXTURE_2D,0,(i%cols)*tw,Math.floor(i/cols)*th,gl.RGBA,gl.UNSIGNED_BYTE,tile);
      keys[i]=k;
    },
    begin(w,h,cardHeight,depth,maxDepth){
      if(lost)return false;
      width=w;height=Math.min(h,Math.ceil(cardHeight/(1-maxDepth))+4);
      const ratio=Math.min(devicePixelRatio,1.5),pw=Math.round(w*ratio),ph=Math.round(height*ratio);
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;canvas.style.height=height+'px';gl.viewport(0,0,pw,ph);}
      canvas.hidden=false;used=0;gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(movement,Math.min(1,depth*2.5));return true;
    },
    hide(){if(!canvas.hidden)canvas.hidden=true;},
    draw(i,x,w,h,letter,focal,depthAt,faceWidth,edgeLift,sat,contrast,brightness,mix,wash,sepia){
      if(lost||keys[i]!==key(w,h,letter))return false;
      const u0=((i%cols)*tw+.5)/aw,v0=(Math.floor(i/cols)*th+.5)/ah;
      let n=used*(maxSteps+1)*2*stride;
      for(let k=0;k<=maxSteps;k++){
        const t=k/maxSteps,offset=(t-.5)*w,world=x+offset*faceWidth;
        const relief=depthAt(world)/focal,z=relief+offset*edgeLift/focal;
        for(let s=0;s<2;s++){
          vertices[n++]=2*world/width;vertices[n++]=(1-2*s)*h/height;vertices[n++]=1-z;
          vertices[n++]=u0+t*(tw-1)/aw;vertices[n++]=v0+s*(th-1)/ah;vertices[n++]=Math.min(.75,relief*3.5);
          vertices[n++]=sat;vertices[n++]=contrast;vertices[n++]=brightness;vertices[n++]=mix;
          vertices[n++]=wash;vertices[n++]=sepia;
        }
      }
      used++;return true;
    },
    end(){
      if(!used)return;
      gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices.subarray(0,used*(maxSteps+1)*2*stride));
      gl.drawElements(gl.TRIANGLES,used*maxSteps*6,gl.UNSIGNED_SHORT,0);
    }
  };
};
