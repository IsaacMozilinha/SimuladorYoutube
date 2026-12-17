import { brl, pct } from '../fmt.js';

/** Um indicador. data-lm = nome do campo no POST /api/robo/leitura do LiveMetria; data-valor = número cru. */
export function Metrica({ rotulo, valor, lm, cru, dica, destaque }) {
  return (
    <div className={`metrica ${destaque ? 'destaque' : ''}`} data-lm={lm} data-valor={cru ?? ''} title={dica}>
      <span className="m-rotulo">{rotulo}</span>
      <span className="m-valor">{valor}</span>
    </div>
  );
}

export function Barras({ titulo, itens, lm }) {
  return (
    <div className="barras" data-lm={lm}>
      <h4>{titulo}</h4>
      {itens.map((i) => (
        <div className="barra" key={i.nome} data-nome={i.nome} data-pct={i.pct}>
          <span className="b-nome">{i.nome}</span>
          <span className="b-trilho"><span style={{ width: `${Math.min(100, i.pct)}%` }} /></span>
          <span className="b-pct">{pct(i.pct)}</span>
        </div>
      ))}
    </div>
  );
}

export function Trafego({ trafego }) {
  return (
    <section className="painel" aria-labelledby="h-trafego">
      <h2 id="h-trafego">Fontes de tráfego</h2>
      <table className="tabela" data-lm="trafego">
        <thead><tr><th>Fonte</th><th>% impressões</th><th>% visualizações</th><th>Receita</th></tr></thead>
        <tbody>
          {trafego.map((t) => (
            <tr key={t.canal} data-canal={t.canal}>
              <td>{t.canal}</td>
              <td data-campo="pctImpressoes" data-valor={t.pctImpressoes}>{pct(t.pctImpressoes)}</td>
              <td data-campo="pctVisualizacoes" data-valor={t.pctVisualizacoes}>{pct(t.pctVisualizacoes)}</td>
              <td data-campo="gmv" data-valor={t.gmv}>{brl(t.gmv)}</td>
            </tr>
          ))}
          {!trafego.length && <tr><td colSpan={4} className="vazio">Sem dados ainda</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

export function Publico({ publico }) {
  return (
    <section className="painel" aria-labelledby="h-publico">
      <h2 id="h-publico">Público</h2>
      <Barras titulo="Inscritos" lm="publico.inscritos" itens={[
        { nome: 'Novos inscritos', pct: publico.seguidoresNovosPct },
        { nome: 'Inscritos', pct: publico.seguidoresExistentesPct },
        { nome: 'Não inscritos', pct: publico.naoSeguidoresPct },
      ]} />
      <Barras titulo="Gênero" lm="publico.genero" itens={publico.genero} />
      <Barras titulo="Idade" lm="publico.idade" itens={publico.idade} />
      <Barras titulo="Região (Brasil)" lm="publico.regiao" itens={publico.regiao} />
    </section>
  );
}
