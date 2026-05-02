import { useCallback, useRef, useEffect } from 'react';
import confetti from 'canvas-confetti';

const COLORS = ['#00FF00', '#FFD700', '#ffffff', '#00CC00', '#FFF8DC'];

export function useConfetti() {
  const canvasRef  = useRef<HTMLCanvasElement | null>(null);
  const fireRef    = useRef<confetti.CreateTypes | null>(null);
  const timersRef  = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Create a dedicated canvas that lives above the modal (z-index 1100 > modal 1000)
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = [
      'position:fixed',
      'inset:0',
      'width:100%',
      'height:100%',
      'pointer-events:none',   // clicks pass through
      'z-index:1100',          // above modal-overlay (z-index:1000)
    ].join(';');
    document.body.appendChild(canvas);
    canvasRef.current = canvas;

    // Bind confetti to our canvas; resize:true keeps it full-screen
    fireRef.current = confetti.create(canvas, { resize: true, useWorker: false });

    return () => {
      fireRef.current?.reset();
      canvas.remove();
      canvasRef.current = null;
      fireRef.current   = null;
    };
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  const launch = useCallback(() => {
    const fire = fireRef.current;
    if (!fire) return;
    clearTimers();

    // Burst 1 — big central explosion
    fire({
      particleCount: 160,
      spread: 90,
      startVelocity: 55,
      origin: { x: 0.5, y: 0.4 },
      colors: COLORS,
      ticks: 300,
      gravity: 0.9,
      scalar: 1.1,
    });

    // Burst 2 — left cannon
    const t1 = setTimeout(() => fire({
      particleCount: 80,
      angle: 60,
      spread: 60,
      startVelocity: 50,
      origin: { x: 0, y: 0.6 },
      colors: COLORS,
      ticks: 280,
      gravity: 1.0,
    }), 180);

    // Burst 3 — right cannon
    const t2 = setTimeout(() => fire({
      particleCount: 80,
      angle: 120,
      spread: 60,
      startVelocity: 50,
      origin: { x: 1, y: 0.6 },
      colors: COLORS,
      ticks: 280,
      gravity: 1.0,
    }), 350);

    // Burst 4 — golden rain from top
    const t3 = setTimeout(() => fire({
      particleCount: 60,
      spread: 120,
      startVelocity: 20,
      origin: { x: 0.5, y: 0 },
      colors: ['#FFD700', '#FFF8DC', '#ffffff'],
      ticks: 400,
      gravity: 0.5,
      scalar: 1.3,
      drift: 0.2,
    }), 600);

    timersRef.current = [t1, t2, t3];
  }, [clearTimers]);

  const stop = useCallback(() => {
    clearTimers();
    fireRef.current?.reset();
  }, [clearTimers]);

  return { launch, stop };
}
