// One transparent drawing surface for the moving photo strip. The original
// buttons remain the accessible hit targets and the fallback for lost contexts.
window.createJournalMesh = function(stage, schedule) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fn-mesh';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha:true, antialias:true, depth:false, stencil:false });
  if (!gl) return null;
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec3 screen;
    attribute vec3 samplePoint;
    varying vec2 uv;
    varying float relief;
    void main() {
      gl_Position = vec4(screen.xy, 0., screen.z);
      uv = samplePoint.xy;
      relief = samplePoint.z;
    }`);
  attach(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec2 uv;
    varying float relief;
    uniform sampler2D picture;
    uniform vec4 tone;
    uniform vec3 paper;
    uniform float wash, sepia, motion;
    void main() {
      vec3 src = texture2D(picture, clamp(uv, 0., 1.)).rgb;
      vec3 ink = mix(vec3(dot(src,vec3(.213,.715,.072))),src,tone.x);
      vec3 warm = vec3(dot(ink,vec3(.393,.769,.189)),dot(ink,vec3(.349,.686,.168)),dot(ink,vec3(.272,.534,.131)));
      ink = (mix(ink,warm,sepia) - .5) * tone.y + .5;
      ink = mix(ink*tone.z,paper,wash);
      float shoulder = motion*(1.-relief)*tone.w;
      ink=mix(ink,vec3(dot(ink,vec3(.213,.715,.072))),shoulder*.48)*(1.-shoulder*.14);
      gl_FragColor = vec4(mix(ink,src,relief*tone.w),1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name,offset] of [['screen',0],['samplePoint',12]]) {
    const attribute=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute,3,gl.FLOAT,false,24,offset);
  }
  const uniform=Object.fromEntries(['tone','paper','wash','sepia','motion'].map(name=>[name,gl.getUniformLocation(program,name)]));
  const textures=new Map(), vertices=new Float32Array(2*65*6);
  gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW);
  const maxSize=Math.min(3072,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  let width=0,height=0;
  function texture(source) {
    // JPEG dimensions arrive before the scan is usable as a cached texture.
    if(source instanceof HTMLImageElement&&(!source.complete||!source.naturalWidth))return null;
    const key=source.currentSrc || source;
    if(textures.has(key))return textures.get(key);
    let bitmap=source;
    const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
    if(Math.max(w,h)>maxSize){
      bitmap=document.createElement('canvas');
      const ratio=maxSize/Math.max(w,h);
      bitmap.width=Math.max(1,Math.floor(w*ratio));bitmap.height=Math.max(1,Math.floor(h*ratio));
      bitmap.getContext('2d').drawImage(source,0,0,bitmap.width,bitmap.height);
    }
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    try {gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bitmap);}
    catch {gl.deleteTexture(tex);textures.set(key,null);return null;}
    textures.set(key,tex);return tex;
  }
  canvas.hidden=true;
  stage.append(canvas);
  canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;stage.querySelectorAll('[data-meshed]').forEach(b=>b.removeAttribute('data-meshed'));schedule();});
  return {
    prepare:texture,
    begin(w,h,active,paper,motion){
      canvas.hidden=!active||gl.isContextLost();
      if(canvas.hidden)return false;
      width=w;height=h;
      const dpr=Math.min(devicePixelRatio,2);
      const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;gl.viewport(0,0,pw,ph);}
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(uniform.paper,paper[0]/255,paper[1]/255,paper[2]/255);
      gl.uniform1f(uniform.motion,Math.min(1,motion));
      return true;
    },
    draw(source,x,w,h,uv,depthAt,focal,faceWidth,edgeLift,sat,contrast,brightness,wash,sepia,lightMix){
      const tex=texture(source);
      if(!tex)return false;
      gl.bindTexture(gl.TEXTURE_2D,tex);
      const steps=19;
      let cursor=0;
      for(let i=0;i<=steps;i++){
        const t=i/steps, offset=(t-.5)*w, worldX=x+offset*faceWidth, depth=depthAt(worldX);
        for(let side=0;side<2;side++){
          vertices[cursor++]=2*worldX/width;
          vertices[cursor++]=(1-2*side)*h/height;
          vertices[cursor++]=1-(depth+offset*edgeLift)/focal;
          vertices[cursor++]=uv[0]+t*uv[2];
          vertices[cursor++]=uv[1]+side*uv[3];
          vertices[cursor++]=Math.min(.75,Math.max(0,depth/focal*3.5));
        }
      }
      gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices.subarray(0,cursor));
      gl.uniform4f(uniform.tone,sat,contrast,brightness,lightMix);
      gl.uniform1f(uniform.wash,wash);gl.uniform1f(uniform.sepia,sepia);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,2*(steps+1));return true;
    }
  };
};
