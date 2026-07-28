// One 16:10 logical stage (1280×800) scaled uniformly to fit any screen,
// letterboxed on mismatched aspect ratios. Portrait phones get a rotate prompt.
// Everything inside lays out in fixed stage pixels — responsiveness is free.

import { useEffect, useState, type ReactNode } from 'react';

export const STAGE_W = 1280;
export const STAGE_H = 800;

export function Stage({ children }: { children: ReactNode }) {
  const [box, setBox] = useState({ scale: 1, portrait: false });

  useEffect(() => {
    const measure = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setBox({
        scale: Math.min(w / STAGE_W, h / STAGE_H),
        portrait: h > w && w < 700,
      });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  if (box.portrait) {
    return (
      <div className="stage-letterbox">
        <div className="rotate-prompt paper-card">
          <div className="rotate-icon">⤾</div>
          <p>Turn your ship sideways, captain!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="stage-letterbox">
      <div
        className="stage"
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `scale(${box.scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
