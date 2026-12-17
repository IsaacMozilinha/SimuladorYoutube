import { duracao, int } from '../fmt.js';

/** Gráfico simples de espectadores simultâneos ao longo da live. */
export default function Sparkline({ serie, altura = 120 }) {
  const largura = 600;
  if (!serie?.length) return <div className="grafico-vazio">O gráfico aparece quando a transmissão começar.</div>;
  const max = Math.max(...serie.map((p) => p.v), 10);
  const t0 = serie[0].t, t1 = serie[serie.length - 1].t || 1;
  const x = (t) => ((t - t0) / Math.max(1, t1 - t0)) * largura;
  const y = (v) => altura - 6 - (v / max) * (altura - 16);
  const linha = serie.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const area = `${linha} L${x(t1).toFixed(1)},${altura} L0,${altura} Z`;
  return (
    <figure className="grafico">
      <svg viewBox={`0 0 ${largura} ${altura}`} preserveAspectRatio="none" role="img" aria-label="Espectadores simultâneos ao longo da transmissão">
        <defs>
          <linearGradient id="g-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#3ea6ff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#3ea6ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" x2={largura} y1={y(max)} y2={y(max)} className="grade" />
        <line x1="0" x2={largura} y1={y(max / 2)} y2={y(max / 2)} className="grade" />
        <path d={area} fill="url(#g-area)" />
        <path d={linha} fill="none" stroke="#3ea6ff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>
        <span>{duracao(t0)}</span>
        <span>máx. {int(max)}</span>
        <span>{duracao(t1)}</span>
      </figcaption>
    </figure>
  );
}
