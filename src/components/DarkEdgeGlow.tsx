import React from "react";

/**
 * Renders an ambient, thin blue perimeter light strictly along the four viewport edges
 * when dark mode is active. Uses opacity-only CSS animation for zero layout impact.
 */
export function DarkEdgeGlow() {
  return (
    <div
      aria-hidden="true"
      className="dark-edge-glow pointer-events-none fixed inset-0 z-50 hidden dark:block"
    >
      {/* Top edge */}
      <div
        className="absolute inset-x-0 top-0 h-[1.5px]"
        style={{
          background:
            "linear-gradient(90deg, rgba(10,132,255,0.2) 0%, rgba(56,189,248,0.95) 50%, rgba(10,132,255,0.2) 100%)",
          boxShadow: "0 0 14px 1px rgba(10, 132, 255, 0.65)",
        }}
      />
      {/* Bottom edge */}
      <div
        className="absolute inset-x-0 bottom-0 h-[1.5px]"
        style={{
          background:
            "linear-gradient(90deg, rgba(10,132,255,0.2) 0%, rgba(56,189,248,0.95) 50%, rgba(10,132,255,0.2) 100%)",
          boxShadow: "0 0 14px 1px rgba(10, 132, 255, 0.65)",
        }}
      />
      {/* Left edge */}
      <div
        className="absolute inset-y-0 left-0 w-[1.5px]"
        style={{
          background:
            "linear-gradient(180deg, rgba(10,132,255,0.2) 0%, rgba(56,189,248,0.95) 50%, rgba(10,132,255,0.2) 100%)",
          boxShadow: "0 0 14px 1px rgba(10, 132, 255, 0.65)",
        }}
      />
      {/* Right edge */}
      <div
        className="absolute inset-y-0 right-0 w-[1.5px]"
        style={{
          background:
            "linear-gradient(180deg, rgba(10,132,255,0.2) 0%, rgba(56,189,248,0.95) 50%, rgba(10,132,255,0.2) 100%)",
          boxShadow: "0 0 14px 1px rgba(10, 132, 255, 0.65)",
        }}
      />
    </div>
  );
}
