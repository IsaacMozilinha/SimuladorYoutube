import { Metrica } from '../components/Metricas.jsx';
import { int, pct, duracao, hora, STATUS_ROTULO } from '../fmt.js';

/**
 * Painel da live (outra aba). Só existe aqui: Pedidos, Impressões da live e a relação espectadores × vendas.
 * O Live Studio não mostra esses números, então o coletor precisa ler as duas abas.
 */
export default function Painel({ estado }) {
  if (!estado) return <div className="carregando">Conectando ao simulador…</div>;
  const { painel: p, status, config, congelado } = estado;
  // Espectadores × vendas: de cada 100 pessoas que assistiram à live, quantas fizeram pedido
  const taxa = p.espectadoresTotal ? Math.round((p.pedidos / p.espectadoresTotal) * 10000) / 100 : null;

  return (
    <div className="painel-live">
      <div className="studio-topo">
        <div className="canal">
          <span className="canal-avatar" aria-hidden>{config.canal.nome.slice(0, 1)}</span>
          <div>
            <b data-lm="nomeLoja">{config.canal.nome}</b>
            <span className="handle" data-lm="handle">{config.canal.handle}</span>
          </div>
        </div>
        <div className="topo-meio">
          <h1 className="painel-titulo">Painel da live</h1>
          <span className={`status-pill ${status}`} data-lm="status" data-valor={status}>{STATUS_ROTULO[status]}</span>
          <span className="relogio" data-lm="tempoLiveSeg" data-valor={estado.relogioSeg}><small>Tempo no ar</small>{duracao(estado.relogioSeg)}</span>
          <span className="relogio" data-lm="momento" data-valor={p.momento}><small>Dados atualizados às</small>{status === 'preparando' ? '—' : hora(p.momento)}</span>
          {congelado && <span className="tag-alerta">Os dados pararam de atualizar</span>}
        </div>
        <a className="btn" href="/" target="_blank" rel="noopener">Live Studio ↗</a>
      </div>
      <p className="painel-sub" data-lm="titulo">{config.titulo}</p>

      <section className="painel" aria-label="Resumo da live">
        <div className="metricas metricas-painel">
          <Metrica destaque rotulo="Pedidos" lm="pedidos" cru={p.pedidos} valor={int(p.pedidos)} />
          <Metrica destaque rotulo="Impressões" lm="impressoesLive" cru={p.impressoesLive} valor={int(p.impressoesLive)}
            dica="Vezes em que a miniatura da live apareceu para alguém no YouTube" />
          <Metrica destaque rotulo="Espectadores × vendas" lm="taxaCompraEspectadoresPct" cru={taxa ?? ''}
            valor={taxa == null ? '—' : pct(taxa, 2)}
            dica="Pedidos ÷ espectadores únicos: de cada 100 pessoas que assistiram, quantas compraram" />
        </div>
        <p className="dica painel-nota" data-lm="taxaCompraEspectadoresDetalhe">
          Espectadores × vendas = {int(p.pedidos)} pedidos ÷ {int(p.espectadoresTotal)} espectadores únicos
          {' '}(agora: {int(p.espectadoresAgora)} assistindo).
        </p>
      </section>
    </div>
  );
}
