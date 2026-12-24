"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  FLYING_ICONS,
  PERSPECTIVE,
  iconTransform,
  stepIcon,
  targetPosition,
  type IconState
} from "../flying-icons";
import type { IconMesh } from "../icon-models";
import type { IconPainter } from "../icon-scene";
import styles from "./FlyingIconStage.module.css";

const IDLE_SPREAD = 1;
const FOLLOW_SPREAD = 0.46;
const CARD_TILT_DEGREES = 14;
const REST = { x: 0, y: 0, z: 0 };

function buildModels(worker: Worker): Promise<IconMesh[]> {
  return new Promise((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<IconMesh[]>) => resolve(event.data);
    worker.onerror = () => reject(new Error("Could not build the 3D icons"));
  });
}

/** Music icons that fly in 3D and chase the pointer behind `children`. */
export default function FlyingIconStage({ children }: { children: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const iconRefs = useRef<(HTMLImageElement | null)[]>([]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let painter: IconPainter | null = null;
    let cancelled = false;
    let stop = () => {};
    const restart = () => {
      stop();
      stop = reducedMotion.matches ? showStill() : fly();
    };
    const start = (mode: "glass" | "images") => {
      stage.dataset.icons = mode;
      restart();
    };
    const useImages = () => {
      painter?.dispose();
      painter = null;
      if (cancelled) return;
      // Fetched only now: most visitors get the 3D models and never need them.
      iconRefs.current.forEach((node, index) => {
        if (node) node.src = `/icons3d/${FLYING_ICONS[index].name}.webp`;
      });
      start("images");
    };
    const resize = new ResizeObserver(() => painter?.resize(viewport()));

    // three.js is only for decoration, so it loads after the page is usable.
    let worker: Worker | undefined;
    const load = async () => {
      worker = new Worker(new URL("../icon-models.worker.ts", import.meta.url), { type: "module" });
      return Promise.all([import("../icon-scene"), buildModels(worker)]);
    };
    load()
      .then(([{ createIconScene }, models]) => {
        if (cancelled) return;
        painter = createIconScene(canvas, models, useImages);
        painter.resize(viewport());
        resize.observe(stage);
        start("glass");
      })
      .catch(useImages)
      .finally(() => worker?.terminate());

    const onMotionChange = () => {
      if (stage.dataset.icons) restart();
    };
    reducedMotion.addEventListener("change", onMotionChange);
    return () => {
      cancelled = true;
      worker?.terminate();
      reducedMotion.removeEventListener("change", onMotionChange);
      resize.disconnect();
      stop();
      painter?.dispose();
      delete stage.dataset.icons;
    };

    function viewport() {
      return { width: stage!.clientWidth || 1, height: stage!.clientHeight || 1 };
    }

    // Measured every frame: scrolling moves the stage under a still pointer.
    function pointerOnStage(pointer: { x: number; y: number } | null) {
      if (!pointer) return null;
      const box = stage!.getBoundingClientRect();
      if (pointer.y < box.top || pointer.y > box.bottom) return null;
      return { x: pointer.x - box.left - box.width / 2, y: pointer.y - box.top - box.height / 2 };
    }

    function draw(states: IconState[], time: number) {
      if (painter) return painter.draw(states, time);
      states.forEach((state, index) => {
        const node = iconRefs.current[index];
        if (!node) return;
        node.style.transform = iconTransform(FLYING_ICONS[index], state, time);
        // The clipped sky is not a preserve-3d context, so depth has to be ordered by hand.
        node.style.zIndex = String(Math.round(PERSPECTIVE + state.position.z));
      });
    }

    function tiltCard(x: number, y: number) {
      stage!.style.setProperty("--tilt-x", `${(-y * CARD_TILT_DEGREES).toFixed(2)}deg`);
      stage!.style.setProperty("--tilt-y", `${(x * CARD_TILT_DEGREES).toFixed(2)}deg`);
    }

    function showStill() {
      const place = () => {
        painter?.resize(viewport());
        draw(
          FLYING_ICONS.map((icon) => ({
            position: targetPosition(icon, REST, IDLE_SPREAD, 0, viewport()),
            velocity: REST
          })),
          0
        );
      };
      let drawn = viewport();
      place();
      tiltCard(0, 0);
      // Observing reports the current size at once; that frame is already drawn.
      const resized = new ResizeObserver(() => {
        const { width, height } = viewport();
        if (width === drawn.width && height === drawn.height) return;
        drawn = { width, height };
        place();
      });
      resized.observe(stage!);
      return () => resized.disconnect();
    }

    function fly() {
      let pointer: { x: number; y: number } | null = null;
      let spread = IDLE_SPREAD;
      let tilt = { x: 0, y: 0 };
      let last = performance.now();
      let time = 0;
      let states: IconState[] = FLYING_ICONS.map((icon) => ({
        position: targetPosition(icon, REST, IDLE_SPREAD, 0, viewport()),
        velocity: REST
      }));

      draw(states, 0);

      const onMove = (event: PointerEvent) => {
        pointer = { x: event.clientX, y: event.clientY };
      };
      const onLeave = () => {
        pointer = null;
      };
      const onUp = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") pointer = null;
      };

      const tick = (now: number) => {
        // A frame timestamp can predate the performance.now() taken on wake-up.
        const seconds = Math.min(Math.max((now - last) / 1000, 0), 1 / 30);
        last = now;
        time += seconds;

        const size = viewport();
        const ease = 1 - Math.exp(-seconds * 2);
        const follow = pointerOnStage(pointer);
        const center = follow ?? {
          x: Math.sin(time * 0.35) * size.width * 0.05,
          y: Math.cos(time * 0.28) * size.height * 0.05
        };
        spread += ((follow ? FOLLOW_SPREAD : IDLE_SPREAD) - spread) * ease;
        tilt = {
          x: tilt.x + ((center.x / size.width) * 2 - tilt.x) * ease,
          y: tilt.y + ((center.y / size.height) * 2 - tilt.y) * ease
        };

        states = states.map((state, index) => {
          const icon = FLYING_ICONS[index];
          return stepIcon(state, targetPosition(icon, center, spread, time, size), icon.stiffness, seconds);
        });
        draw(states, time);
        tiltCard(tilt.x, tilt.y);
        frame = requestAnimationFrame(tick);
      };

      let frame = 0;
      let stopped = false;
      const visibility = new IntersectionObserver((entries) => {
        cancelAnimationFrame(frame);
        // A fast scroll can queue several entries; only the latest one is true now.
        // disconnect() does not recall a callback that is already queued.
        if (stopped || !entries[entries.length - 1].isIntersecting) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      });
      visibility.observe(stage!);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onLeave);
      document.documentElement.addEventListener("pointerleave", onLeave);
      return () => {
        stopped = true;
        visibility.disconnect();
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onLeave);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      };
    }
  }, []);

  return (
    <div ref={stageRef} className={styles.stage}>
      <div className={styles.sky} style={{ perspective: `${PERSPECTIVE}px` }} aria-hidden="true">
        <canvas ref={canvasRef} className={styles.canvas} />
        {FLYING_ICONS.map((icon, index) => (
          <img
            key={icon.name}
            ref={(node) => {
              iconRefs.current[index] = node;
            }}
            className={styles.icon}
            alt=""
            width={icon.size}
            height={icon.size}
            draggable={false}
            style={{
              margin: `${-icon.size / 2}px 0 0 ${-icon.size / 2}px`,
              filter: icon.depth < -180 ? "blur(2px) brightness(0.7)" : undefined
            }}
          />
        ))}
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
