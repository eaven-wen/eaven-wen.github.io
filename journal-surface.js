window.makePhotoSurface = function makePhotoSurface(container, image) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fn-surface';
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true});
  if (!gl) return null;
  const vertex = `
    attribute vec2 position;
    uniform float bend;
    varying vec2 uv;
    void main() {
      uv = position;
      float x = position.x * 2.0 - 1.0;
      float y = position.y * 2.0 - 1.0;
      float dome = sin(position.x * 3.14159265);
      float perspective = 1.0 + abs(bend) * dome * 0.045;
      gl_Position = vec4(x + bend * dome * 0.025, y * perspective, 0.0, 1.0);
    }`;
  const fragment = `
    precision mediump float;
    uniform sampler2D photo;
    uniform vec4 crop;
    varying vec2 uv;
    void main() {
      gl_FragColor = texture2D(photo, crop.xy + uv * crop.zw);
    }`;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  }
  const vs=compile(gl.VERTEX_SHADER,vertex), fs=compile(gl.FRAGMENT_SHADER,fragment);
  if (!vs || !fs) return null;
  const program=gl.createProgram();
  gl.attachShader(program,vs);
  gl.attachShader(program,fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const vertices=[];
  for(let i=0;i<=40;i++) vertices.push(i/40,0,i/40,1);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const attr=gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  try {
    const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const factor=Math.min(1,maxSize/image.naturalWidth,maxSize/image.naturalHeight);
    let source=image;
    if(factor<1){
      source=document.createElement('canvas');
      source.width=Math.max(1,Math.floor(image.naturalWidth*factor));
      source.height=Math.max(1,Math.floor(image.naturalHeight*factor));
      const context=source.getContext('2d');
      if(!context)return null;
      context.drawImage(image,0,0,source.width,source.height);
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    if(gl.getError()!==gl.NO_ERROR)return null;
  } catch { return null; }
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const bend=gl.getUniformLocation(program,'bend'), crop=gl.getUniformLocation(program,'crop');
  canvas.hidden=true;
  container.append(canvas);
  canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;});
  return {draw(width,height,uv,speed) {
    if(gl.isContextLost() || speed===0) {canvas.hidden=true;return;}
    const dpr=Math.min(devicePixelRatio||1,1.5), w=Math.max(1,Math.round(width*dpr)), h=Math.max(1,Math.round(height*dpr));
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(bend,Math.max(-1,Math.min(1,speed)));
    gl.uniform4f(crop,uv[0],1-uv[1]-uv[3],uv[2],uv[3]);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,vertices.length/2);
    canvas.hidden=false;
    // Fade over the original image as deformation approaches zero.
    canvas.style.opacity=Math.min(1,Math.abs(speed)/.08);
  }};
};
