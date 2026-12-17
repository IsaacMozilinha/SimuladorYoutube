export const int = (n) => (n == null ? '—' : Math.round(n).toLocaleString('pt-BR'));
export const brl = (n) => (n == null ? '—' : Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
export const pct = (n, casas = 1) => (n == null ? '—' : `${Number(n).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`);
export const compacto = (n) => (n == null ? '—' : Number(n).toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }));

/** 3725 → "1:02:05"; 125 → "2:05" */
export function duracao(seg) {
  if (seg == null) return '—';
  const s = Math.max(0, Math.round(seg));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0'), ss = String(r).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '');

export const EMOJI_PRODUTO = ['🧴', '☀️', '🎁', '💄', '🎨', '🖌️', '🛍️', '📦'];

export const STATUS_ROTULO = {
  preparando: 'Pronto para transmitir',
  aovivo: 'AO VIVO',
  pausado: 'Pausado (simulação)',
  encerrada: 'Transmissão encerrada',
};
