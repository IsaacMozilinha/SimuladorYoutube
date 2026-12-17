// Motor da simulação de uma live shopping no YouTube.
// Cada passo = 1 segundo simulado. Todos os totais são acumulados desde o início, como no YouTube Studio.
import {
  CANAL_PADRAO, TITULO_PADRAO, PRODUTOS_PADRAO, FONTES_TRAFEGO, GENERO, IDADE, REGIAO,
  NOMES, SOBRENOMES, SELOS, FRASES, VALORES_SUPERCHAT,
} from './catalogo.js';

// ---------- utilitários de sorteio ----------
const rnd = Math.random;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const r2 = (x) => Math.round(x * 100) / 100;
function gauss() {
  let u = 0, v = 0;
  while (!u) u = rnd();
  while (!v) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function poisson(l) {
  if (!(l > 0)) return 0;
  if (l > 30) return Math.max(0, Math.round(l + Math.sqrt(l) * gauss()));
  const L = Math.exp(-l);
  let k = 0, p = 1;
  do { k++; p *= rnd(); } while (p > L);
  return k - 1;
}
const escolher = (arr) => arr[Math.floor(rnd() * arr.length)];
function escolherPeso(lista, chave = 'peso') {
  const total = lista.reduce((s, x) => s + x[chave], 0);
  let a = rnd() * total;
  for (const x of lista) { a -= x[chave]; if (a <= 0) return x; }
  return lista[lista.length - 1];
}
const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------- catálogo de cenários de teste (gatilhos do LiveMetria) ----------
export const CENARIOS = {
  queda: { gatilho: 'G1', rotulo: 'Queda de audiência (−40%)', duracaoMin: 6, desc: 'Espectadores simultâneos caem cerca de 40% em 1 a 2 min e a retenção piora.' },
  pico: { gatilho: 'G11', rotulo: 'Pico de audiência (+60%)', duracaoMin: 6, desc: 'Entra muita gente em pouco tempo: espectadores sobem cerca de 60%.' },
  chatFrio: { gatilho: 'G4', rotulo: 'Chat frio', duracaoMin: 8, desc: 'O ritmo de mensagens cai para cerca de 10% do normal.' },
  chatQuente: { gatilho: '—', rotulo: 'Chat agitado (3×)', duracaoMin: 5, desc: 'Três vezes mais mensagens por minuto.' },
  ctrBaixo: { gatilho: 'G7', rotulo: 'Produto fixado sem cliques', duracaoMin: 8, desc: 'A taxa de cliques do produto fixado cai para 10% do normal.' },
  cliqueSemCarrinho: { gatilho: 'G6', rotulo: 'Clique sem carrinho', duracaoMin: 8, desc: 'O público clica nos produtos, mas quase ninguém adiciona ao carrinho.' },
  semPedido: { gatilho: 'G15', rotulo: 'Nenhum pedido', duracaoMin: 13, desc: 'Nenhum pedido é concluído (carrinhos continuam).' },
  retencaoBaixa: { gatilho: 'G3', rotulo: 'Retenção baixa', duracaoMin: 8, desc: 'Quem chega sai rápido: o tempo médio de exibição cai.' },
  congelar: { gatilho: 'G17', rotulo: 'Números congelados', duracaoMin: 7, desc: 'O painel do Studio para de atualizar (a live continua por trás).' },
  turbo: { gatilho: 'T1', rotulo: 'Turbo (publicidade)', duracaoMin: 10, desc: 'Tráfego pago: mais espectadores vindos de "Publicidade no YouTube", com retenção menor.' },
  esgotarFixado: { gatilho: 'G10', rotulo: 'Esgotar produto fixado', instantaneo: true, desc: 'Zera o estoque do produto fixado.' },
  estoqueBaixo: { gatilho: 'G10', rotulo: 'Estoque baixo no fixado', instantaneo: true, desc: 'Deixa o produto fixado com 10% do estoque inicial.' },
  rajadaPedidos: { gatilho: 'G8', rotulo: 'Rajada de pedidos no fixado', instantaneo: true, desc: '4 pedidos do produto fixado em cerca de 2 min.' },
  perguntas: { gatilho: 'PERG', rotulo: 'Rajada de perguntas', instantaneo: true, desc: '5 perguntas de compra no chat em 30 s.' },
  ataque: { gatilho: 'ATAQUE', rotulo: 'Ataque no chat', instantaneo: true, desc: '3 mensagens de desconfiança ("golpe", "não comprem").' },
  tecnico: { gatilho: 'TECNICO', rotulo: 'Queixas técnicas', instantaneo: true, desc: '4 mensagens de "travou", "sem som".' },
  entradas: { gatilho: 'ENTRADA', rotulo: 'Onda de entradas', instantaneo: true, desc: '12 pessoas entram em 20 s (aparece em Atividade).' },
  superchat: { gatilho: '—', rotulo: 'Super Chat', instantaneo: true, desc: 'Um Super Chat com pergunta.' },
};

// ---------- bloqueio de tela (sessão derrubada pela plataforma) ----------
// Simula o EFEITO observado no TikTok: depois de alguns minutos a sessão cai e a tela das métricas some.
// Não simula detecção de automação: o bloqueio vem por tempo (média configurável) ou por clique no Controle.
export const TIPOS_BLOQUEIO = {
  sessao: 'Sessão expirada (pede login)',
  verificacao: 'Verificação de segurança (confirme que é humano)',
  desconectado: 'Desconectado (conta aberta em outro lugar)',
  // Conta logada: a página não muda e não aparece aviso nenhum. Os números, o chat e a atividade simplesmente
  // param no momento do bloqueio; o relógio "Tempo no ar" e o selo AO VIVO continuam andando.
  // Só quem compara leituras percebe (números idênticos, "Dados atualizados às" parado, chat sem mensagem nova).
  sutil: 'Sutil (tela normal, dados param sem aviso)',
};

const PERMANENCIA_BASE = 240; // segundos médios que um espectador fica
const MAX_CHAT = 400;
const MAX_HIST = 20000;

export class Simulador {
  constructor() {
    this.config = {
      titulo: TITULO_PADRAO,
      duracaoPrevistaMin: 60,
      audienciaBase: 220,
      autoEncerrar: false,
      canal: { ...CANAL_PADRAO },
    };
    this.velocidade = 1;
    this.bloqueio = {
      auto: false, mediaMin: 5, modo: 'aleatorio',
      ativo: false, tipo: null, desde: null, proximoEm: null, sessaoDesde: null, historico: [],
    };
    this.reset();
  }

  reset() {
    if (this.bloqueio) {
      this.sutil = null;
      Object.assign(this.bloqueio, { ativo: false, tipo: null, desde: null, proximoEm: null, sessaoDesde: null, historico: [] });
    }
    this.status = 'preparando'; // preparando | aovivo | pausado | encerrada
    this.t = 0;
    this.inicioReal = null;
    this.ruido = 0;
    this.seq = 0;
    this.r = {
      espectadoresAgora: 0, espectadoresUnicos: 0, visualizacoes: 0, pico: 0,
      tempoTotalSeg: 0, viewsMais1Min: 0, impressoesLive: 0, viewsComImpressao: 0,
      curtidas: 0, compartilhamentos: 0, comentarios: 0, novosInscritos: 0,
      carrinhos: 0, pedidos: 0, itens: 0, gmv: 0, pedidosPerdidos: 0,
      superChats: 0, superChatValor: 0,
    };
    this.produtos = PRODUTOS_PADRAO.map((p) => ({
      ...p, estoqueInicial: p.estoque, fixado: false, fixadoDesde: null,
      impressoes: 0, views: 0, cliques: 0, carrinhos: 0, pedidos: 0, itens: 0, gmv: 0,
    }));
    this.fontes = FONTES_TRAFEGO.map((f) => ({ ...f, impressoes: 0, visualizacoes: 0, gmv: 0 }));
    this.publico = {
      inscritos: 0, naoInscritos: 0, novos: 0,
      genero: Object.fromEntries(GENERO.map((g) => [g.nome, 0])),
      idade: Object.fromEntries(IDADE.map((g) => [g.nome, 0])),
      regiao: Object.fromEntries(REGIAO.map((g) => [g.nome, 0])),
    };
    this.filaFunil = []; // {t, tipo: 'carrinho'|'pedido', pid}
    this.filaMais1Min = []; // {t, n}
    this.filaChat = []; // mensagens agendadas por cenários
    this.chat = [];
    this.mensagemFixada = null;
    this.atividades = [];
    this.banidos = new Set();
    this.efeitos = [];
    this.pedidosLista = []; // cada pedido concluído (Painel da live)
    this.minutos = []; // agregado por minuto da live
    this.numeroPedido = 40000 + Math.floor(rnd() * 50000);
    this.eventos = [];
    this.historico = [];
    this.serie = [];
    this.congelado = false;
    this.painelCongelado = null;
    this.ultimoPainel = null;
    this.publicoChat = Array.from({ length: 320 }, () => this.novoAutor());
    this.log('sistema', 'Simulador pronto. Clique em "Iniciar transmissão".');
  }

  // ---------- relógio ----------
  momento(t = this.t) {
    return new Date((this.inicioReal ?? Date.now()) + t * 1000);
  }

  log(tipo, texto) {
    this.eventos.push({ id: ++this.seq, t: this.t, momento: this.momento().toISOString(), tipo, texto });
    if (this.eventos.length > 300) this.eventos.shift();
  }

  novoAutor() {
    const n = escolher(NOMES), s = escolher(SOBRENOMES);
    const base = semAcento(`${n}${rnd() < 0.5 ? '.' : ''}${s}`).toLowerCase();
    return { handle: `@${base}${rnd() < 0.6 ? Math.floor(rnd() * 99) : ''}`, selo: escolherPeso(SELOS).selo };
  }

  autorAleatorio() {
    for (let i = 0; i < 10; i++) {
      const a = escolher(this.publicoChat);
      if (!this.banidos.has(a.handle)) return a;
    }
    return this.novoAutor();
  }

  // ---------- fatores dos cenários ativos ----------
  fatores() {
    const f = { viewers: 1, chat: 1, ctr: 1, carrinho: 1, pedido: 1, retencao: 1, ads: 0 };
    for (const e of this.efeitos) {
      switch (e.tipo) {
        case 'queda': f.viewers *= 0.6; f.retencao *= 0.7; break;
        case 'pico': f.viewers *= 1.6; break;
        case 'chatFrio': f.chat *= 0.1; break;
        case 'chatQuente': f.chat *= 3; break;
        case 'ctrBaixo': f.ctr *= 0.1; break;
        case 'cliqueSemCarrinho': f.carrinho *= 0.05; break;
        case 'semPedido': f.pedido = 0; break;
        case 'retencaoBaixa': f.retencao *= 0.35; break;
        case 'turbo': f.viewers *= 1.8; f.ads = 60; f.retencao *= 0.8; break;
        default: break;
      }
    }
    return f;
  }

  // ---------- 1 segundo simulado ----------
  passo() {
    if (this.status !== 'aovivo') return;
    const t = ++this.t;
    const f = this.fatores();
    const r = this.r;

    // Audiência
    const dur = this.config.duracaoPrevistaMin * 60;
    let rampa = Math.min(1, 0.12 + t / 240);
    if (t > dur - 300) rampa *= Math.max(0.7, 1 - (t - (dur - 300)) / 1500);
    this.ruido = clamp(this.ruido * 0.995 + gauss() * 0.006, -0.15, 0.15);
    const alvo = this.config.audienciaBase * rampa * f.viewers * (1 + this.ruido);
    const perm = PERMANENCIA_BASE * f.retencao;
    const v0 = r.espectadoresAgora;
    const saidas = Math.min(v0, poisson(v0 / perm));
    const chegadas = poisson(Math.max(0, v0 / perm + (alvo - v0) * 0.04));
    r.espectadoresAgora = v0 - saidas + chegadas;
    r.pico = Math.max(r.pico, r.espectadoresAgora);
    this.registrarChegadas(chegadas, f);

    this.filaMais1Min.push({ t: t + 60, n: chegadas * Math.exp(-60 / perm) });
    while (this.filaMais1Min.length && this.filaMais1Min[0].t <= t) r.viewsMais1Min += this.filaMais1Min.shift().n;
    r.tempoTotalSeg += r.espectadoresAgora;
    const b = this.bucket();
    b.somaEsp += r.espectadoresAgora; b.n++; b.espectadoresFim = r.espectadoresAgora; b.entradas += chegadas;

    const v = r.espectadoresAgora;
    // Engajamento
    r.curtidas += poisson(v * 0.0012);
    r.compartilhamentos += poisson(v * 0.00012);
    const novos = poisson(v * 0.00035);
    if (novos > 0) {
      r.novosInscritos += novos;
      this.publico.novos += novos;
      for (let i = 0; i < novos; i++) if (rnd() < 0.5) this.atividade('inscrito', `${this.autorAleatorio().handle} se inscreveu no canal`);
    }
    if (rnd() < v * 0.00002) this.atividade('membro', `${this.autorAleatorio().handle} virou membro do canal`);

    // Chat espontâneo
    const nMsg = poisson(v * 0.0035 * f.chat);
    for (let i = 0; i < nMsg; i++) this.mensagemEspontanea(f);
    while (this.filaChat.length && this.filaChat[0].t <= t) this.processarChatAgendado(this.filaChat.shift());

    // Funil de compras
    this.funil(v, chegadas, f);

    // Cenários que terminaram
    for (const e of [...this.efeitos]) {
      if (e.fimT <= t) {
        this.efeitos = this.efeitos.filter((x) => x !== e);
        if (e.tipo === 'congelar') { this.congelado = false; this.painelCongelado = null; }
        this.log('cenario', `Fim do cenário: ${CENARIOS[e.tipo].rotulo}`);
      }
    }

    if (t % 5 === 0) this.gravarHistorico();
    if (this.config.autoEncerrar && t >= dur) this.encerrar('Duração prevista atingida (encerramento automático).');
  }

  registrarChegadas(n, f) {
    const pesos = this.fontes.map((x) => ({ x, peso: x.canal === 'Publicidade no YouTube' ? f.ads : x.peso }));
    for (let i = 0; i < n; i++) {
      const fonte = escolherPeso(pesos).x;
      fonte.visualizacoes++;
      this.r.visualizacoes++;
      if (fonte.ctr) {
        const imp = 1 / fonte.ctr;
        fonte.impressoes += imp;
        this.r.impressoesLive += imp;
        this.r.viewsComImpressao++;
      }
      if (rnd() > 0.15) this.r.espectadoresUnicos++;
      if (rnd() < fonte.inscrito) this.publico.inscritos++; else this.publico.naoInscritos++;
      this.publico.genero[escolherPeso(GENERO).nome]++;
      this.publico.idade[escolherPeso(IDADE).nome]++;
      this.publico.regiao[escolherPeso(REGIAO).nome]++;
      if (rnd() < 0.1) this.atividade('entrada', `${this.autorAleatorio().handle} entrou na live`);
    }
  }

  funil(v, chegadas, f) {
    const t = this.t;
    if (v > 0) {
      for (const p of this.produtos) {
        const expo = p.fixado ? v * 0.012 + chegadas * 0.6 : v * 0.0018;
        const impr = poisson(expo);
        if (!impr) continue;
        p.impressoes += impr;
        const ctr = (p.fixado ? 0.09 * f.ctr : 0.045) * p.atratividade;
        const cliques = Math.min(impr, poisson(impr * ctr));
        p.cliques += cliques;
        for (let i = 0; i < cliques; i++) {
          if (rnd() > 0.92) continue; // saiu antes de a página do produto abrir
          p.views++;
          if (rnd() < 0.22 * f.carrinho) this.filaFunil.push({ t: t + 5 + rnd() * 35, tipo: 'carrinho', pid: p.id });
        }
      }
    }
    if (this.filaFunil.length) {
      const agora = [], depois = [];
      for (const ev of this.filaFunil) (ev.t <= t ? agora : depois).push(ev);
      this.filaFunil = depois;
      for (const ev of agora) {
        const p = this.produtos.find((x) => x.id === ev.pid);
        if (!p) continue;
        if (ev.tipo === 'carrinho') {
          if (f.carrinho < 1 && rnd() > f.carrinho) continue;
          p.carrinhos++; this.r.carrinhos++;
          if (rnd() < 0.42) this.filaFunil.push({ t: t + 15 + rnd() * 100, tipo: 'pedido', pid: p.id });
        } else {
          if (f.pedido === 0 && !ev.forcado) continue; // abandono de carrinho
          this.concluirPedido(p);
        }
      }
    }
  }

  concluirPedido(p) {
    if (p.estoque <= 0) { this.r.pedidosPerdidos++; return; }
    let qtd = rnd() < 0.8 ? 1 : rnd() < 0.85 ? 2 : 3;
    qtd = Math.min(qtd, p.estoque);
    const valor = r2(p.preco * qtd);
    p.estoque -= qtd; p.pedidos++; p.itens += qtd; p.gmv = r2(p.gmv + valor);
    this.r.pedidos++; this.r.itens += qtd; this.r.gmv = r2(this.r.gmv + valor);
    const fonte = escolherPeso(this.fontes.filter((x) => x.visualizacoes > 0).map((x) => ({ x, peso: x.visualizacoes })) || []);
    if (fonte?.x) fonte.x.gmv = r2(fonte.x.gmv + valor);
    const comprador = this.autorAleatorio().handle;
    this.pedidosLista.push({
      numero: `YT-${++this.numeroPedido}`, t: this.t, momento: this.momento().toISOString(),
      comprador, produto: p.nome, quantidade: qtd, precoUnitario: p.preco, valor, origem: fonte?.x?.canal ?? 'Direto ou desconhecido',
    });
    const b = this.bucket();
    b.pedidos++; b.gmv = r2(b.gmv + valor);
    if (rnd() < 0.3) this.adicionarMensagem({ ...this.autorAleatorio(), texto: escolher(FRASES.compra).replace('{produto}', p.nome), tipo: 'compra' });
    if (p.estoque === 0) this.log('estoque', `Produto esgotado: ${p.nome}`);
  }

  // ---------- chat ----------
  mensagemEspontanea(f) {
    const a = this.autorAleatorio();
    const pesos = [
      { tipo: 'comentario', peso: 74 }, { tipo: 'pergunta', peso: f.chat < 1 ? 8 : 20 },
      { tipo: 'tecnico', peso: 0.8 }, { tipo: 'ataque', peso: 0.3 },
    ];
    const tipo = escolherPeso(pesos).tipo;
    const prod = this.produtoCitado();
    const texto = escolher(FRASES[tipo]).replace('{produto}', prod.nome);
    const msg = { ...a, texto, tipo };
    if (rnd() < 0.004) msg.superChat = escolher(VALORES_SUPERCHAT);
    this.adicionarMensagem(msg);
  }

  produtoCitado() {
    const fix = this.produtos.find((p) => p.fixado);
    return fix && rnd() < 0.6 ? fix : escolher(this.produtos);
  }

  agendarChat(n, intervaloSeg, gerar) {
    for (let i = 0; i < n; i++) this.filaChat.push({ t: this.t + 1 + Math.round((i * intervaloSeg) / Math.max(1, n - 1)), gerar });
    this.filaChat.sort((a, b) => a.t - b.t);
  }

  processarChatAgendado(item) {
    item.gerar();
  }

  adicionarMensagem({ handle, selo, texto, tipo, superChat }) {
    const msg = {
      id: ++this.seq, t: this.t, momento: this.momento().toISOString(),
      autor: handle, selo: selo ?? null, texto, tipo: tipo ?? classificar(texto), removida: false,
    };
    if (superChat) {
      msg.superChat = superChat;
      this.r.superChats++; this.r.superChatValor += superChat;
      this.atividade('superchat', `${handle} enviou um Super Chat de R$ ${superChat.toFixed(2).replace('.', ',')}`);
    }
    this.chat.push(msg);
    this.r.comentarios++;
    if (this.chat.length > MAX_CHAT) this.chat.shift();
    return msg;
  }

  atividade(tipo, texto) {
    this.atividades.push({ id: ++this.seq, t: this.t, momento: this.momento().toISOString(), tipo, texto });
    if (this.atividades.length > 300) this.atividades.shift();
  }

  // ---------- cenários ----------
  aplicarCenario(tipo, duracaoMin) {
    const c = CENARIOS[tipo];
    if (!c) throw new Error(`Cenário desconhecido: ${tipo}`);
    if (this.status !== 'aovivo') throw new Error('Inicie (ou retome) a transmissão antes de aplicar um cenário.');
    const fix = this.produtos.find((p) => p.fixado);
    if (c.instantaneo) {
      switch (tipo) {
        case 'esgotarFixado':
        case 'estoqueBaixo':
          if (!fix) throw new Error('Fixe um produto antes.');
          fix.estoque = tipo === 'esgotarFixado' ? 0 : Math.max(1, Math.round(fix.estoqueInicial * 0.1));
          break;
        case 'rajadaPedidos': {
          if (!fix) throw new Error('Fixe um produto antes.');
          for (let i = 0; i < 4; i++) {
            fix.cliques++; fix.views++; fix.impressoes += 3; fix.carrinhos++; this.r.carrinhos++;
            this.filaFunil.push({ t: this.t + 5 + i * 30, tipo: 'pedido', pid: fix.id, forcado: true });
          }
          break;
        }
        case 'perguntas':
          this.agendarChat(5, 30, () => {
            const prod = this.produtoCitado();
            this.adicionarMensagem({ ...this.autorAleatorio(), texto: escolher(FRASES.pergunta).replace('{produto}', prod.nome), tipo: 'pergunta' });
          });
          break;
        case 'ataque':
          this.agendarChat(3, 15, () => this.adicionarMensagem({ ...this.novoAutor(), selo: null, texto: escolher(FRASES.ataque), tipo: 'ataque' }));
          break;
        case 'tecnico':
          this.agendarChat(4, 20, () => this.adicionarMensagem({ ...this.autorAleatorio(), texto: escolher(FRASES.tecnico), tipo: 'tecnico' }));
          break;
        case 'entradas':
          this.agendarChat(12, 20, () => {
            const a = this.autorAleatorio();
            this.atividade('entrada', `${a.handle} entrou na live`);
            this.r.espectadoresAgora++; this.r.visualizacoes++; this.r.espectadoresUnicos++;
            this.r.pico = Math.max(this.r.pico, this.r.espectadoresAgora);
            const fonte = this.fontes[0]; fonte.visualizacoes++; fonte.impressoes += 1 / fonte.ctr;
            this.r.impressoesLive += 1 / fonte.ctr; this.r.viewsComImpressao++;
            this.publico.naoInscritos++;
          });
          break;
        case 'superchat': {
          const prod = this.produtoCitado();
          this.adicionarMensagem({ ...this.autorAleatorio(), texto: `Comprei 2! O ${prod.nome} chega antes do Natal?`, tipo: 'pergunta', superChat: escolher([20, 50, 100]) });
          break;
        }
        default: break;
      }
      this.log('cenario', `Cenário aplicado: ${c.rotulo} (${c.gatilho})`);
      return;
    }
    const dur = Math.max(0.5, Number(duracaoMin) || c.duracaoMin);
    this.efeitos = this.efeitos.filter((e) => e.tipo !== tipo);
    this.efeitos.push({ id: ++this.seq, tipo, inicioT: this.t, fimT: this.t + Math.round(dur * 60) });
    if (tipo === 'congelar') { this.painelCongelado = this.calcPainel(); this.minutosCongelados = this.minutosAte(this.t); this.congelado = true; }
    this.log('cenario', `Início do cenário: ${c.rotulo} (${c.gatilho}) por ${dur} min`);
  }

  pararCenario(id) {
    const e = this.efeitos.find((x) => x.id === Number(id));
    if (!e) return;
    e.fimT = this.t; // termina no próximo passo
    if (e.tipo === 'congelar') { this.congelado = false; this.painelCongelado = null; }
  }

  // ---------- ações ----------
  iniciar() {
    if (this.status !== 'preparando') throw new Error('A transmissão já foi iniciada.');
    this.status = 'aovivo';
    this.inicioReal = Date.now();
    this.log('live', 'Transmissão iniciada.');
    this.bloqueio.sessaoDesde = Date.now();
    this.agendarBloqueio();
    this.atividade('sistema', 'A transmissão começou');
  }

  encerrar(motivo = 'Transmissão encerrada.') {
    if (this.status === 'encerrada' || this.status === 'preparando') return;
    this.gravarHistorico();
    this.status = 'encerrada';
    this.r.espectadoresAgora = 0;
    this.efeitos = []; this.congelado = false; this.painelCongelado = null;
    this.gravarHistorico();
    this.log('live', motivo);
  }

  acao(tipo, d = {}) {
    switch (tipo) {
      case 'iniciar': this.iniciar(); break;
      case 'pausar': if (this.status === 'aovivo') { this.status = 'pausado'; this.log('live', 'Simulação pausada.'); } break;
      case 'retomar': if (this.status === 'pausado') { this.status = 'aovivo'; this.log('live', 'Simulação retomada.'); } break;
      case 'encerrar': this.encerrar(); break;
      case 'reiniciar': this.reset(); break;
      case 'velocidade': this.velocidade = clamp(Number(d.valor) || 1, 1, 30); this.log('sistema', `Velocidade: ${this.velocidade}×`); break;
      case 'avancar': {
        const s = clamp(Number(d.segundos) || 60, 1, 3600);
        for (let i = 0; i < s && this.status === 'aovivo'; i++) this.passo();
        this.log('sistema', `Avançou ${s} s simulados.`);
        break;
      }
      case 'config': {
        const c = this.config;
        if (d.titulo != null) c.titulo = String(d.titulo).slice(0, 100);
        if (d.duracaoPrevistaMin != null) c.duracaoPrevistaMin = clamp(Number(d.duracaoPrevistaMin) || 60, 5, 600);
        if (d.audienciaBase != null) c.audienciaBase = clamp(Number(d.audienciaBase) || 200, 5, 50000);
        if (d.autoEncerrar != null) c.autoEncerrar = !!d.autoEncerrar;
        if (d.canalNome) c.canal.nome = String(d.canalNome).slice(0, 60);
        if (d.canalHandle) c.canal.handle = '@' + String(d.canalHandle).replace(/^@+/, '').slice(0, 40);
        this.log('sistema', 'Configuração atualizada.');
        break;
      }
      case 'fixarProduto': {
        const p = this.produtos.find((x) => x.id === d.id);
        if (!p) throw new Error('Produto não encontrado.');
        for (const x of this.produtos) { x.fixado = false; x.fixadoDesde = null; }
        p.fixado = true; p.fixadoDesde = this.t;
        this.log('produto', `Produto fixado: ${p.nome}`);
        break;
      }
      case 'desafixarProduto':
        for (const x of this.produtos) { x.fixado = false; x.fixadoDesde = null; }
        this.log('produto', 'Nenhum produto fixado.');
        break;
      case 'editarProduto': {
        const p = this.produtos.find((x) => x.id === d.id);
        if (!p) throw new Error('Produto não encontrado.');
        if (d.preco != null) p.preco = Math.max(0.01, r2(Number(d.preco)));
        if (d.estoque != null) { p.estoque = Math.max(0, Math.round(Number(d.estoque))); if (p.estoque > p.estoqueInicial) p.estoqueInicial = p.estoque; }
        this.log('produto', `Produto editado: ${p.nome} (R$ ${p.preco}, estoque ${p.estoque})`);
        break;
      }
      case 'interagirProduto': {
        // Interação manual de um espectador (página "Assistir"): soma exatamente 1 no funil, para testes de contagem
        const p = this.produtos.find((x) => x.id === d.id);
        if (!p) throw new Error('Produto não encontrado.');
        if (this.status !== 'aovivo' && this.status !== 'pausado') throw new Error('A transmissão não está no ar.');
        const etapa = d.etapa ?? 'pedido';
        p.impressoes++; p.cliques++; p.views++;
        if (etapa === 'carrinho' || etapa === 'pedido') { p.carrinhos++; this.r.carrinhos++; }
        if (etapa === 'pedido') {
          const antes = this.r.pedidos;
          this.concluirPedido(p);
          if (this.r.pedidos === antes) throw new Error(`${p.nome} está esgotado.`);
        }
        this.log('manual', `Interação manual (${etapa}): ${p.nome}`);
        break;
      }
      case 'enviarChat': {
        const texto = String(d.texto ?? '').trim().slice(0, 200);
        if (!texto) throw new Error('Mensagem vazia.');
        if (d.comoCanal) {
          this.adicionarMensagem({ handle: this.config.canal.handle, selo: 'Proprietário', texto, tipo: 'canal' });
        } else {
          const autor = d.autor ? { handle: '@' + String(d.autor).replace(/^@+/, '').slice(0, 30), selo: null } : this.autorAleatorio();
          const msg = { ...autor, texto };
          if (d.superChat) msg.superChat = Number(d.superChat);
          this.adicionarMensagem(msg);
        }
        break;
      }
      case 'fixarMensagem': {
        const m = this.chat.find((x) => x.id === Number(d.id));
        if (!m) throw new Error('Mensagem não encontrada.');
        this.mensagemFixada = { ...m };
        this.log('chat', `Mensagem fixada: ${m.autor}: ${m.texto}`);
        break;
      }
      case 'desafixarMensagem': this.mensagemFixada = null; break;
      case 'removerMensagem': {
        const m = this.chat.find((x) => x.id === Number(d.id));
        if (m) { m.removida = true; this.log('chat', `Mensagem removida: ${m.autor}`); }
        if (this.mensagemFixada?.id === Number(d.id)) this.mensagemFixada = null;
        break;
      }
      case 'ocultarUsuario': {
        const autor = String(d.autor ?? '');
        if (!autor) break;
        this.banidos.add(autor);
        for (const m of this.chat) if (m.autor === autor) m.removida = true;
        this.log('chat', `Usuário ocultado do canal: ${autor}`);
        break;
      }
      case 'cenario': this.aplicarCenario(d.cenario, d.duracaoMin); break;
      case 'pararCenario': this.pararCenario(d.id); break;
      case 'bloquear': this.bloquear(d.modo, 'manual'); break;
      case 'desbloquear': this.desbloquear(); break;
      case 'configBloqueio': {
        const b = this.bloqueio;
        if (d.auto != null) b.auto = !!d.auto;
        if (d.mediaMin != null) b.mediaMin = clamp(Number(d.mediaMin) || 5, 0.5, 120);
        if (d.modo != null && (d.modo === 'aleatorio' || TIPOS_BLOQUEIO[d.modo])) b.modo = d.modo;
        b.proximoEm = null;
        this.agendarBloqueio();
        this.log('bloqueio', `Bloqueio automático ${b.auto ? `ligado: em média a cada ${b.mediaMin} min (${b.modo})` : 'desligado'}.`);
        break;
      }
      default: throw new Error(`Ação desconhecida: ${tipo}`);
    }
  }

  // ---------- leitura do painel ----------
  calcPainel() {
    const r = this.r;
    const fix = this.produtos.find((p) => p.fixado);
    const somaImp = this.fontes.reduce((s, f) => s + f.impressoes, 0);
    const somaViews = this.fontes.reduce((s, f) => s + f.visualizacoes, 0);
    const views = Math.max(1, r.visualizacoes);
    const pub = this.publico;
    const totalPub = Math.max(1, pub.inscritos + pub.naoInscritos);
    const pct = (obj) => {
      const tot = Object.values(obj).reduce((s, x) => s + x, 0);
      return Object.entries(obj).map(([nome, n]) => ({ nome, pct: tot ? r2((n / tot) * 100) : 0 }));
    };
    const impressoesProduto = this.produtos.reduce((s, p) => s + p.impressoes, 0);
    const cliquesProduto = this.produtos.reduce((s, p) => s + p.cliques, 0);
    const novosPct = r.visualizacoes ? r2((pub.novos / views) * 100) : 0;
    const existentesPct = r.visualizacoes ? r2((pub.inscritos / totalPub) * 100) : 0;
    return {
      momento: this.momento().toISOString(),
      tempoLiveSeg: this.t,
      espectadoresAgora: r.espectadoresAgora,
      espectadoresTotal: r.espectadoresUnicos,
      visualizacoes: r.visualizacoes,
      picoEspectadores: r.pico,
      gmv: r2(r.gmv),
      pedidos: r.pedidos,
      itens: r.itens,
      carrinhos: r.carrinhos,
      comentarios: r.comentarios,
      curtidas: r.curtidas,
      compartilhamentos: r.compartilhamentos,
      impressoesProduto,
      cliquesProduto,
      ctrProdutoPct: impressoesProduto ? r2((cliquesProduto / impressoesProduto) * 100) : 0,
      novosSeguidores: r.novosInscritos,
      tempoMedioSeg: r.visualizacoes ? Math.round(r.tempoTotalSeg / r.visualizacoes) : 0,
      produtoFixado: fix?.nome ?? null,
      estoqueProdutoFixado: fix ? fix.estoque : null,
      estoqueInicialProdutoFixado: fix ? fix.estoqueInicial : null,
      produtos: this.produtos.map((p, i) => ({
        id: p.id, item: i + 1, nome: p.nome, preco: p.preco, estoque: p.estoque, fixado: p.fixado,
        impressoes: p.impressoes, views: p.views, cliques: p.cliques, carrinhos: p.carrinhos, pedidos: p.pedidos, gmv: r2(p.gmv),
      })),
      impressoesLive: Math.round(r.impressoesLive),
      ctrImpressoesPct: r.impressoesLive ? r2((r.viewsComImpressao / r.impressoesLive) * 100) : 0,
      viewsMais1Min: Math.round(r.viewsMais1Min),
      taxaSeguidasPct: r.visualizacoes ? r2((r.novosInscritos / views) * 100) : 0,
      trafego: this.fontes.filter((f) => f.visualizacoes > 0).map((f) => ({
        canal: f.canal,
        pctImpressoes: somaImp ? r2((f.impressoes / somaImp) * 100) : 0,
        pctVisualizacoes: somaViews ? r2((f.visualizacoes / somaViews) * 100) : 0,
        gmv: r2(f.gmv),
      })).sort((a, b) => b.pctVisualizacoes - a.pctVisualizacoes),
      publico: {
        seguidoresNovosPct: novosPct,
        seguidoresExistentesPct: existentesPct,
        naoSeguidoresPct: r.visualizacoes ? r2(Math.max(0, 100 - existentesPct - novosPct)) : 0,
        genero: pct(pub.genero), idade: pct(pub.idade), regiao: pct(pub.regiao),
      },
      superChats: r.superChats,
      superChatValor: r2(r.superChatValor),
      pedidosPerdidosSemEstoque: r.pedidosPerdidos,
    };
  }

  /** O que o painel do Studio mostra agora (congelado, se o cenário G17 estiver ativo). */
  painelVisivel() {
    if (this.sutil) return this.sutil.painel;
    return this.congelado && this.painelCongelado ? this.painelCongelado : this.calcPainel();
  }

  /** Agregado do minuto atual da live (minuto 1 = segundos 1 a 60). */
  bucket() {
    const i = Math.floor((Math.max(1, this.t) - 1) / 60);
    while (this.minutos.length <= i) {
      this.minutos.push({ minuto: this.minutos.length + 1, somaEsp: 0, n: 0, espectadoresFim: 0, pedidos: 0, gmv: 0, entradas: 0 });
    }
    return this.minutos[i];
  }

  pedidosAte(t) {
    return this.pedidosLista.filter((x) => x.t <= t);
  }

  minutosAte(t) {
    return this.minutos.filter((m) => (m.minuto - 1) * 60 < t).map((m) => ({
      minuto: m.minuto,
      espectadoresMedio: m.n ? Math.round(m.somaEsp / m.n) : 0,
      espectadoresFim: m.espectadoresFim,
      entradas: m.entradas,
      pedidos: m.pedidos,
      gmv: m.gmv,
    }));
  }

  // ---------- bloqueio ----------
  noAr() { return this.status === 'aovivo' || this.status === 'pausado'; }

  /** Sorteia quando a sessão atual vai cair: entre 60% e 140% da média (tempo real). */
  agendarBloqueio() {
    const b = this.bloqueio;
    if (!b.auto || b.ativo || !this.noAr()) { if (!b.auto) b.proximoEm = null; return; }
    b.proximoEm = Date.now() + b.mediaMin * 60000 * (0.6 + rnd() * 0.8);
  }

  /** Chamado a cada segundo real pelo servidor. */
  verificarBloqueio() {
    const b = this.bloqueio;
    if (!b.ativo && b.auto && this.noAr()) {
      if (!b.proximoEm) this.agendarBloqueio();
      else if (Date.now() >= b.proximoEm) this.bloquear(b.modo, 'automático');
    }
  }

  bloquear(modo, origem) {
    const b = this.bloqueio;
    if (b.ativo) return;
    if (!this.noAr()) throw new Error('Só dá para bloquear com a transmissão no ar.');
    const tipos = Object.keys(TIPOS_BLOQUEIO);
    const tipo = TIPOS_BLOQUEIO[modo] ? modo : escolher(tipos);
    const agora = Date.now();
    b.ativo = true; b.tipo = tipo; b.desde = agora; b.proximoEm = null;
    if (tipo === 'sutil') {
      // Fotografia do que a tela mostra agora: daqui em diante a tela fica presa nela
      this.sutil = {
        painel: this.painelVisivel(),
        chatAteId: this.chat.at(-1)?.id ?? 0,
        ativAteId: this.atividades.at(-1)?.id ?? 0,
        minutos: this.sutil ? this.sutil.minutos : this.congelado && this.minutosCongelados ? this.minutosCongelados : this.minutosAte(this.t),
      };
    }
    b.historico.push({ tipo, origem, inicio: new Date(agora).toISOString(), tLive: this.t, sessaoDurouSeg: b.sessaoDesde ? Math.round((agora - b.sessaoDesde) / 1000) : null, bloqueadoSeg: null });
    if (b.historico.length > 100) b.historico.shift();
    this.log('bloqueio', `Tela bloqueada (${origem}): ${TIPOS_BLOQUEIO[tipo]}.`);
  }

  desbloquear() {
    const b = this.bloqueio;
    if (!b.ativo) return;
    const agora = Date.now();
    const ult = b.historico[b.historico.length - 1];
    if (ult) ult.bloqueadoSeg = Math.round((agora - b.desde) / 1000);
    b.ativo = false; b.tipo = null; b.desde = null; b.sessaoDesde = agora;
    this.sutil = null;
    this.log('bloqueio', `Login refeito pelo operador. Tela liberada após ${ult?.bloqueadoSeg ?? 0} s.`);
    this.agendarBloqueio();
  }

  bloqueioPublico() {
    const b = this.bloqueio, agora = Date.now();
    return {
      auto: b.auto, mediaMin: b.mediaMin, modo: b.modo, tipos: TIPOS_BLOQUEIO,
      ativo: b.ativo, tipo: b.tipo,
      bloqueadoHaSeg: b.ativo ? Math.round((agora - b.desde) / 1000) : null,
      sessaoHaSeg: !b.ativo && b.sessaoDesde && this.noAr() ? Math.round((agora - b.sessaoDesde) / 1000) : null,
      proximoEmSeg: b.proximoEm ? Math.max(0, Math.round((b.proximoEm - agora) / 1000)) : null,
      historico: b.historico.slice(-20),
    };
  }

  gravarHistorico() {
    if (this.t === 0) return;
    const p = this.calcPainel();
    this.historico.push({ ...p, telaBloqueada: this.bloqueio.ativo, tipoBloqueio: this.bloqueio.tipo });
    if (this.historico.length > MAX_HIST) this.historico.shift();
    this.serie.push({ t: this.t, v: p.espectadoresAgora });
    if (this.serie.length > 720) this.serie.shift();
  }

  estadoPublico() {
    const painel = this.painelVisivel();
    return {
      status: this.status,
      t: this.t,
      velocidade: this.velocidade,
      momento: this.momento().toISOString(),
      config: this.config,
      painel,
      real: this.congelado || this.sutil ? this.calcPainel() : painel,
      congelado: this.congelado && !this.sutil,
      // Relógio "Tempo no ar": no bloqueio sutil continua andando (a página parece viva)
      relogioSeg: this.sutil ? this.t : painel.tempoLiveSeg,
      bloqueio: this.bloqueioPublico(),
      serie: this.sutil ? this.serie.filter((x) => x.t <= this.sutil.painel.tempoLiveSeg) : this.congelado ? this.serie.filter((s) => s.t <= (this.painelCongelado?.tempoLiveSeg ?? 0)) : this.serie,
      chat: (this.sutil ? this.chat.filter((m) => m.id <= this.sutil.chatAteId) : this.chat).slice(-150),
      mensagemFixada: this.mensagemFixada,
      atividades: (this.sutil ? this.atividades.filter((a) => a.id <= this.sutil.ativAteId) : this.atividades).slice(-80),
      efeitos: this.efeitos.map((e) => ({ id: e.id, tipo: e.tipo, rotulo: CENARIOS[e.tipo].rotulo, gatilho: CENARIOS[e.tipo].gatilho, restanteSeg: Math.max(0, e.fimT - this.t) })),
      eventos: this.eventos.slice(-80),
      cenarios: CENARIOS,
      fixadoDesdeSeg: this.produtos.find((p) => p.fixado)?.fixadoDesde ?? null,
      // Painel da live: se o G17 estiver ativo, também mostra só o que existia no momento do congelamento
      pedidos: this.pedidosAte(painel.tempoLiveSeg).slice(-200),
      minutos: this.congelado && this.minutosCongelados ? this.minutosCongelados : this.minutosAte(this.t),
    };
  }
}

/** Classificação simples, só para colorir o chat no simulador (o LiveMetria tem as próprias regras). */
export function classificar(texto) {
  const t = semAcento(texto).toLowerCase();
  if (/\b(golpe|golpista|fraude|nao comprem|nao confie|enganacao|scam)\b/.test(t)) return 'ataque';
  if (/\b(travou|travando|sem som|lag|tela preta|nao to ouvindo|cortando)\b/.test(t)) return 'tecnico';
  if (texto.includes('?') || /\b(quanto|preco|frete|parcela|cupom|desconto|tamanho|cor)\b/.test(t)) return 'pergunta';
  return 'comentario';
}
