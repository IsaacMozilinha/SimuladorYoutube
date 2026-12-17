import Chat from '../components/Chat.jsx';
import Video from '../components/Video.jsx';
import { acao } from '../sim.js';
import { brl, compacto, int, EMOJI_PRODUTO } from '../fmt.js';

/** Página do espectador (watch page): vídeo, produtos e chat. Serve para interagir como público. */
export default function Assistir({ estado }) {
  if (!estado) return <div className="carregando">Conectando ao simulador…</div>;
  const { painel: p, config, status } = estado;
  const noAr = status === 'aovivo' || status === 'pausado';

  return (
    <div className="assistir">
      <div className="assistir-principal">
        <Video estado={estado} espectador />
        <h1 className="assistir-titulo">{config.titulo}</h1>
        <div className="assistir-meta">
          <div className="canal">
            <span className="canal-avatar" aria-hidden>{config.canal.nome.slice(0, 1)}</span>
            <div>
              <b>{config.canal.nome}</b>
              <span className="handle">{compacto(config.canal.inscritos + p.novosSeguidores)} inscritos</span>
            </div>
            <button className="btn branco">Inscrever-se</button>
          </div>
          <div className="assistir-acoes">
            <span className="pill">👍 {compacto(p.curtidas)}</span>
            <span className="pill">↗ Compartilhar</span>
          </div>
        </div>
        <div className="descricao">
          <b>{noAr ? `${int(p.espectadoresAgora)} assistindo agora` : status === 'encerrada' ? `Transmitido ao vivo · ${int(p.visualizacoes)} visualizações` : 'Estreia em breve'}</b>
          <p>Live de ofertas com os queridinhos da loja. Toque em um produto para ver detalhes e comprar sem sair da live. 🛍️</p>
        </div>

        <h2 className="secao">Produtos desta live</h2>
        <div className="prateleira">
          {p.produtos.map((x, i) => (
            <article key={x.id} className={`produto ${x.fixado ? 'fixado' : ''}`}>
              <div className="produto-img" aria-hidden>{EMOJI_PRODUTO[i]}</div>
              {x.fixado && <span className="tag-fixado">Em destaque</span>}
              <b>{x.nome}</b>
              <span className="preco">{brl(x.preco)}</span>
              <span className="estoque">{x.estoque > 0 ? `${int(x.estoque)} disponíveis` : 'Esgotado'}</span>
              <div className="produto-botoes">
                <button className="btn pequeno" disabled={!noAr} onClick={() => acao('interagirProduto', { id: x.id, etapa: 'clique' })} title="Soma 1 clique e 1 visualização do produto">Ver</button>
                <button className="btn pequeno" disabled={!noAr} onClick={() => acao('interagirProduto', { id: x.id, etapa: 'carrinho' })} title="Soma 1 clique e 1 adição ao carrinho">🛒</button>
                <button className="btn pequeno azul" disabled={!noAr || x.estoque <= 0} onClick={() => acao('interagirProduto', { id: x.id, etapa: 'pedido' })} title="Soma 1 clique, 1 carrinho e 1 pedido">Comprar</button>
              </div>
            </article>
          ))}
        </div>
      </div>
      <aside className="assistir-chat">
        <Chat estado={estado} modo="espectador" />
      </aside>
    </div>
  );
}
