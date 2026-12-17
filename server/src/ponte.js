// Ponte opcional: o próprio simulador envia as leituras para a API do LiveMetria (/api/robo/*),
// fazendo o papel do coletor. Serve para testar a ingestão do LiveMetria sem o robô no Chrome.
// O teste principal (robô lendo a tela) não depende disto: deixe a ponte desligada nesse caso.

const CAMPOS_LEITURA = [
  'espectadoresAgora', 'espectadoresTotal', 'visualizacoes', 'gmv', 'pedidos', 'itens', 'carrinhos',
  'comentarios', 'curtidas', 'compartilhamentos', 'impressoesProduto', 'cliquesProduto', 'novosSeguidores',
  'tempoMedioSeg', 'produtoFixado', 'estoqueProdutoFixado', 'estoqueInicialProdutoFixado',
  'impressoesLive', 'viewsMais1Min', 'taxaSeguidasPct', 'trafego', 'publico',
];

/** Monta a leitura exatamente com os nomes de campo do POST /api/robo/leitura. */
export function payloadLeitura(painel) {
  const out = { momento: painel.momento };
  for (const c of CAMPOS_LEITURA) if (painel[c] != null) out[c] = painel[c];
  out.produtos = painel.produtos.map(({ nome, preco, estoque, fixado, impressoes, views, cliques, carrinhos, pedidos, gmv }) =>
    ({ nome, preco, estoque, fixado, impressoes, views, cliques, carrinhos, pedidos, gmv }));
  return out;
}

export class Ponte {
  constructor(sim) {
    this.sim = sim;
    this.config = {
      ativo: false,
      url: 'http://localhost:5080',
      apiKey: '',
      intervaloSeg: 5,
      enviarChat: true,
      gerarInsights: false,
      treino: true,
    };
    this.liveId = null;
    this.ultimoChatId = 0;
    this.ultimaAtivId = 0;
    this.ocupado = false;
    this.status = { ultimaChamada: null, ultimoStatus: null, ultimoErro: null, leiturasEnviadas: 0, mensagensEnviadas: 0, liveId: null };
    this.timer = null;
    this.agendar();
  }

  publico() {
    const { apiKey, ...resto } = this.config;
    return { config: { ...resto, temChave: !!apiKey }, status: this.status };
  }

  configurar(c) {
    const cfg = this.config;
    if (c.url != null) cfg.url = String(c.url).replace(/\/+$/, '');
    if (c.apiKey) cfg.apiKey = String(c.apiKey);
    if (c.intervaloSeg != null) cfg.intervaloSeg = Math.min(60, Math.max(2, Number(c.intervaloSeg) || 5));
    for (const k of ['ativo', 'enviarChat', 'gerarInsights', 'treino']) if (c[k] != null) cfg[k] = !!c[k];
    if (!cfg.ativo) this.liveId = null;
    this.agendar();
  }

  agendar() {
    clearInterval(this.timer);
    this.timer = setInterval(() => this.ciclo().catch(() => {}), this.config.intervaloSeg * 1000);
  }

  identificacao() {
    const { canal } = this.sim.config;
    return { handle: canal.handle, nomeLoja: canal.nome };
  }

  async chamar(acao, corpo) {
    const metodo = acao === 'ping' ? 'GET' : 'POST';
    const ini = Date.now();
    try {
      const resp = await fetch(`${this.config.url}/api/robo/${acao}`, {
        method: metodo,
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': this.config.apiKey },
        body: metodo === 'POST' ? JSON.stringify(corpo ?? {}) : undefined,
        signal: AbortSignal.timeout(8000),
      });
      const texto = await resp.text();
      let json = null;
      try { json = JSON.parse(texto); } catch { /* corpo não JSON */ }
      this.status.ultimaChamada = { acao, status: resp.status, ms: Date.now() - ini, em: new Date().toISOString() };
      this.status.ultimoStatus = resp.status;
      this.status.ultimoErro = resp.ok ? null : (json?.erro ?? texto.slice(0, 200));
      return { status: resp.status, json };
    } catch (e) {
      this.status.ultimaChamada = { acao, status: 'erro', ms: Date.now() - ini, em: new Date().toISOString() };
      this.status.ultimoStatus = 'erro';
      this.status.ultimoErro = e.cause?.code ?? e.message;
      return { status: 'erro', json: null };
    }
  }

  async testar() {
    return this.chamar('ping');
  }

  async ciclo() {
    if (!this.config.ativo || this.ocupado) return;
    const sim = this.sim;
    this.ocupado = true;
    try {
      if (sim.status === 'preparando') return;
      if (sim.status === 'encerrada') {
        if (this.liveId) {
          await this.enviarChat();
          await this.chamar('leitura', { ...this.identificacao(), liveId: this.liveId, ...payloadLeitura(sim.calcPainel()) });
          await this.chamar('encerrar', { ...this.identificacao(), liveId: this.liveId });
          this.liveId = null;
          this.status.liveId = null;
        }
        return;
      }
      if (!this.liveId) {
        const r = await this.chamar('iniciar', {
          ...this.identificacao(), titulo: sim.config.titulo, duracaoPrevistaMin: sim.config.duracaoPrevistaMin,
          treino: this.config.treino, plataforma: 'YouTube',
        });
        if (r.status !== 200) return;
        this.liveId = r.json?.liveId ?? null;
        this.status.liveId = this.liveId;
        this.ultimoChatId = 0;
        this.ultimaAtivId = 0;
      }
      // Tela bloqueada: um coletor real não vê número nenhum, então não envia leitura nem chat
      // (no bloqueio sutil a tela parece normal: o coletor continua enviando, só que os números presos)
      if (sim.bloqueio.ativo && sim.bloqueio.tipo !== 'sutil') { this.status.ultimoErro = 'Tela bloqueada no simulador: nenhuma leitura enviada.'; return; }
      // Leitura do que o painel MOSTRA (se estiver congelado, manda os números congelados, como um coletor real faria)
      const r = await this.chamar('leitura', {
        ...this.identificacao(), liveId: this.liveId, gerarInsights: this.config.gerarInsights,
        ...payloadLeitura(sim.painelVisivel()),
      });
      if (r.status === 200) this.status.leiturasEnviadas++;
      if (r.status === 409) { this.liveId = null; this.status.liveId = null; return; }
      await this.enviarChat();
    } finally {
      this.ocupado = false;
    }
  }

  async enviarChat() {
    if (!this.config.enviarChat || !this.liveId) return;
    const sim = this.sim;
    const limite = sim.sutil ? sim.sutil.chatAteId : Infinity;
    const limiteAtiv = sim.sutil ? sim.sutil.ativAteId : Infinity;
    const msgs = sim.chat.filter((m) => m.id <= limite && m.id > this.ultimoChatId && !m.removida && m.tipo !== 'canal');
    const ativ = sim.atividades.filter((a) => a.id <= limiteAtiv && a.id > this.ultimaAtivId && ['entrada', 'inscrito', 'membro', 'superchat'].includes(a.tipo));
    if (!msgs.length && !ativ.length) return;
    const r = await this.chamar('chat', {
      ...this.identificacao(), liveId: this.liveId,
      mensagens: msgs.slice(-200).map((m) => ({ autor: m.autor, texto: m.texto, momento: m.momento, selo: m.selo })),
      atividades: ativ.slice(-100).map((a) => ({ tipo: a.tipo, texto: a.texto, momento: a.momento })),
    });
    if (r.status === 200) {
      this.status.mensagensEnviadas += msgs.length;
      if (msgs.length) this.ultimoChatId = msgs[msgs.length - 1].id;
      if (ativ.length) this.ultimaAtivId = ativ[ativ.length - 1].id;
    }
  }
}
