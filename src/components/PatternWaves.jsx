import { useEffect, useRef } from 'react';
import './PatternWaves.css';

export default function PatternWaves({
  lineColor = 'rgba(56, 189, 248, 0.28)',
  accentColor = 'rgba(0, 255, 102, 0.35)',
  backgroundColor = 'transparent',
  waveSpeedX = 0.015,
  waveSpeedY = 0.008,
  waveAmpX = 36,
  waveAmpY = 18,
  xGap = 16,
  yGap = 28,
  className = '',
  style,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let time = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = e => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 && pointer.x <= width && pointer.y >= 0 && pointer.y <= height;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const render = () => {
      time += 1;
      ctx.clearRect(0, 0, width, height);

      if (backgroundColor && backgroundColor !== 'transparent') {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, width, height);
      }

      const rows = Math.ceil(height / yGap) + 2;
      const cols = Math.ceil(width / xGap) + 2;

      for (let r = -1; r < rows; r++) {
        const baseY = r * yGap;
        ctx.beginPath();
        ctx.strokeStyle = r % 6 === 0 ? accentColor : lineColor;
        ctx.lineWidth = r % 6 === 0 ? 1.25 : 0.9;

        for (let c = -1; c <= cols; c++) {
          const baseX = c * xGap;
          const waveOffsetY =
            Math.sin(baseX * 0.012 + time * waveSpeedX + r * 0.35) * waveAmpY +
            Math.cos(baseY * 0.015 + time * waveSpeedY) * (waveAmpY * 0.45);
          const waveOffsetX =
            Math.cos(baseY * 0.012 + time * waveSpeedY + c * 0.2) * (waveAmpX * 0.25);

          let px = baseX + waveOffsetX;
          let py = baseY + waveOffsetY;

          if (pointer.active) {
            const dx = px - pointer.x;
            const dy = py - pointer.y;
            const dist = Math.hypot(dx, dy);
            const radius = 140;
            if (dist < radius && dist > 0.001) {
              const force = (1 - dist / radius) * 18;
              px += (dx / dist) * force;
              py += (dy / dist) * force;
            }
          }

          if (c === -1) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }

        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [lineColor, accentColor, backgroundColor, waveSpeedX, waveSpeedY, waveAmpX, waveAmpY, xGap, yGap]);

  return (
    <div
      ref={containerRef}
      className={`pattern-waves-container${className ? ` ${className}` : ''}`}
      style={style}
    >
      <canvas ref={canvasRef} className="pattern-waves-canvas" aria-hidden="true" />
    </div>
  );
}
