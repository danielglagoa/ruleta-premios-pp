import { useRef, useEffect, useCallback, memo } from 'react';
import { drawWheel, preloadLogo } from '../utils/rouletteEngine';
import logoSrc from '../assets/Partner_Project_Logo.jpeg';

// Preload once at module level
preloadLogo(logoSrc);

interface Props {
  premios: string[];
  currentAngle: number;
  winnerIdx: number | null;
  isWinnerGlowing: boolean;
  size: number;
}

const RuletaCanvas = memo(function RuletaCanvas({
  premios,
  currentAngle,
  winnerIdx,
  isWinnerGlowing,
  size,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawWheel(ctx, premios, currentAngle, winnerIdx, size);
  }, [premios, currentAngle, winnerIdx, size]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        // 3D green shadow + outer glow
        filter: isWinnerGlowing
          ? 'drop-shadow(0 0 32px #FFD700) drop-shadow(0 20px 40px rgba(0,255,0,0.35))'
          : 'drop-shadow(0 20px 50px rgba(0,255,0,0.28)) drop-shadow(0 0 20px rgba(0,255,0,0.15))',
        transition: 'filter 0.4s ease',
      }}
    >
      {/* Pulse arrow at top */}
      <svg
        className="arrow-pulse"
        style={{
          position: 'absolute',
          top: -4,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
        }}
        width="36"
        height="46"
        viewBox="0 0 36 46"
      >
        {/* Shadow copy */}
        <polygon
          points="18,44 2,6 34,6"
          fill="rgba(0,0,0,0.7)"
          transform="translate(2,3)"
        />
        {/* Main arrow */}
        <polygon
          points="18,44 2,6 34,6"
          fill="#FFD700"
          stroke="#000"
          strokeWidth="1.5"
        />
        {/* Highlight */}
        <polygon
          points="18,18 10,6 26,6"
          fill="rgba(255,255,255,0.3)"
        />
      </svg>

      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        style={{
          display: 'block',
          borderRadius: '50%',
          willChange: 'transform',
        }}
      />
    </div>
  );
});

export default RuletaCanvas;
