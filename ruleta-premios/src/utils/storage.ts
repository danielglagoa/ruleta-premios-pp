export interface HistorialEntry {
  nombre: string;
  timestamp: string;
}

const KEYS = {
  premios: 'ruleta_premios',
  historial: 'ruleta_historial',
  volumen: 'ruleta_volumen',
} as const;

export const storage = {
  getPremios(): string[] {
    try {
      const raw = localStorage.getItem(KEYS.premios);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  setPremios(premios: string[]): void {
    localStorage.setItem(KEYS.premios, JSON.stringify(premios));
  },

  getHistorial(): HistorialEntry[] {
    try {
      const raw = localStorage.getItem(KEYS.historial);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  addHistorialEntry(nombre: string): HistorialEntry[] {
    const historial = storage.getHistorial();
    const entry: HistorialEntry = {
      nombre,
      timestamp: new Date().toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
    const updated = [entry, ...historial].slice(0, 10);
    localStorage.setItem(KEYS.historial, JSON.stringify(updated));
    return updated;
  },

  clearHistorial(): void {
    localStorage.removeItem(KEYS.historial);
  },

  getVolumen(): boolean {
    return localStorage.getItem(KEYS.volumen) !== 'false';
  },

  setVolumen(on: boolean): void {
    localStorage.setItem(KEYS.volumen, String(on));
  },

  clearAll(): void {
    Object.values(KEYS).forEach(k => localStorage.removeItem(k));
  },

  exportCSV(historial: HistorialEntry[]): void {
    const header = 'Premio,Fecha/Hora\n';
    const rows = historial.map(e => `"${e.nombre}","${e.timestamp}"`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `historial_ruleta_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
