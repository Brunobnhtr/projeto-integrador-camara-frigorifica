/* Estilos compartilhados da interface sobre o canvas. Mesma paleta do
   resto do app (azul #1d3557). */

export const AZUL = '#1d3557';

export const cartao = {
  background: 'rgba(255,255,255,0.94)',
  border: '1px solid #d0d7e0',
  borderRadius: 10,
  boxShadow: '0 4px 18px rgba(29,53,87,0.12)',
  padding: '10px 12px',
  fontSize: 12.5,
  color: '#1f2933',
  backdropFilter: 'blur(4px)',
};

export const titulo = { fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase', color: '#5c6b7a', margin: '2px 0 6px' };

export const botao = (ativo = false, cor = AZUL) => ({
  background: ativo ? cor : '#fff',
  color: ativo ? '#fff' : cor,
  border: `1px solid ${ativo ? cor : '#c5ced8'}`,
  borderRadius: 6,
  padding: '5px 9px',
  fontSize: 12,
  fontWeight: ativo ? 700 : 500,
  cursor: 'pointer',
  textAlign: 'left',
});

export const selo = (cor) => ({
  display: 'inline-block', padding: '1px 7px', borderRadius: 999, fontSize: 10.5, fontWeight: 700,
  background: cor + '22', color: cor, border: `1px solid ${cor}55`, marginRight: 4,
});

export const tabela = { width: '100%', borderCollapse: 'collapse', fontSize: 12 };
export const tdChave = { color: '#5c6b7a', padding: '3px 6px 3px 0', verticalAlign: 'top', width: '42%' };
export const tdValor = { padding: '3px 0', fontWeight: 500 };

export const fmt = (v, casas = 1) => (v === undefined || v === null || Number.isNaN(v) ? '—' : v.toFixed(casas).replace('.', ','));
export const fmtTempo = s => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
};
