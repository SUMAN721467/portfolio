import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], summary, label, .cursor-pointer, [data-cursor="interactive"]';
const INPUT_SELECTOR = "input, textarea, select";

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    if (!finePointer.matches) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    document.documentElement.classList.add("custom-cursor-active");

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = 0;
    let visible = false;

    const setVisible = (next: boolean) => {
      if (visible === next) return;
      visible = next;
      const opacity = next ? "1" : "0";
      dot.style.opacity = opacity;
      ring.style.opacity = opacity;
    };

    const tick = () => {
      const dx = targetX - ringX;
      const dy = targetY - ringY;

      if (Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15) {
        ringX = targetX;
        ringY = targetY;
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        rafId = 0;
        return;
      }

      ringX += dx * 0.28;
      ringY += dy * 0.28;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      rafId = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      targetX = e.clientX;
      targetY = e.clientY;

      // Instant GPU-composited AF crosshair center for zero lag
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;

      if (!visible) {
        ringX = targetX;
        ringY = targetY;
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        setVisible(true);
      } else if (reducedMotion) {
        ringX = targetX;
        ringY = targetY;
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target) return;

      if (target.closest(INPUT_SELECTOR)) {
        ring.classList.add("is-input");
        dot.classList.add("is-input");
        ring.classList.remove("is-hover");
        dot.classList.remove("is-hover");
        return;
      }

      ring.classList.remove("is-input");
      dot.classList.remove("is-input");

      if (target.closest(INTERACTIVE_SELECTOR)) {
        ring.classList.add("is-hover");
        dot.classList.add("is-hover");
      } else {
        ring.classList.remove("is-hover");
        dot.classList.remove("is-hover");
      }
    };

    const onPointerDown = () => {
      ring.classList.add("is-pressed");
      dot.classList.add("is-pressed");
    };

    const onPointerUp = () => {
      ring.classList.remove("is-pressed");
      dot.classList.remove("is-pressed");
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerover", onPointerOver, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      document.documentElement.classList.remove("custom-cursor-active");
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  const nodes = (
    <>
      {/* Outer Camera Viewfinder Corner Brackets + Aperture Ring */}
      <div ref={ringRef} aria-hidden="true" className="cinema-cursor-ring">
        <svg
          viewBox="0 0 40 40"
          fill="none"
          className="cinema-cursor-vf h-full w-full"
        >
          <path
            d="M3 11V4.5A1.5 1.5 0 0 1 4.5 3H11"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M29 3H35.5A1.5 1.5 0 0 1 37 4.5V11"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M3 29V35.5A1.5 1.5 0 0 0 4.5 37H11"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M29 37H35.5A1.5 1.5 0 0 0 37 35.5V29"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <circle
            cx="20"
            cy="20"
            r="9.5"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.55"
            strokeDasharray="2.5 2.5"
          />
        </svg>
      </div>

      {/* Instant Center AF Crosshair Point */}
      <div ref={dotRef} aria-hidden="true" className="cinema-cursor-dot">
        <svg viewBox="0 0 12 12" fill="none" className="h-full w-full">
          <path
            d="M6 1V3.5M6 8.5V11M1 6H3.5M8.5 6H11"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="6" cy="6" r="1.45" fill="currentColor" />
        </svg>
      </div>
    </>
  );

  if (typeof document === "undefined") return nodes;
  return createPortal(nodes, document.body);
}
