export const COLORS = {
  green: '#00FF00',
  black: '#0D0D0D',
  border: '#1a1a1a',
  text: '#ffffff',
  textOnGreen: '#0D0D0D',
};

export function truncateLabel(name: string, max = 25): string {
  return name.length > max ? name.slice(0, max - 3) + '...' : name;
}

export function getWinnerIndex(finalAngle: number, count: number): number {
  const segAngle = (2 * Math.PI) / count;
  const normalized = (((-finalAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI));
  const index = Math.floor(normalized / segAngle) % count;
  return index;
}

// Cached logo image — loaded once, reused on every draw
let logoImage: HTMLImageElement | null = null;
let logoLoaded = false;

export function preloadLogo(src: string): void {
  if (logoImage) return;
  logoImage = new Image();
  logoImage.onload = () => { logoLoaded = true; };
  logoImage.src = src;
}

export function drawWheel(
  ctx: CanvasRenderingContext2D,
  premios: string[],
  currentAngle: number,
  winnerIdx: number | null,
  size: number
): void {
  const count = premios.length;
  if (count === 0) return;

  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 6;
  const segAngle = (2 * Math.PI) / count;

  ctx.clearRect(0, 0, size, size);

  // --- Outer golden border ring ---
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 5, 0, 2 * Math.PI);
  const goldGradient = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  goldGradient.addColorStop(0, '#FFD700');
  goldGradient.addColorStop(0.5, '#FFF8DC');
  goldGradient.addColorStop(1, '#FFD700');
  ctx.strokeStyle = goldGradient;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Second inner white ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 1, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // --- Segments ---
  for (let i = 0; i < count; i++) {
    const startAngle = currentAngle + i * segAngle;
    const endAngle = startAngle + segAngle;
    const isGreen = i % 2 === 0;
    const isWinner = winnerIdx === i;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();

    if (isWinner) {
      ctx.fillStyle = '#FFD700';
    } else {
      ctx.fillStyle = isGreen ? COLORS.green : COLORS.black;
    }
    ctx.fill();

    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = count > 40 ? 0.5 : 1.5;
    ctx.stroke();
  }

  // --- Text labels ---
  for (let i = 0; i < count; i++) {
    const startAngle = currentAngle + i * segAngle;
    const midAngle = startAngle + segAngle / 2;
    const isGreen = i % 2 === 0;
    const isWinner = winnerIdx === i;
    const label = truncateLabel(premios[i]);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(midAngle);

    const fontSize = count <= 10 ? 11 : count <= 20 ? 9 : count <= 40 ? 8 : 7;
    ctx.font = `bold ${fontSize}px Montserrat, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    if (isWinner) {
      ctx.fillStyle = '#0D0D0D';
    } else {
      ctx.fillStyle = isGreen ? COLORS.textOnGreen : COLORS.text;
    }

    const textRadius = radius * 0.80;
    ctx.fillText(label, textRadius, 0);
    ctx.restore();
  }

  // --- Center decorative circle (background for logo) ---
  const centerRadius = 54;

  ctx.beginPath();
  ctx.arc(cx, cy, centerRadius, 0, 2 * Math.PI);
  ctx.fillStyle = 'rgba(13,13,13,0.92)';
  ctx.fill();
  ctx.strokeStyle = '#00FF00';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner glow ring
  ctx.beginPath();
  ctx.arc(cx, cy, centerRadius - 4, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(0,255,0,0.2)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // --- Logo (fixed — drawn without rotation) ---
  if (logoLoaded && logoImage) {
    const logoSize = 84;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, centerRadius - 6, 0, 2 * Math.PI);
    ctx.clip();
    ctx.drawImage(logoImage, cx - logoSize / 2, cy - logoSize / 2, logoSize, logoSize);
    ctx.restore();
  }
}

// Easing: ease-out cubic
export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
