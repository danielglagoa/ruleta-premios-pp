import { memo } from 'react';

const Header = memo(function Header() {
  return (
    <header style={{
      textAlign: 'center',
      padding: '20px 0 10px',
      borderBottom: '1px solid #1a1a1a',
      marginBottom: '4px',
    }}>
      <h1 style={{
        fontSize: '1.6rem',
        fontWeight: 900,
        letterSpacing: '0.15em',
        textTransform: 'uppercase',
        background: 'linear-gradient(135deg, #00FF00, #00CC00)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      }}>
        Ruleta de Premios
      </h1>
    </header>
  );
});

export default Header;
