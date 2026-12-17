import Chat from '../components/Chat.jsx';
import Video from '../components/Video.jsx';
import Sparkline from '../components/Sparkline.jsx';
import { Metrica, Trafego, Publico } from '../components/Metricas.jsx';
import { acao } from '../sim.js';
import { int, brl, pct, duracao, hora, EMOJI_PRODUTO, STATUS_ROTULO } from '../fmt.js';

export default function Studio({ estado }) {
  if (!estado) return <div className="carregando">Conectando ao simulador…</div>;
  const { painel: p, status, config, congelado } = estado;
  const noAr = status === 'aovivo' || status === 'pausado';
  const saude = congelado ? ['Sem dados', 'ruim'] : noAr ? ['Excelente', 'boa'] : ['—', ''];
  const fixadoHa = estado.fixadoDesdeSeg != null && noAr ? estado.relogioSeg - estado.fixadoDesdeSeg : null;

  const encerrar = () => { if (confirm('Encerrar a transmissão? Isso finaliza a live no simulador.')) acao('encerrar'); };

  return (
    <div className="studio">
      <div className="studio-topo">
        <div className="canal">
          <span className="canal-avatar" aria-hidden>{config.canal.nome.slice(0, 1)}</span>
          <div>
            <b data-lm="nomeLoja">{config.canal.nome}</b>
            <span className="handle" data-lm="handle">{config.canal.handle}</span>
          </div>
        </div>
        <div className="topo-meio">
          <span className={`status-pill ${status}`} data-lm="status" data-valor={status}>{STATUS_ROTULO[status]}</span>
          <span className="relogio" data-lm="tempoLiveSeg" data-valor={estado.relogioSeg}>
            <small>Tempo no ar</small>{duracao(estado.relogioSeg)}
          </span>
          <span className="relogio"><small>Duração prevista</small>{config.duracaoPrevistaMin} min</span>
          <span className={`saude ${saude[1]}`}><small>Saúde da transmissão</small>{saude[0]}</span>
        </div>
        <div className="topo-botoes">
          <a className="btn" href="/painel" target="_blank" rel="noopener">Painel da live ↗</a>
          {status === 'preparando' && <button className="btn vermelho" onClick={() => acao('iniciar')}>Iniciar transmissão</button>}
          {noAr && <button className="btn" onClick={encerrar}>Encerrar transmissão</button>}
          {status === 'encerrada' && <button className="btn" onClick={() => acao('reiniciar')}>Nova transmissão</button>}
        </div>
      </div>

      <div className="studio-grid">
        <main>
          <div className="linha-video">
            <Video estado={estado} />
            <dl className="detalhes">
              <dt>Título</dt><dd data-lm="titulo">{config.titulo}</dd>
              <dt>Visibilidade</dt><dd>Pública</dd>
              <dt>Categoria</dt><dd>Pessoas e blogs · Shopping ativado</dd>
              <dt>Início</dt><dd>{estado.status === 'preparando' ? '—' : hora(new Date(Date.parse(estado.momento) - estado.t * 1000).toISOString())}</dd>
              <dt>Produto fixado</dt>
              <dd data-lm="produtoFixado" data-valor={p.produtoFixado ?? ''}>
                {p.produtoFixado ?? 'Nenhum'}
                {fixadoHa != null && <small className="sub"> · há {duracao(fixadoHa)}</small>}
              </dd>
              <dt>Estoque do fixado</dt>
              <dd data-lm="estoqueProdutoFixado" data-valor={p.estoqueProdutoFixado ?? ''}>
                {p.produtoFixado ? <>{int(p.estoqueProdutoFixado)} de <span data-lm="estoqueInicialProdutoFixado" data-valor={p.estoqueInicialProdutoFixado}>{int(p.estoqueInicialProdutoFixado)}</span>{p.estoqueProdutoFixado === 0 && <b className="esgotado"> · Esgotado</b>}</> : '—'}
              </dd>
            </dl>
          </div>

          <section className="painel" aria-labelledby="h-analise">
            <h2 id="h-analise">Análise ao vivo {congelado && <span className="tag-alerta">dados não atualizados</span>}</h2>
            <div className="metricas">
              <Metrica destaque rotulo="Espectadores simultâneos" lm="espectadoresAgora" cru={p.espectadoresAgora} valor={int(p.espectadoresAgora)} />
              <Metrica rotulo="Pico de espectadores simultâneos" lm="picoEspectadores" cru={p.picoEspectadores} valor={int(p.picoEspectadores)} />
              <Metrica rotulo="Visualizações" lm="visualizacoes" cru={p.visualizacoes} valor={int(p.visualizacoes)} />
              <Metrica rotulo="Espectadores únicos" lm="espectadoresTotal" cru={p.espectadoresTotal} valor={int(p.espectadoresTotal)} />
              <Metrica rotulo="Tempo médio de exibição" lm="tempoMedioSeg" cru={p.tempoMedioSeg} valor={duracao(p.tempoMedioSeg)} />
              <Metrica rotulo="Visualizações de mais de 1 min" lm="viewsMais1Min" cru={p.viewsMais1Min} valor={int(p.viewsMais1Min)} />
              <Metrica rotulo='Marcações "Gostei"' lm="curtidas" cru={p.curtidas} valor={int(p.curtidas)} />
              <Metrica rotulo="Compartilhamentos" lm="compartilhamentos" cru={p.compartilhamentos} valor={int(p.compartilhamentos)} />
              <Metrica rotulo="Mensagens no chat" lm="comentarios" cru={p.comentarios} valor={int(p.comentarios)} />
              <Metrica rotulo="Inscritos ganhos" lm="novosSeguidores" cru={p.novosSeguidores} valor={int(p.novosSeguidores)} />
              <Metrica rotulo="Taxa de inscrição" lm="taxaSeguidasPct" cru={p.taxaSeguidasPct} valor={pct(p.taxaSeguidasPct, 2)} dica="Inscritos ganhos ÷ visualizações" />
              <Metrica rotulo="Super Chats" lm="superChatValor" cru={p.superChatValor} valor={`${int(p.superChats)} · ${brl(p.superChatValor)}`} />
            </div>
            <h3>Espectadores simultâneos</h3>
            <Sparkline serie={estado.serie} />
          </section>

          <section className="painel" aria-labelledby="h-shopping">
            <h2 id="h-shopping">Shopping ao vivo</h2>
            <div className="metricas">
              <Metrica destaque rotulo="Receita (GMV)" lm="gmv" cru={p.gmv} valor={brl(p.gmv)} dica="Valor bruto dos pedidos feitos durante a live" />
              <Metrica rotulo="Itens vendidos" lm="itens" cru={p.itens} valor={int(p.itens)} />
              <Metrica rotulo="Adições ao carrinho" lm="carrinhos" cru={p.carrinhos} valor={int(p.carrinhos)} />
              <Metrica rotulo="Impressões de produtos" lm="impressoesProduto" cru={p.impressoesProduto} valor={int(p.impressoesProduto)} />
              <Metrica rotulo="Cliques em produtos" lm="cliquesProduto" cru={p.cliquesProduto} valor={int(p.cliquesProduto)} />
              <Metrica rotulo="Taxa de cliques de produtos" lm="ctrProdutoPct" cru={p.ctrProdutoPct} valor={pct(p.ctrProdutoPct)} />
            </div>
            <div className="tabela-wrap">
              <table className="tabela" data-lm="produtos">
                <thead>
                  <tr>
                    <th>Item</th><th>Produto</th><th>Preço</th><th>Estoque</th><th>Impressões</th><th>Visualizações</th>
                    <th>Cliques</th><th>CTR</th><th>Carrinho</th><th>Receita</th><th />
                  </tr>
                </thead>
                <tbody>
                  {p.produtos.map((x, i) => (
                    <tr key={x.id} className={x.fixado ? 'fixado' : ''} data-produto={x.nome} data-fixado={x.fixado}>
                      <td>{x.item}</td>
                      <td className="prod-nome"><span aria-hidden>{EMOJI_PRODUTO[i]}</span> {x.nome}{x.fixado && <span className="tag-fixado">Fixado</span>}</td>
                      <td data-campo="preco" data-valor={x.preco}>{brl(x.preco)}</td>
                      <td data-campo="estoque" data-valor={x.estoque} className={x.estoque === 0 ? 'esgotado' : ''}>{x.estoque === 0 ? 'Esgotado' : int(x.estoque)}</td>
                      <td data-campo="impressoes" data-valor={x.impressoes}>{int(x.impressoes)}</td>
                      <td data-campo="views" data-valor={x.views}>{int(x.views)}</td>
                      <td data-campo="cliques" data-valor={x.cliques}>{int(x.cliques)}</td>
                      <td>{x.impressoes ? pct((x.cliques / x.impressoes) * 100) : '—'}</td>
                      <td data-campo="carrinhos" data-valor={x.carrinhos}>{int(x.carrinhos)}</td>
                      <td data-campo="gmv" data-valor={x.gmv}>{brl(x.gmv)}</td>
                      <td>
                        {x.fixado
                          ? <button className="btn pequeno" onClick={() => acao('desafixarProduto')}>Desafixar</button>
                          : <button className="btn pequeno azul" disabled={!noAr} onClick={() => acao('fixarProduto', { id: x.id })}>Fixar</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="duas-colunas">
            <Trafego trafego={p.trafego} />
            <Publico publico={p.publico} />
          </div>
        </main>
        <aside className="studio-chat">
          <Chat estado={estado} modo="studio" />
        </aside>
      </div>
    </div>
  );
}
