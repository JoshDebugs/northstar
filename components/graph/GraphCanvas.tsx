"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { GraphLink, GraphNode } from "@/lib/graph";

/* A self-contained force-directed graph — zero deps, canvas-rendered.
   Drag nodes, hover to light up connections, scroll to zoom, click a hub to
   jump to its page. The whole life, laid out as one interconnected web. */

interface SimNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fixed?: boolean;
}

const EDGE = "rgba(20,24,34,0.10)";
const EDGE_DIM = "rgba(20,24,34,0.03)";
const ACCENT = "#6d5efc";

export function GraphCanvas({ nodes, links }: { nodes: GraphNode[]; links: GraphLink[] }) {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d")!;

    // ---- build simulation state ----
    const sim: SimNode[] = nodes.map((n, i) => {
      const a = (i / nodes.length) * Math.PI * 2;
      const r = n.kind === "you" ? 0 : n.kind === "pillar" ? 120 : 180 + Math.random() * 220;
      return {
        ...n,
        x: Math.cos(a) * r + (Math.random() - 0.5) * 40,
        y: Math.sin(a) * r + (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0,
        fixed: n.kind === "you",
      };
    });
    const byId = new Map(sim.map((n) => [n.id, n]));
    const edges = links
      .map((l) => ({ s: byId.get(l.source), t: byId.get(l.target), strength: l.strength }))
      .filter((e): e is { s: SimNode; t: SimNode; strength: number } => !!e.s && !!e.t);

    // adjacency for hover highlighting
    const adj = new Map<string, Set<string>>();
    sim.forEach((n) => adj.set(n.id, new Set()));
    edges.forEach((e) => {
      adj.get(e.s.id)!.add(e.t.id);
      adj.get(e.t.id)!.add(e.s.id);
    });

    // ---- view transform ----
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0,
      H = 0;
    let scale = 1,
      tx = 0,
      ty = 0;

    function resize() {
      const rect = wrap!.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas!.width = W * dpr;
      canvas!.height = H * dpr;
      canvas!.style.width = W + "px";
      canvas!.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    tx = W / 2;
    ty = H / 2;
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const toScreen = (n: { x: number; y: number }) => ({ x: n.x * scale + tx, y: n.y * scale + ty });
    const toWorld = (sx: number, sy: number) => ({ x: (sx - tx) / scale, y: (sy - ty) / scale });

    // ---- interaction ----
    let hover: string | null = null;
    let drag: SimNode | null = null;
    let panning = false;
    let moved = false;
    let last = { x: 0, y: 0 };
    let alpha = 1;
    const reheat = () => (alpha = Math.max(alpha, 0.6));

    function pointerPos(e: { clientX: number; clientY: number }) {
      const r = canvas!.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function pick(sx: number, sy: number): SimNode | null {
      for (let i = sim.length - 1; i >= 0; i--) {
        const n = sim[i];
        const p = toScreen(n);
        const rad = n.val * scale + 6;
        if ((p.x - sx) ** 2 + (p.y - sy) ** 2 <= rad * rad) return n;
      }
      return null;
    }

    function onDown(e: PointerEvent) {
      canvas!.setPointerCapture(e.pointerId);
      const p = pointerPos(e);
      moved = false;
      last = p;
      const n = pick(p.x, p.y);
      if (n) {
        drag = n;
        n.fixed = true;
      } else {
        panning = true;
      }
    }
    function onMove(e: PointerEvent) {
      const p = pointerPos(e);
      if (drag) {
        const w = toWorld(p.x, p.y);
        drag.x = w.x;
        drag.y = w.y;
        drag.vx = drag.vy = 0;
        moved = true;
        reheat();
      } else if (panning) {
        tx += p.x - last.x;
        ty += p.y - last.y;
        last = p;
        moved = true;
      } else {
        const n = pick(p.x, p.y);
        hover = n ? n.id : null;
        canvas!.style.cursor = n ? (n.href ? "pointer" : "grab") : "default";
      }
    }
    function onUp(e: PointerEvent) {
      const p = pointerPos(e);
      if (!moved) {
        const n = pick(p.x, p.y);
        if (n?.href) router.push(n.href);
      }
      if (drag && drag.kind !== "you") drag.fixed = false;
      drag = null;
      panning = false;
    }
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const p = pointerPos(e);
      const f = Math.exp(-e.deltaY * 0.0012);
      const next = Math.min(4, Math.max(0.25, scale * f));
      const k = next / scale;
      tx = p.x - (p.x - tx) * k;
      ty = p.y - (p.y - ty) * k;
      scale = next;
    }
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointerleave", () => (hover = null));
    canvas.addEventListener("wheel", onWheel, { passive: false });

    // ---- physics ----
    function tick() {
      if (alpha > 0.01) {
        // repulsion (charge)
        for (let i = 0; i < sim.length; i++) {
          const a = sim[i];
          for (let j = i + 1; j < sim.length; j++) {
            const b = sim[j];
            let dx = a.x - b.x,
              dy = a.y - b.y;
            let d2 = dx * dx + dy * dy || 0.01;
            const force = (1400 * alpha) / d2;
            const d = Math.sqrt(d2);
            const fx = (dx / d) * force,
              fy = (dy / d) * force;
            a.vx += fx;
            a.vy += fy;
            b.vx -= fx;
            b.vy -= fy;
          }
        }
        // link springs
        for (const e of edges) {
          const target = e.s.kind === "you" || e.t.kind === "you" ? 110 : e.strength > 0.4 ? 70 : 130;
          let dx = e.t.x - e.s.x,
            dy = e.t.y - e.s.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
          const k = ((d - target) / d) * 0.06 * (0.4 + e.strength) * alpha;
          const fx = dx * k,
            fy = dy * k;
          e.s.vx += fx;
          e.s.vy += fy;
          e.t.vx -= fx;
          e.t.vy -= fy;
        }
        // gravity toward centre
        for (const n of sim) {
          n.vx += -n.x * 0.0016 * alpha;
          n.vy += -n.y * 0.0016 * alpha;
        }
        // integrate
        for (const n of sim) {
          if (n.fixed) {
            if (n.kind === "you") {
              n.x = 0;
              n.y = 0;
            }
            n.vx = n.vy = 0;
            continue;
          }
          n.vx *= 0.84;
          n.vy *= 0.84;
          n.x += n.vx;
          n.y += n.vy;
        }
        alpha *= 0.985;
      }
      draw();
      raf = requestAnimationFrame(tick);
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const hi = hover ? adj.get(hover) ?? new Set<string>() : null;

      // edges
      for (const e of edges) {
        const lit = hover ? e.s.id === hover || e.t.id === hover : false;
        const dim = hover ? !lit : false;
        const s = toScreen(e.s),
          t = toScreen(e.t);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.strokeStyle = lit ? "rgba(109,94,252,0.55)" : dim ? EDGE_DIM : EDGE;
        ctx.lineWidth = lit ? 1.5 : 1;
        ctx.stroke();
      }

      // nodes
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const n of sim) {
        const p = toScreen(n);
        const r = n.val * scale;
        const active = !hover || n.id === hover || (hi && hi.has(n.id));
        ctx.globalAlpha = active ? 1 : 0.22;

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.fill();
        // halo ring
        ctx.lineWidth = n.kind === "you" ? 3 : 1.5;
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.stroke();
        if (n.id === hover) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 3.5, 0, Math.PI * 2);
          ctx.strokeStyle = ACCENT;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // labels
        const showLabel =
          n.kind === "you" || n.kind === "pillar" || scale > 1.25 || n.id === hover || (hi && hi.has(n.id));
        if (showLabel) {
          const fs = n.kind === "you" ? 15 : n.kind === "pillar" ? 13 : 11;
          ctx.font = `${n.kind === "event" ? 400 : 600} ${fs}px Inter, system-ui, sans-serif`;
          const ly = p.y + r + fs * 0.9 + 2;
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = "rgba(255,255,255,0.95)";
          ctx.strokeText(n.label, p.x, ly);
          ctx.fillStyle = active ? "#20242e" : "rgba(32,36,46,0.5)";
          ctx.fillText(n.label, p.x, ly);
        }
        ctx.globalAlpha = 1;
      }
    }

    let raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [nodes, links, router]);

  return (
    <div ref={wrapRef} className="absolute inset-0 touch-none">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
