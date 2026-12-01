"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { sizeOf, type Mesh } from "@/lib/signage/mesh";

/**
 * An STL / 3MF viewer drawn with plain WebGL (no extra libraries): drag to rotate, scroll or buttons to zoom,
 * the model's real size in millimetres underneath. Shaded in the brand orange on a light floor.
 */
const VS = `attribute vec3 p;attribute vec3 n;uniform mat4 m;uniform mat4 pr;varying vec3 vn;void main(){vn=mat3(m)*n;gl_Position=pr*m*vec4(p,1.0);}`;
const FS = `precision mediump float;varying vec3 vn;uniform vec3 c;void main(){vec3 l=normalize(vec3(0.4,0.7,0.9));float d=max(dot(normalize(vn),l),0.0);gl_FragColor=vec4(c*(0.32+0.75*d),1.0);}`;

type M4 = Float32Array;
const mul = (a: M4, b: M4) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
const rotX = (t: number) => new Float32Array([1, 0, 0, 0, 0, Math.cos(t), Math.sin(t), 0, 0, -Math.sin(t), Math.cos(t), 0, 0, 0, 0, 1]);
const rotY = (t: number) => new Float32Array([Math.cos(t), 0, -Math.sin(t), 0, 0, 1, 0, 0, Math.sin(t), 0, Math.cos(t), 0, 0, 0, 0, 1]);
const trans = (x: number, y: number, z: number) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const scale = (s: number) => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
const persp = (fov: number, asp: number, near: number, far: number) => { const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far); return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]); };

export function ModelViewer({ mesh }: { mesh: Mesh }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({ rx: -0.9, ry: 0.6, zoom: 1 });
  const draw = useRef<() => void>(() => {});
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const cv = canvas.current!;
    const gl = cv.getContext("webgl", { antialias: true });
    if (!gl) { setFailed(true); return; }
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    // model space: Z up (printer) → Y up (screen), centred, scaled to fit
    const P = mesh.positions, N = new Float32Array(P.length), V = new Float32Array(P.length);
    const c = [(mesh.min[0] + mesh.max[0]) / 2, (mesh.min[1] + mesh.max[1]) / 2, (mesh.min[2] + mesh.max[2]) / 2];
    const span = Math.max(mesh.max[0] - mesh.min[0], mesh.max[1] - mesh.min[1], mesh.max[2] - mesh.min[2]) || 1;
    for (let i = 0; i < P.length; i += 3) { V[i] = (P[i] - c[0]) / span; V[i + 1] = (P[i + 2] - c[2]) / span; V[i + 2] = -(P[i + 1] - c[1]) / span; }
    for (let i = 0; i < V.length; i += 9) {
      const ux = V[i + 3] - V[i], uy = V[i + 4] - V[i + 1], uz = V[i + 5] - V[i + 2], vx = V[i + 6] - V[i], vy = V[i + 7] - V[i + 1], vz = V[i + 8] - V[i + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let k = 0; k < 9; k += 3) { N[i + k] = nx; N[i + k + 1] = ny; N[i + k + 2] = nz; }
    }
    const buf = (data: Float32Array, name: string) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const loc = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0); };
    buf(V, "p"); buf(N, "n");
    gl.enable(gl.DEPTH_TEST);
    const um = gl.getUniformLocation(prog, "m"), up = gl.getUniformLocation(prog, "pr"), uc = gl.getUniformLocation(prog, "c");
    gl.uniform3f(uc, 0.949, 0.42, 0.129);
    draw.current = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0.957, 0.957, 0.961, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const v = view.current;
      const model = mul(trans(0, 0, -2.4 / v.zoom), mul(rotX(v.rx), mul(rotY(v.ry), scale(1))));
      gl.uniformMatrix4fv(um, false, model); gl.uniformMatrix4fv(up, false, persp(0.8, w / Math.max(h, 1), 0.01, 50));
      gl.drawArrays(gl.TRIANGLES, 0, V.length / 3);
    };
    draw.current();
    let drag: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (!drag) return; view.current.ry += (e.clientX - drag.x) * 0.01; view.current.rx += (e.clientY - drag.y) * 0.01; drag = { x: e.clientX, y: e.clientY }; draw.current(); };
    const up2 = () => { drag = null; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); view.current.zoom = Math.min(4, Math.max(0.4, view.current.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); draw.current(); };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up2); cv.addEventListener("wheel", wheel, { passive: false });
    const ro = new ResizeObserver(() => draw.current()); ro.observe(cv);
    return () => { cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up2); cv.removeEventListener("wheel", wheel); ro.disconnect(); };
  }, [mesh]);
  const s = sizeOf(mesh);
  const btn = "flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--paper)] text-[var(--ink)] ring-1 ring-[var(--line)] hover:bg-[var(--mist)]";
  const set = (f: (v: typeof view.current) => void) => { f(view.current); draw.current(); };
  return (
    <div className="relative overflow-hidden rounded-xl bg-[var(--mist)] ring-1 ring-[var(--line)]">
      {failed ? <div className="flex aspect-[4/3] items-center justify-center p-6 text-center text-[0.875rem] text-[var(--muted)]">Your browser can&rsquo;t show 3D here, but your model is loaded.</div>
        : <canvas ref={canvas} className="block aspect-[4/3] w-full cursor-grab touch-none active:cursor-grabbing" role="img" aria-label={`3D preview of your model, ${s.x} by ${s.y} by ${s.z} millimetres. Drag to rotate.`} />}
      <div className="absolute left-3 top-3 flex flex-col gap-2">
        <button type="button" className={btn} aria-label="Reset view" onClick={() => set((v) => { v.rx = -0.9; v.ry = 0.6; v.zoom = 1; })}><RotateCcw className="h-4 w-4" /></button>
        <button type="button" className={btn} aria-label="Zoom in" onClick={() => set((v) => { v.zoom = Math.min(4, v.zoom * 1.2); })}><ZoomIn className="h-4 w-4" /></button>
        <button type="button" className={btn} aria-label="Zoom out" onClick={() => set((v) => { v.zoom = Math.max(0.4, v.zoom / 1.2); })}><ZoomOut className="h-4 w-4" /></button>
        <button type="button" className={btn} aria-label="Fit" onClick={() => set((v) => { v.zoom = 1; })}><Maximize2 className="h-4 w-4" /></button>
      </div>
      <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--paper)] px-3 py-1 text-[0.8125rem] font-medium tabular-nums text-[var(--ink)] ring-1 ring-[var(--line)]">{s.x} × {s.y} × {s.z} mm</p>
    </div>
  );
}
