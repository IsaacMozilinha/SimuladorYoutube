import { brl, duracao, EMOJI_PRODUTO, int } from '../fmt.js';
import { acao } from '../sim.js';

/** Imagem simulada da transmissão, com o card do produto fixado (YouTube Shopping). */
export default function Video({ estado, espectador = false }) {
  if (!estado) return <div className="video" />;
  const { status, painel, congelado } = estado;
  const fixIdx = painel.produtos.findIndex((p) => p.fixado);
  const fix = fixIdx >= 0 ? painel.produtos[fixIdx] : null;
  const noAr = status === 'aovivo' || status === 'pausado';

  return (
    <div className={`video ${status} ${congelado ? 'congelado' : ''}`}>
      <div className="cena" aria-hidden>
        <div className="luz" />
        <div className="apresentadora">
          <div className="cabeca" />
          <div className="corpo" />
          {fix && <div className="na-mao">{EMOJI_PRODUTO[fixIdx] ?? '🛍️'}</div>}
        </div>
      </div>
      {status === 'preparando' && <div className="video-aviso">A transmissão ainda não começou</div>}
      {status === 'encerrada' && <div className="video-aviso">Transmissão encerrada</div>}
      {congelado && <div className="video-aviso alerta">⚠ Sem dados recebidos do codificador</div>}
      {noAr && (
        <div className="video-topo">
          <span className="selo-aovivo">AO VIVO</span>
          <span className="video-chip">👁 {int(painel.espectadoresAgora)}</span>
          {!espectador && <span className="video-chip">{duracao(painel.tempoLiveSeg)}</span>}
        </div>
      )}
      {noAr && fix && (
        <div className="card-fixado" data-produto-fixado={fix.nome}>
          <div className="card-img">{EMOJI_PRODUTO[fixIdx] ?? '🛍️'}</div>
          <div className="card-info">
            <span className="card-rot">Produto em destaque</span>
            <b>{fix.nome}</b>
            <span>{brl(fix.preco)} · {fix.estoque > 0 ? `${int(fix.estoque)} em estoque` : 'Esgotado'}</span>
          </div>
          {espectador && (
            <button className="btn-comprar" disabled={fix.estoque <= 0}
              onClick={() => acao('interagirProduto', { id: fix.id, etapa: 'pedido' })}>
              Comprar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
