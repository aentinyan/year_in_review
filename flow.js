// Two independent flowing backgrounds. Only visible posters need to draw.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const vertex = 'attribute vec2 point; varying vec2 uv; void main(){ uv=point*.5+.5; gl_Position=vec4(point,0.,1.); }';
  const fragment = `
    precision highp float;
    uniform float t;
    varying vec2 uv;
    float ribbon(float x,float k){return exp(-abs(x)*k);}
    void main() {
      vec2 p = (uv - .5) * vec2(2.48,1.395);
      vec2 q = p;
      for(int i=1; i<=4; i++){
        float f = float(i);
        q += .35/f * vec2(cos(2.2*f*q.y + t + .8*f),
                           sin(1.7*f*q.x - t*.87 + .2*f));
      }
      float dist = q.y + .23*cos(2.0*q.x+t*.62) + .18;
      float u = sin(3.3*dist + .75*sin(3.*q.x + t*.6));
      float v = cos(q.x*2.7 + q.y*2. + sin(t*.6));
      vec3 pine = vec3(.018,.68,.56);
      vec3 berry = vec3(.74,.045,.27);
      vec3 ice = vec3(.27,.40,.84);
      vec3 c = mix(pine,berry,smoothstep(-.65,.55,v));
      c = mix(c,ice,smoothstep(.15,.95,cos(q.y*3.+q.x*1.7+t*.42)));
      float waves = .68*ribbon(u,3.2) + .34*ribbon(u+.25,7.5) + .31*ribbon(u-.13,18.);
      float light = .27+.73*smoothstep(-.97,.45,sin(2.5*q.x+q.y*2.4-t*.66));
      vec3 col = c*(waves*light + .065*ribbon(u-.3,2.));
      col += vec3(.74,.52,.33)*ribbon(u+.42,24.) * .24*light;
      col *= .42+.58*smoothstep(.02,.24,uv.y);
      gl_FragColor = vec4(col,1.);
    }`;
  function install(canvas,seed) {
    const gl = canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
    if (!gl) { canvas.hidden = true; return; }
    const program = gl.createProgram();
    function attach(type,source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
    }
    attach(gl.VERTEX_SHADER,vertex);
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) { canvas.hidden = true; return; }
    gl.useProgram(program);
    const loc = gl.getAttribLocation(program,'point');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    const time = gl.getUniformLocation(program,'t');
    let running = false, frame, last = -Infinity;
    function draw(now) {
      if (!running) return;
      if (now-last > 32) {
        const w = Math.min(960,canvas.clientWidth);
        if (w !== canvas.width || canvas.height !== Math.round(w * 9/16)) {
          canvas.width = w;
          canvas.height = Math.round(w * 9/16);
          gl.viewport(0,0,w,canvas.height);
        }
        gl.uniform1f(time,seed+now*.00023);
        gl.drawArrays(gl.TRIANGLES,0,3);
        last = now;
      }
      if (!reduced.matches) frame = requestAnimationFrame(draw);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      last = -Infinity;
      if (running) frame = requestAnimationFrame(draw);
    }
    new IntersectionObserver(entries=>{
      running=entries[0].isIntersecting;
      refresh();
    }).observe(canvas);
    reduced.addEventListener('change',refresh);
    window.addEventListener('resize',refresh);
  }
  document.querySelectorAll('.poster canvas').forEach((canvas,i)=>install(canvas,.71+i*4));
})();
