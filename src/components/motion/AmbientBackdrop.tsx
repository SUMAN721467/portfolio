import { useEffect, useRef, useState } from "react";

const CONTENT_SELECTOR = [
  "a",
  "button",
  "input",
  "textarea",
  "select",
  "label",
  "img",
  "picture",
  "video",
  "iframe",
  "svg",
  "article",
  "form",
  "header",
  "nav",
  "footer",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "li",
  "[class*='bg-bg-card']",
  "[class*='aspect-']",
  "[data-no-bg-glow]",
].join(",");

function isPointOverContent(x: number, y: number): boolean {
  if (typeof document === "undefined") return true;
  const hitStack = document.elementsFromPoint(x, y);
  for (const el of hitStack) {
    if (el instanceof HTMLElement || el instanceof SVGElement) {
      if (el.closest(CONTENT_SELECTOR)) {
        return true;
      }
    }
  }
  return false;
}

export function AmbientBackdrop() {
  const glowLayerRef = useRef<HTMLDivElement | null>(null);
  const [blankActive, setBlankActive] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    if (!finePointer.matches) return;

    const layer = glowLayerRef.current;
    if (!layer) return;

    let rafId = 0;
    let pointerInside = false;
    let lastX = -9999;
    let lastY = -9999;

    const evaluate = () => {
      rafId = 0;
      if (!pointerInside) {
        setBlankActive(false);
        return;
      }
      layer.style.setProperty("--mx", `${lastX}px`);
      layer.style.setProperty("--my", `${lastY}px`);
      setBlankActive(!isPointOverContent(lastX, lastY));
    };

    const scheduleEval = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(evaluate);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      pointerInside = true;
      lastX = e.clientX;
      lastY = e.clientY;
      scheduleEval();
    };

    const onScroll = () => {
      if (!pointerInside) return;
      scheduleEval();
    };

    const onPointerLeave = () => {
      pointerInside = false;
      setBlankActive(false);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Static darkroom subtle tonal depth */}
      <div className="ambient-static-glow absolute inset-0" />

      {/* Static minimal champagne-gold pinpoint pattern */}
      <div className="ambient-minimal-pattern absolute inset-0" />

      {/* Cursor glow & illuminated gold pattern — active only over blank space */}
      <div
        ref={glowLayerRef}
        className={`ambient-blank-hover-layer absolute inset-0 transition-opacity duration-300 ease-out ${
          blankActive ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="ambient-blank-glow absolute inset-0" />
        <div className="ambient-minimal-pattern-lit absolute inset-0" />
      </div>

      {/* Deep perimeter vignette */}
      <div className="ambient-vignette absolute inset-0" />
    </div>
  );
}
