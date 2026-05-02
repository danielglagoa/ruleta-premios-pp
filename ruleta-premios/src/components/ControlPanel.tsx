import { useState, memo, useCallback } from 'react';

interface Props {
  premiosOriginales: string[];
  premiosRestantes: number;
  totalPremios: number;
  onCargar: (texto: string) => void;
  onReiniciar: () => void;
}

const ControlPanel = memo(function ControlPanel({
  premiosOriginales,
  premiosRestantes,
  totalPremios,
  onCargar,
  onReiniciar,
}: Props) {
  const [texto, setTexto] = useState(() => premiosOriginales.join('\n'));
  const [error, setError] = useState('');

  const handleCargar = useCallback(() => {
    const lines = texto.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) {
      setError('Mínimo 2 premios requeridos.');
      return;
    }
    if (lines.length > 100) {
      setError('Máximo 100 premios permitidos.');
      return;
    }
    setError('');
    onCargar(texto);
  }, [texto, onCargar]);

  const handleReiniciar = useCallback(() => {
    const orig = premiosOriginales.join('\n');
    setTexto(orig);
    setError('');
    onReiniciar();
  }, [premiosOriginales, onReiniciar]);

  const lineCount = texto.split('\n').filter(l => l.trim().length > 0).length;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '0.8rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Premios
        </h3>
        {totalPremios > 0 && (
          <span className="counter-badge">
            {premiosRestantes}/{totalPremios}
          </span>
        )}
      </div>

      <textarea
        className="textarea-premios"
        value={texto}
        onChange={e => { setTexto(e.target.value); setError(''); }}
        placeholder={'Premio 1\nPremio 2\nPremio 3\n...'}
        spellCheck={false}
      />

      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.7rem', color: '#555' }}>{lineCount} líneas</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button className="btn-secondary btn-danger" onClick={handleReiniciar}>
            Reiniciar
          </button>
          <button
            className="btn-secondary"
            onClick={handleCargar}
            style={{ borderColor: '#00FF00', color: '#00FF00' }}
          >
            Cargar
          </button>
        </div>
      </div>

      {error && (
        <p style={{ color: '#ff4444', fontSize: '0.75rem', marginTop: '-4px' }}>{error}</p>
      )}
    </div>
  );
});

export default ControlPanel;
