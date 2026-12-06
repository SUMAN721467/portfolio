export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Static darkroom subtle tonal depth */}
      <div className="ambient-static-glow absolute inset-0" />

      {/* Static minimal champagne-gold pinpoint pattern */}
      <div className="ambient-minimal-pattern absolute inset-0" />

      {/* Deep perimeter vignette */}
      <div className="ambient-vignette absolute inset-0" />
    </div>
  );
}
