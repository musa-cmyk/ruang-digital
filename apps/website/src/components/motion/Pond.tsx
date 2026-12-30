'use client';

import { useEffect, useRef } from 'react';

const DROPS = 12;
const LIFE = 2.6;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
/** Rings spread from each drop; their slope decides where the lime catches light and where it falls in shade. */
const FRAGMENT = `precision highp float;
uniform vec2 size;uniform float time,scale;uniform vec4 drops[${DROPS}];
void main(){
  vec2 at=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/scale;vec2 slope=vec2(0.);float calm=0.;
  for(int i=0;i<${DROPS};i++){
    vec4 d=drops[i];float age=time-d.z;
    if(d.w<=0.||age<0.||age>${LIFE.toFixed(1)})continue;
    vec2 away=at-d.xy;float far=length(away)+.001;float ring=far-age*230.;
    float fade=pow(1.-age/${LIFE.toFixed(1)},2.)*d.w;
    slope+=away/far*cos(ring*.115)*exp(-ring*ring*.00042)*fade*1.55;calm+=fade;
  }
  calm=min(calm,1.);
  vec2 q=at*.021+vec2(sin(at.y*.013+time*.9),cos(at.x*.011-time*.8))*1.4;
  slope+=calm*.13*vec2(sin(q.y*1.9+q.x*.7+time*1.6),cos(q.x*2.3-q.y*.9-time*1.4));
  float light=dot(slope,vec2(-.55,-.83));
  vec3 lime=vec3(.6392,1.,.2471);
  vec3 c=mix(lime,vec3(.93,1.,.80),smoothstep(.04,.95,light)*.9);
  c=mix(c,vec3(.45,.83,.10),smoothstep(.04,.95,-light)*.62);
  gl_FragColor=vec4(c,1.);
}`;

/** The lime panel as a water surface. It answers the pointer or a finger, then goes still and stops drawing. */
function fill(canvas: HTMLCanvasElement): (() => void) | undefined {
  const panel = canvas.parentElement!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return; // The plain lime panel stays.
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const [uSize, uTime, uScale, uDrops] = [uniform('size'), uniform('time'), uniform('scale'), uniform('drops')];

  const drops = new Float32Array(DROPS * 4);
  const start = performance.now();
  const now = () => (performance.now() - start) / 1000;
  let next = 0;
  let frame = 0;
  let lastDrop = -LIFE;
  let visible = false;
  let last = { x: -999, y: -999 };
  const scale = Math.min(window.devicePixelRatio || 1, 1.5);

  const draw = () => {
    frame = 0;
    gl.uniform2f(uSize, canvas.width, canvas.height);
    gl.uniform1f(uTime, now());
    gl.uniform1f(uScale, scale);
    gl.uniform4fv(uDrops, drops);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (visible && now() - lastDrop < LIFE) frame = requestAnimationFrame(draw);
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const drop = (x: number, y: number, force: number) => {
    drops.set([x, y, now(), force], (next++ % DROPS) * 4);
    lastDrop = now();
    wake();
  };
  const fit = () => {
    canvas.width = Math.round(panel.clientWidth * scale);
    canvas.height = Math.round(panel.clientHeight * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    wake();
  };
  const spot = (event: PointerEvent) => { const box = panel.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; };
  const move = (event: PointerEvent) => {
    const at = spot(event);
    if (Math.hypot(at.x - last.x, at.y - last.y) < 46) return;
    last = at;
    drop(at.x, at.y, 0.42);
  };
  const press = (event: PointerEvent) => { const at = spot(event); drop(at.x, at.y, 1); };

  // A few drops fall when the panel comes into view, so phones see the water too.
  let timers: ReturnType<typeof setTimeout>[] = [];
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting;
    timers.forEach(clearTimeout);
    timers = [];
    if (visible) [[0.16, 0.3], [0.86, 0.62], [0.3, 0.84], [0.72, 0.18]].forEach(([x, y], index) => timers.push(setTimeout(() => drop(panel.clientWidth * x!, panel.clientHeight * y!, 0.9), 150 + index * 520)));
  }, { threshold: 0.35 });
  const size = new ResizeObserver(fit);
  const lost = () => { canvas.hidden = true; };
  size.observe(panel);
  watcher.observe(panel);
  panel.addEventListener('pointermove', move);
  panel.addEventListener('pointerdown', press);
  canvas.addEventListener('webglcontextlost', lost);
  return () => {
    cancelAnimationFrame(frame);
    timers.forEach(clearTimeout);
    size.disconnect();
    watcher.disconnect();
    panel.removeEventListener('pointermove', move);
    panel.removeEventListener('pointerdown', press);
    canvas.removeEventListener('webglcontextlost', lost);
  };
}

export function Pond() {
  const ref = useRef<HTMLCanvasElement>(null);
  // Nothing is prepared until the panel is almost in view, so opening a page stays light.
  useEffect(() => {
    let empty: (() => void) | undefined;
    const near = new IntersectionObserver(([entry]) => { if (entry!.isIntersecting) { near.disconnect(); empty = fill(ref.current!); } }, { rootMargin: '400px' });
    near.observe(ref.current!);
    return () => { near.disconnect(); empty?.(); };
  }, []);
  return <canvas ref={ref} className="pond" aria-hidden="true" />;
}
