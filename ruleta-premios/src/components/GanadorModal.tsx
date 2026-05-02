import { useEffect, memo } from 'react';

interface Props {
  nombre: string;
  onClose: () => void;
}

const GanadorModal = memo(function GanadorModal({ nombre, onClose }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={(e) => e.stopPropagation()}>
      <div className="modal-content" style={{ pointerEvents: 'auto' }}>
        <div style={{ fontSize: '3.5rem', marginBottom: '8px', lineHeight: 1 }}>
          🎉
        </div>
        <p
          style={{
            fontSize: '2.8rem',
            fontWeight: 900,
            color: '#ffffff',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            marginBottom: '20px',
            textShadow: '0 0 30px rgba(255,255,255,0.5)',
          }}
        >
          ¡GANADOR!
        </p>
        <div
          style={{
            background: 'rgba(0,255,0,0.08)',
            border: '2px solid #00FF00',
            borderRadius: '16px',
            padding: '20px 40px',
            marginBottom: '28px',
          }}
        >
          <p
            style={{
              fontSize: '3.5rem',
              fontWeight: 900,
              color: '#00FF00',
              textShadow: '0 0 40px rgba(0,255,0,0.8)',
              lineHeight: 1.2,
              wordBreak: 'break-word',
              maxWidth: '600px',
            }}
          >
            {nombre}
          </p>
        </div>

        <button
          onClick={onClose}
          style={{
            background: 'linear-gradient(135deg, #00FF00, #00CC00)',
            color: '#0D0D0D',
            fontFamily: "'Montserrat', sans-serif",
            fontWeight: 900,
            fontSize: '1.2rem',
            letterSpacing: '0.12em',
            border: 'none',
            borderRadius: '12px',
            padding: '16px 56px',
            cursor: 'pointer',
            textTransform: 'uppercase',
            boxShadow: '0 0 30px rgba(0,255,0,0.5), 0 6px 20px rgba(0,0,0,0.4)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
            (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 50px rgba(0,255,0,0.8), 0 10px 30px rgba(0,0,0,0.4)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
            (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 30px rgba(0,255,0,0.5), 0 6px 20px rgba(0,0,0,0.4)';
          }}
        >
          CONTINUAR
        </button>
        <p style={{ color: '#444', fontSize: '0.72rem', marginTop: '10px' }}>
          También puedes presionar ENTER
        </p>
      </div>
    </div>
  );
});

export default GanadorModal;
