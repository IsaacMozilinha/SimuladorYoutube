import { useEffect, useState } from 'react';
import { acao, api } from '../sim.js';
import { brl, duracao, hora, int, STATUS_ROTULO } from '../fmt.js';

/** Painel do testador: transmissão, cenários (gatilhos do LiveMetria), chat manual e ponte com a API. */
export default function Controle({ estado }) {
  if (!estado) return <div className="carregando">Conectando ao simulador…</div>;
  const { status, real: p, config } = estado;
  const noAr = status === 'aovivo' || status === 'pausado';

  return (
    <div className="controle">
      <section className="painel">
        <h2>Transmissão</h2>
        <div className="linha">
          <span className={`status-pill ${status}`}>{STATUS_ROTULO[status]}</span>
          <span className="relogio"><small>Tempo simulado</small>{duracao(estado.t)}</span>
          <span className="relogio"><small>Espectadores (real)</small>{int(p.espectadoresAgora)}</span>
          <span className="relogio"><small>GMV (real)</small>{brl(p.gmv)}</span>
          <span className="relogio"><small>Pedidos perdidos (sem estoque)</small>{int(p.pedidosPerdidosSemEstoque)}</span>
        </div>
        <div className="linha botoes">
          {status === 'preparando' && <button className="btn vermelho" onClick={() => acao('iniciar')}>▶ Iniciar transmissão</button>}
          {status === 'aovivo' && <button className="btn" onClick={() => acao('pausar')}>⏸ Pausar</button>}
          {status === 'pausado' && <button className="btn azul" onClick={() => acao('retomar')}>▶ Retomar</button>}
          {noAr && <button className="btn" onClick={() => confirm('Encerrar a transmissão?') && acao('encerrar')}>■ Encerrar</button>}
          <button className="btn" onClick={() => confirm('Zerar tudo e voltar ao início?') && acao('reiniciar')}>↺ Reiniciar simulação</button>
        </div>
        <div className="linha">
          <label>Velocidade
            <select value={estado.velocidade} onChange={(e) => acao('velocidade', { valor: Number(e.target.value) })}>
              {[1, 2, 5, 10, 20, 30].map((v) => <option key={v} value={v}>{v}×</option>)}
            </select>
          </label>
          <span className="dica">Acima de 1× o tempo simulado corre mais rápido que o relógio: os horários enviados ao LiveMetria ficam à frente da hora real.</span>
        </div>
        <div className="linha botoes">
          <span>Avançar no tempo:</span>
          {[1, 5, 15].map((m) => <button key={m} className="btn pequeno" disabled={status !== 'aovivo'} onClick={() => acao('avancar', { segundos: m * 60 })}>+{m} min</button>)}
        </div>
        <ConfigLive config={config} />
      </section>

      <section className="painel">
        <h2>Cenários de teste <small>(gatilhos do LiveMetria)</small></h2>
        {estado.efeitos.length > 0 && (
          <div className="efeitos">
            {estado.efeitos.map((e) => (
              <div key={e.id} className="efeito">
                <span className="gatilho">{e.gatilho}</span> {e.rotulo} <b>{duracao(e.restanteSeg)}</b>
                <button className="btn pequeno" onClick={() => acao('pararCenario', { id: e.id })}>Parar</button>
              </div>
            ))}
          </div>
        )}
        <div className="cenarios">
          {Object.entries(estado.cenarios).map(([tipo, c]) => <Cenario key={tipo} tipo={tipo} c={c} desabilitado={status !== 'aovivo'} />)}
        </div>
      </section>

      <BloqueioTela bloqueio={estado.bloqueio} noAr={noAr} />

      <div className="duas-colunas">
        <ChatManual noAr={noAr} />
        <PonteLiveMetria ponte={estado.ponte} />
      </div>

      <section className="painel">
        <h2>Registro de eventos</h2>
        <ul className="eventos">
          {[...estado.eventos].reverse().map((e) => (
            <li key={e.id} className={`ev-${e.tipo}`}><span className="msg-hora">{duracao(e.t)} · {hora(e.momento)}</span> {e.texto}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Cenario({ tipo, c, desabilitado }) {
  const [dur, setDur] = useState(c.duracaoMin ?? '');
  return (
    <div className="cenario">
      <div className="cenario-topo"><span className="gatilho">{c.gatilho}</span><b>{c.rotulo}</b></div>
      <p>{c.desc}</p>
      <div className="cenario-acoes">
        {!c.instantaneo && (
          <label>min <input type="number" min="0.5" step="0.5" value={dur} onChange={(e) => setDur(e.target.value)} /></label>
        )}
        <button className="btn pequeno azul" disabled={desabilitado} onClick={() => acao('cenario', { cenario: tipo, duracaoMin: dur })}>Aplicar</button>
      </div>
    </div>
  );
}

function ConfigLive({ config }) {
  const [f, setF] = useState(null);
  useEffect(() => { if (!f) setF({ titulo: config.titulo, duracaoPrevistaMin: config.duracaoPrevistaMin, audienciaBase: config.audienciaBase, canalNome: config.canal.nome, canalHandle: config.canal.handle, autoEncerrar: config.autoEncerrar }); }, [config, f]);
  if (!f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <form className="form-grid" onSubmit={(e) => { e.preventDefault(); acao('config', f); }}>
      <label className="largo">Título da live<input value={f.titulo} onChange={set('titulo')} /></label>
      <label>Nome do canal (nomeLoja)<input value={f.canalNome} onChange={set('canalNome')} /></label>
      <label>@ do canal (handle)<input value={f.canalHandle} onChange={set('canalHandle')} /></label>
      <label>Duração prevista (min)<input type="number" value={f.duracaoPrevistaMin} onChange={set('duracaoPrevistaMin')} /></label>
      <label>Audiência base (espectadores)<input type="number" value={f.audienciaBase} onChange={set('audienciaBase')} /></label>
      <label className="check"><input type="checkbox" checked={f.autoEncerrar} onChange={set('autoEncerrar')} /> Encerrar sozinho na duração prevista</label>
      <button className="btn azul">Salvar configuração</button>
    </form>
  );
}

/** Bloqueio de tela: a "plataforma" derruba a sessão (por tempo ou na hora) e só o operador libera. */
function BloqueioTela({ bloqueio: b, noAr }) {
  const [media, setMedia] = useState(b.mediaMin);
  const [modo, setModo] = useState(b.modo);
  const [tipoAgora, setTipoAgora] = useState('aleatorio');
  const sessoes = b.historico.filter((h) => h.sessaoDurouSeg != null && h.origem === 'automático');
  const mediaReal = sessoes.length ? sessoes.reduce((s, h) => s + h.sessaoDurouSeg, 0) / sessoes.length : null;
  return (
    <section className="painel">
      <h2>Bloqueio de tela <small>(sessão derrubada pela plataforma)</small></h2>
      <p className="dica">
        Simula o que acontece no TikTok: depois de alguns minutos a sessão cai e o Live Studio e o Painel da live viram uma
        tela de login, de verificação ou de "desconectado", sem nenhum número. A live continua por trás (o Gabarito segue
        gravando, com as colunas <code>telaBloqueada</code> e <code>tipoBloqueio</code>). Só o operador libera, aqui embaixo, como o login que só uma pessoa faz.
        <br />No tipo <b>Sutil</b> não aparece tela nenhuma: a página continua igual (AO VIVO, relógio andando, saúde "Excelente"),
        mas números, chat e atividade ficam presos no instante do bloqueio. Só dá para perceber comparando leituras:
        números idênticos, "Dados atualizados às" parado no Painel e nenhuma mensagem nova no chat.
      </p>
      <div className="bloqueio-status">
        {b.ativo
          ? <span className="tag-bloqueado">BLOQUEADA · {b.tipos[b.tipo]}</span>
          : <span className="tag-liberado">Tela liberada</span>}
        {b.ativo && <span className="relogio"><small>Bloqueada há</small>{duracao(b.bloqueadoHaSeg)}</span>}
        {b.sessaoHaSeg != null && <span className="relogio"><small>Sessão atual</small>{duracao(b.sessaoHaSeg)}</span>}
        {b.proximoEmSeg != null && <span className="relogio"><small>Próximo bloqueio em</small>{duracao(b.proximoEmSeg)}</span>}
        {mediaReal != null && <span className="relogio"><small>Duração média das sessões</small>{duracao(mediaReal)}</span>}
      </div>
      <div className="linha botoes">
        {b.ativo
          ? <button className="btn azul" onClick={() => acao('desbloquear')}>🔓 Liberar (login do operador)</button>
          : <>
              <select value={tipoAgora} onChange={(e) => setTipoAgora(e.target.value)} aria-label="Tipo de bloqueio">
                <option value="aleatorio">Tipo aleatório</option>
                {Object.entries(b.tipos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button className="btn vermelho" disabled={!noAr} onClick={() => acao('bloquear', { modo: tipoAgora })}>🔒 Bloquear agora</button>
            </>}
      </div>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); acao('configBloqueio', { auto: b.auto, mediaMin: media, modo }); }}>
        <label>Sessão dura em média (min)<input type="number" min="0.5" step="0.5" value={media} onChange={(e) => setMedia(e.target.value)} /></label>
        <label>Tipo do bloqueio automático
          <select value={modo} onChange={(e) => setModo(e.target.value)}>
            <option value="aleatorio">Aleatório</option>
            {Object.entries(b.tipos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button type="submit" className="btn">Salvar</button>
        {b.auto
          ? <button type="button" className="btn vermelho" onClick={() => acao('configBloqueio', { auto: false })}>Desligar bloqueio automático</button>
          : <button type="button" className="btn azul" onClick={() => acao('configBloqueio', { auto: true, mediaMin: media, modo })}>Ligar bloqueio automático</button>}
      </form>
      <p className="dica">O tempo de cada sessão é sorteado entre 60% e 140% da média, em tempo real (não acelera com a velocidade da simulação).</p>
      {b.historico.length > 0 && (
        <div className="tabela-wrap">
          <table className="tabela compacta">
            <thead><tr><th>Início</th><th>Tempo da live</th><th>Tipo</th><th>Origem</th><th>Sessão durou</th><th>Ficou bloqueada</th></tr></thead>
            <tbody>
              {[...b.historico].reverse().map((h) => (
                <tr key={h.inicio}>
                  <td>{hora(h.inicio)}</td><td>{duracao(h.tLive)}</td><td>{b.tipos[h.tipo]}</td><td>{h.origem}</td>
                  <td>{h.sessaoDurouSeg != null ? duracao(h.sessaoDurouSeg) : '—'}</td>
                  <td>{h.bloqueadoSeg != null ? duracao(h.bloqueadoSeg) : 'ainda bloqueada'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ChatManual({ noAr }) {
  const [autor, setAutor] = useState('@cliente.teste');
  const [texto, setTexto] = useState('');
  const [sc, setSc] = useState('');
  const prontas = ['quanto custa o Sérum Vitamina C?', 'tem frete grátis?', 'isso é golpe', 'travou aqui', 'parcela em quantas vezes?'];
  const enviar = async (t) => {
    const msg = (t ?? texto).trim();
    if (!msg) return;
    await acao('enviarChat', { autor, texto: msg, superChat: sc ? Number(sc) : undefined });
    if (!t) setTexto('');
  };
  return (
    <section className="painel">
      <h2>Chat manual (como espectador)</h2>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
        <label>Autor<input value={autor} onChange={(e) => setAutor(e.target.value)} /></label>
        <label>Super Chat (R$, opcional)<input type="number" value={sc} onChange={(e) => setSc(e.target.value)} /></label>
        <label className="largo">Mensagem<input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={200} /></label>
        <button className="btn azul" disabled={!noAr}>Enviar no chat</button>
      </form>
      <div className="linha botoes">
        {prontas.map((t) => <button key={t} className="btn pequeno" disabled={!noAr} onClick={() => enviar(t)}>{t}</button>)}
      </div>
    </section>
  );
}

function PonteLiveMetria({ ponte }) {
  const [f, setF] = useState(null);
  const [teste, setTeste] = useState(null);
  useEffect(() => { if (!f && ponte) setF({ ...ponte.config, apiKey: '' }); }, [ponte, f]);
  if (!f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const salvar = async (extra = {}) => { const r = await api('/api/ponte', { ...f, ...extra }); setF({ ...r.config, apiKey: '' }); };
  const st = ponte.status;
  return (
    <section className="painel">
      <h2>Envio direto ao LiveMetria <small>(opcional)</small></h2>
      <p className="dica">
        Desligado, quem coleta é o robô lendo a tela do Studio (teste completo). Ligado, o próprio simulador faz o papel do
        coletor e chama <code>/api/robo/iniciar</code>, <code>leitura</code>, <code>chat</code> e <code>encerrar</code> com os valores do painel.
      </p>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
        <label className="largo">URL da API<input value={f.url} onChange={set('url')} /></label>
        <label className="largo">Chave do robô (Robo:ApiKey){ponte.config.temChave && <small> · já configurada</small>}
          <input type="password" value={f.apiKey} onChange={set('apiKey')} placeholder={ponte.config.temChave ? '••••••• (deixe vazio para manter)' : ''} autoComplete="off" />
        </label>
        <label>Intervalo (s)<input type="number" min="2" max="60" value={f.intervaloSeg} onChange={set('intervaloSeg')} /></label>
        <label className="check"><input type="checkbox" checked={f.enviarChat} onChange={set('enviarChat')} /> Enviar chat e atividade</label>
        <label className="check"><input type="checkbox" checked={f.treino} onChange={set('treino')} /> Marcar como treino</label>
        <label className="check"><input type="checkbox" checked={f.gerarInsights} onChange={set('gerarInsights')} /> Ligar motor interno (gerarInsights)</label>
        <div className="linha botoes largo">
          <button type="button" className="btn" onClick={async () => { await salvar(); setTeste(await api('/api/ponte/testar', {})); }}>Testar conexão</button>
          {ponte.config.ativo
            ? <button type="button" className="btn vermelho" onClick={() => salvar({ ativo: false })}>Desligar envio</button>
            : <button type="button" className="btn azul" onClick={() => salvar({ ativo: true })}>Ligar envio</button>}
        </div>
      </form>
      <dl className="ponte-status">
        <dt>Estado</dt><dd>{ponte.config.ativo ? '🟢 Enviando' : '⚪ Desligado'}{st.liveId ? ` · live #${st.liveId}` : ''}</dd>
        <dt>Última chamada</dt><dd>{st.ultimaChamada ? `${st.ultimaChamada.acao} → ${st.ultimaChamada.status} (${st.ultimaChamada.ms} ms) às ${hora(st.ultimaChamada.em)}` : '—'}</dd>
        <dt>Leituras enviadas</dt><dd>{int(st.leiturasEnviadas)}</dd>
        <dt>Mensagens enviadas</dt><dd>{int(st.mensagensEnviadas)}</dd>
        {st.ultimoErro && <><dt>Erro</dt><dd className="erro">{st.ultimoErro}</dd></>}
        {teste && <><dt>Teste</dt><dd>{teste.teste?.status === 200 ? '✅ Conectado (chave aceita)' : teste.teste?.status === 401 ? '❌ 401: chave do robô inválida' : `❌ ${teste.teste?.status ?? 'erro'}`}</dd></>}
      </dl>
    </section>
  );
}
