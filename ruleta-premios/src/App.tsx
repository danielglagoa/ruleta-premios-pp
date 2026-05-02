import { useState, useCallback, useEffect, useRef } from 'react';
import Header from './components/Header';
import RuletaCanvas from './components/RuletaCanvas';
import ControlPanel from './components/ControlPanel';
import GanadorModal from './components/GanadorModal';
import Historial from './components/Historial';
import { useRoulette } from './hooks/useRoulette';
import { useAudio } from './hooks/useAudio';
import { useConfetti } from './hooks/useConfetti';
import './index.css';

const CANVAS_SIZE = 540;

function App() {
  const roulette = useRoulette();
  const { playSpin, playWin, stopSpin, setSpinRate } = useAudio(roulette.volumenOn);
  const { launch: launchConfetti, stop: stopConfetti } = useConfetti();
  const [isWinnerGlowing, setIsWinnerGlowing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const glowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSpin = useCallback(() => {
    playSpin();
    roulette.spin(
      (_winner) => {
        stopSpin();
        playWin();
        setIsWinnerGlowing(true);
        launchConfetti();
      },
      (t) => setSpinRate(t),
    );
  }, [roulette, playSpin, playWin, stopSpin, setSpinRate, launchConfetti]);

  const handleCloseModal = useCallback(() => {
    roulette.closeModal();
    setIsWinnerGlowing(false);
    stopConfetti();
    if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
  }, [roulette, stopConfetti]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  useEffect(() => () => { if (glowTimerRef.current) clearTimeout(glowTimerRef.current); }, []);

  const canSpin = roulette.premios.length >= 2 && !roulette.isSpinning;
  const girosPosibles = roulette.premios.length;
  const totalOriginal = roulette.premiosOriginales.length;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1a4d2e 0%, #0D0D0D 55%)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {!isFullscreen && <Header />}

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: isFullscreen ? '1fr' : '260px 1fr 240px',
          gap: '14px',
          padding: isFullscreen ? '0' : '10px 18px 18px',
          maxWidth: isFullscreen ? '100%' : '1300px',
          margin: '0 auto',
          width: '100%',
        }}
      >
        {/* LEFT PANEL */}
        {!isFullscreen && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <ControlPanel
              premiosOriginales={roulette.premiosOriginales}
              premiosRestantes={girosPosibles}
              totalPremios={totalOriginal}
              onCargar={roulette.cargarPremios}
              onReiniciar={roulette.reiniciar}
            />
            <Historial historial={roulette.historial} onDescargar={roulette.descargarHistorial} />
          </div>
        )}

        {/* CENTER — WHEEL */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '22px',
            padding: isFullscreen ? '20px' : '0',
          }}
        >
          {roulette.premios.length === 0 && !roulette.isSpinning ? (
            <EmptyWheel
              hasOriginal={roulette.premiosOriginales.length > 0}
              onReiniciar={roulette.reiniciar}
              size={CANVAS_SIZE}
            />
          ) : (
            <RuletaCanvas
              premios={roulette.premios}
              currentAngle={roulette.currentAngle}
              winnerIdx={roulette.showModal ? roulette.winnerIdx : null}
              isWinnerGlowing={isWinnerGlowing}
              size={CANVAS_SIZE}
            />
          )}

          <div
            style={{
              width: '100%',
              maxWidth: '300px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              alignItems: 'center',
            }}
          >
            <button
              className={`btn-spin ${canSpin ? 'btn-spin-active' : ''}`}
              onClick={handleSpin}
              disabled={!canSpin}
            >
              {roulette.isSpinning ? 'Girando...' : 'GIRAR'}
            </button>
            {totalOriginal > 0 && (
              <p style={{ color: '#4a7a5a', fontSize: '0.72rem' }}>
                {girosPosibles}/{totalOriginal} giros disponibles
              </p>
            )}
          </div>
        </div>

        {/* RIGHT PANEL */}
        {!isFullscreen && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <h3
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#888',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                }}
              >
                Controles
              </h3>
              <button className="btn-secondary" onClick={toggleFullscreen}>
                {isFullscreen ? 'Salir Fullscreen' : 'Fullscreen'}
              </button>
              <button
                className={`btn-secondary ${roulette.volumenOn ? '' : 'btn-danger'}`}
                onClick={roulette.toggleVolumen}
              >
                {roulette.volumenOn ? '🔊 Volumen ON' : '🔇 Volumen OFF'}
              </button>
              <button
                className="btn-secondary"
                onClick={roulette.descargarHistorial}
                disabled={roulette.historial.length === 0}
              >
                Descargar CSV
              </button>
              <button className="btn-secondary btn-danger" onClick={roulette.reiniciar}>
                Reiniciar todo
              </button>
            </div>

            {totalOriginal > 0 && (
              <div className="panel">
                <h3
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#888',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    marginBottom: '8px',
                  }}
                >
                  Estadísticas
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <StatRow label="Total" value={totalOriginal} />
                  <StatRow label="Entregados" value={roulette.historial.length} color="#00FF00" />
                  <StatRow label="Restantes" value={girosPosibles} color="#FF4444" />
                </div>
              </div>
            )}

            {roulette.premios.length > 0 && roulette.premios.length <= 25 && (
              <div className="panel" style={{ maxHeight: '240px', overflowY: 'auto' }}>
                <h3
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#888',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    marginBottom: '6px',
                  }}
                >
                  En ruleta ({roulette.premios.length})
                </h3>
                {roulette.premios.map((p, i) => (
                  <div
                    key={i}
                    style={{
                      fontSize: '0.73rem',
                      color: '#aaa',
                      padding: '3px 0',
                      borderBottom: '1px solid #1a1a1a',
                    }}
                  >
                    {p}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fullscreen floating controls */}
      {isFullscreen && (
        <div
          style={{
            position: 'fixed',
            bottom: '16px',
            right: '16px',
            display: 'flex',
            gap: '8px',
            zIndex: 100,
          }}
        >
          <button className="btn-secondary" onClick={toggleFullscreen}>
            Salir
          </button>
          <button className="btn-secondary" onClick={roulette.toggleVolumen}>
            {roulette.volumenOn ? '🔊' : '🔇'}
          </button>
        </div>
      )}

      {roulette.showModal && roulette.winnerName && (
        <GanadorModal nombre={roulette.winnerName} onClose={handleCloseModal} />
      )}
    </div>
  );
}

function EmptyWheel({
  hasOriginal,
  onReiniciar,
  size,
}: {
  hasOriginal: boolean;
  onReiniciar: () => void;
  size: number;
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        border: '2px dashed #2a4a35',
        borderRadius: '50%',
        color: '#4a7a5a',
        textAlign: 'center',
        gap: '14px',
      }}
    >
      <span style={{ fontSize: '3rem' }}>🎡</span>
      <p style={{ fontSize: '0.85rem' }}>
        {hasOriginal
          ? '¡Todos los premios fueron entregados!'
          : 'Carga premios para comenzar'}
      </p>
      {hasOriginal && (
        <button
          className="btn-secondary"
          onClick={onReiniciar}
          style={{ borderColor: '#00FF00', color: '#00FF00' }}
        >
          Reiniciar ruleta
        </button>
      )}
    </div>
  );
}

function StatRow({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
      <span style={{ color: '#666' }}>{label}</span>
      <span style={{ color: color ?? '#fff', fontWeight: 700 }}>{value}</span>
    </div>
  );
}

export default App;
