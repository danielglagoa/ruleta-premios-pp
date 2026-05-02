import { useState, useRef, useCallback } from 'react';
import { easeOut } from '../utils/rouletteEngine';
import { storage } from '../utils/storage';
import type { HistorialEntry } from '../utils/storage';

const SPIN_DURATION = 10000;
const MIN_ROTATIONS = 3;
const MAX_ROTATIONS = 4;

export interface RouletteState {
  premios: string[];
  premiosOriginales: string[];
  historial: HistorialEntry[];
  isSpinning: boolean;
  currentAngle: number;
  winnerIdx: number | null;
  winnerName: string | null;
  showModal: boolean;
  volumenOn: boolean;
}

export function useRoulette() {
  const [premios, setPremios] = useState<string[]>(() => storage.getPremios());
  const [premiosOriginales, setPremiosOriginales] = useState<string[]>(() => storage.getPremios());
  const [historial, setHistorial] = useState<HistorialEntry[]>(() => storage.getHistorial());
  const [isSpinning, setIsSpinning] = useState(false);
  const [currentAngle, setCurrentAngle] = useState(0);
  const [winnerIdx, setWinnerIdx] = useState<number | null>(null);
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [volumenOn, setVolumenOn] = useState(() => storage.getVolumen());

  const angleRef = useRef(0);
  const rafRef = useRef<number>(0);
  const onSpinEndRef = useRef<((winner: string) => void) | null>(null);
  // Index of the winner waiting to be removed once the modal is closed
  const pendingRemovalRef = useRef<number | null>(null);

  const cargarPremios = useCallback((texto: string) => {
    const lista = texto
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0)
      .slice(0, 100);

    storage.setPremios(lista);
    storage.clearHistorial();
    setPremios(lista);
    setPremiosOriginales(lista);
    setHistorial([]);
    setCurrentAngle(0);
    angleRef.current = 0;
    setWinnerIdx(null);
    setWinnerName(null);
    setShowModal(false);
  }, []);

  const reiniciar = useCallback(() => {
    const orig = premiosOriginales.length > 0 ? premiosOriginales : storage.getPremios();
    storage.setPremios(orig);
    storage.clearHistorial();
    setPremios(orig);
    setHistorial([]);
    setCurrentAngle(0);
    angleRef.current = 0;
    setWinnerIdx(null);
    setWinnerName(null);
    setShowModal(false);
  }, [premiosOriginales]);

  const spin = useCallback((
    onSpinEnd: (winner: string) => void,
    onFrame?: (t: number) => void,
  ) => {
    if (isSpinning || premios.length === 0) return;

    onSpinEndRef.current = onSpinEnd;
    setWinnerIdx(null);
    setWinnerName(null);
    setShowModal(false);
    setIsSpinning(true);

    const count = premios.length;
    const segAngle = (2 * Math.PI) / count;

    // Random extra rotations
    const extraRotations = MIN_ROTATIONS + Math.random() * (MAX_ROTATIONS - MIN_ROTATIONS);
    const totalRotation = extraRotations * 2 * Math.PI;

    // Pick a random winner index
    const winIdx = Math.floor(Math.random() * count);

    // Calculate target angle so the winner segment lands at the top arrow.
    // Arrow is at -PI/2 (top). The segment center for winIdx is at:
    //   currentAngle + winIdx * segAngle + segAngle/2
    // We want that to equal -PI/2 (+ k*2PI)
    // targetAngle = -(winIdx * segAngle + segAngle/2) - PI/2 + k*2PI
    const startAngle = angleRef.current;
    const winnerCenter = winIdx * segAngle + segAngle / 2;
    const targetRaw = -winnerCenter - Math.PI / 2;
    // Normalize to be greater than startAngle by at least totalRotation
    let targetAngle = targetRaw + Math.ceil((startAngle + totalRotation - targetRaw) / (2 * Math.PI)) * 2 * Math.PI;

    const startTime = performance.now();

    function animate(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / SPIN_DURATION, 1);
      const eased = easeOut(t);

      const angle = startAngle + (targetAngle - startAngle) * eased;
      angleRef.current = angle;
      setCurrentAngle(angle);
      onFrame?.(t);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        // Spin done
        angleRef.current = targetAngle;
        setCurrentAngle(targetAngle);

        const winner = premios[winIdx];
        const newHistorial = storage.addHistorialEntry(winner);
        setHistorial(newHistorial);
        setWinnerIdx(winIdx);
        setWinnerName(winner);
        // Store removal for when the modal is closed — keeps wheel intact while modal is visible
        pendingRemovalRef.current = winIdx;
        setShowModal(true);
        setIsSpinning(false);

        onSpinEndRef.current?.(winner);
      }
    }

    rafRef.current = requestAnimationFrame(animate);
  }, [isSpinning, premios]);

  const closeModal = useCallback(() => {
    // Remove the winner from the wheel now that the user has confirmed
    const idx = pendingRemovalRef.current;
    if (idx !== null) {
      setPremios(prev => {
        const next = prev.filter((_, i) => i !== idx);
        storage.setPremios(next);
        return next;
      });
      pendingRemovalRef.current = null;
    }
    setShowModal(false);
    setWinnerIdx(null);
  }, []);

  const toggleVolumen = useCallback(() => {
    setVolumenOn(v => {
      storage.setVolumen(!v);
      return !v;
    });
  }, []);

  const descargarHistorial = useCallback(() => {
    storage.exportCSV(historial);
  }, [historial]);

  return {
    premios,
    premiosOriginales,
    historial,
    isSpinning,
    currentAngle,
    winnerIdx,
    winnerName,
    showModal,
    volumenOn,
    cargarPremios,
    reiniciar,
    spin,
    closeModal,
    toggleVolumen,
    descargarHistorial,
  };
}
