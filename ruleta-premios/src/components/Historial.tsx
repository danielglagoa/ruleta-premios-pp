import { memo } from 'react';
import type { HistorialEntry } from '../utils/storage';

interface Props {
  historial: HistorialEntry[];
  onDescargar: () => void;
}

const Historial = memo(function Historial({ historial, onDescargar }: Props) {
  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '0.8rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Historial
        </h3>
        {historial.length > 0 && (
          <button className="btn-secondary" onClick={onDescargar} style={{ fontSize: '0.7rem', padding: '4px 10px' }}>
            CSV
          </button>
        )}
      </div>

      {historial.length === 0 ? (
        <p style={{ color: '#444', fontSize: '0.75rem', textAlign: 'center', padding: '12px 0' }}>
          Sin ganadores aún
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {historial.map((entry, i) => (
            <div key={i} className="historial-item">
              <span style={{ color: '#fff', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                {i === 0 && <span style={{ color: '#FFD700', marginRight: '4px' }}>★</span>}
                {entry.nombre}
              </span>
              <span style={{ color: '#555', flexShrink: 0 }}>{entry.timestamp}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export default Historial;
