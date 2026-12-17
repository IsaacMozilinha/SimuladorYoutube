import { useEffect, useState } from 'react';
import { api, API_BASE } from '../sim.js';
import { brl, duracao, hora, int, pct } from '../fmt.js';

/** Valores reais da simulação, para conferir com o que o LiveMetria gravou. */
export default function Gabarito({ estado }) {
  const [hist, setHist] = useState([]);
  const [gab, setGab] = useState(null);
  const t = estado?.t;

  useEffect(() => {
    let vivo = true;
    const carregar = async () => {
      const [h, g] = await Promise.all([api('/api/historico'), api('/api/gabarito')]);
      if (vivo) { setHist(h); setGab(g); }
    };
    carregar();
    const id = setInterval(carregar, 5000);
    return () => { vivo = false; clearInterval(id); };
  }, []);

  const copiar = () => navigator.clipboard.writeText(JSON.stringify(gab, null, 2));

  return (
    <div className="gabarito">
      <section className="painel">
        <h2>Gabarito <small>· tempo simulado {duracao(t)}</small></h2>
        <p className="dica">
          Estes são os valores <b>reais</b> do simulador, gravados a cada 5 s simulados, com os mesmos nomes de campo do
          <code> POST /api/robo/leitura</code> do LiveMetria. Compare com as leituras gravadas na live do LiveMetria (mesmo horário).
          {estado?.congelado && <b className="erro"> O painel do Studio está congelado agora (cenário G17): a tela mostra valores antigos.</b>}
        </p>
        <div className="linha botoes">
          <a className="btn azul" href={`${API_BASE}/api/historico.csv`}>Baixar CSV</a>
          <a className="btn" href={`${API_BASE}/api/pedidos.csv`}>Baixar pedidos (CSV)</a>
          <a className="btn" href={`${API_BASE}/api/historico`} download="gabarito_youtube_live.json">Baixar JSON completo</a>
          <button className="btn" onClick={copiar} disabled={!gab}>Copiar leitura atual (JSON)</button>
        </div>
      </section>

      <section className="painel">
        <h2>Histórico ({int(hist.length)} leituras)</h2>
        <div className="tabela-wrap alta">
          <table className="tabela compacta">
            <thead>
              <tr>
                <th>Tempo</th><th>Hora</th><th>Espect.</th><th>Pico</th><th>Visualiz.</th><th>Únicos</th><th>Tempo méd.</th>
                <th>&gt;1 min</th><th>Gostei</th><th>Chat</th><th>Inscritos</th><th>Impr. live</th><th>CTR live</th>
                <th>GMV</th><th>Pedidos</th><th>Itens</th><th>Carrinho</th><th>Impr. prod.</th><th>Cliques</th><th>Fixado</th><th>Estoque</th>
              </tr>
            </thead>
            <tbody>
              {[...hist].reverse().slice(0, 500).map((h) => (
                <tr key={h.tempoLiveSeg + h.momento}>
                  <td>{duracao(h.tempoLiveSeg)}</td><td>{hora(h.momento)}</td>
                  <td>{int(h.espectadoresAgora)}</td><td>{int(h.picoEspectadores)}</td><td>{int(h.visualizacoes)}</td>
                  <td>{int(h.espectadoresTotal)}</td><td>{duracao(h.tempoMedioSeg)}</td><td>{int(h.viewsMais1Min)}</td>
                  <td>{int(h.curtidas)}</td><td>{int(h.comentarios)}</td><td>{int(h.novosSeguidores)}</td>
                  <td>{int(h.impressoesLive)}</td><td>{pct(h.ctrImpressoesPct)}</td>
                  <td>{brl(h.gmv)}</td><td>{int(h.pedidos)}</td><td>{int(h.itens)}</td><td>{int(h.carrinhos)}</td>
                  <td>{int(h.impressoesProduto)}</td><td>{int(h.cliquesProduto)}</td>
                  <td className="prod-nome">{h.produtoFixado ?? '—'}</td><td>{h.estoqueProdutoFixado ?? '—'}</td>
                </tr>
              ))}
              {!hist.length && <tr><td colSpan={21} className="vazio">Inicie a transmissão: a primeira leitura entra após 5 s simulados.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="painel">
        <h2>Leitura atual no formato do LiveMetria</h2>
        <pre className="json">{gab ? JSON.stringify(gab, null, 2) : '…'}</pre>
      </section>
    </div>
  );
}
