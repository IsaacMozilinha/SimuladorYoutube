import express from 'express';
import cors from 'cors';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Simulador } from './sim.js';
import { Ponte, payloadLeitura } from './ponte.js';

// SIM_PORT (e não PORT): ferramentas de dev costumam definir PORT para o front, o que colocaria a API na porta errada
const PORTA = Number(process.env.SIM_PORT) || 5090;
const sim = new Simulador();
const ponte = new Ponte(sim);

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const estado = () => ({ ...sim.estadoPublico(), ponte: ponte.publico() });

app.get('/api/estado', (_req, res) => res.json(estado()));

app.post('/api/acao', (req, res) => {
  const { tipo, ...dados } = req.body ?? {};
  try {
    sim.acao(tipo, dados);
    transmitir();
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ ok: false, erro: e.message });
  }
});

// Gabarito: valores reais do momento, com os nomes de campo do POST /api/robo/leitura do LiveMetria
app.get('/api/gabarito', (_req, res) => res.json({ handle: sim.config.canal.handle, nomeLoja: sim.config.canal.nome, ...payloadLeitura(sim.calcPainel()) }));

app.get('/api/historico', (_req, res) => res.json(sim.historico));

app.get('/api/historico.csv', (_req, res) => {
  const cols = ['momento', 'tempoLiveSeg', 'espectadoresAgora', 'espectadoresTotal', 'visualizacoes', 'picoEspectadores',
    'gmv', 'pedidos', 'itens', 'carrinhos', 'comentarios', 'curtidas', 'compartilhamentos', 'impressoesProduto',
    'cliquesProduto', 'novosSeguidores', 'tempoMedioSeg', 'produtoFixado', 'estoqueProdutoFixado', 'impressoesLive',
    'ctrImpressoesPct', 'viewsMais1Min', 'taxaSeguidasPct', 'telaBloqueada', 'tipoBloqueio'];
  const esc = (v) => (v == null ? '' : /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const linhas = [cols.join(';'), ...sim.historico.map((h) => cols.map((c) => esc(h[c])).join(';'))];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="gabarito_youtube_live.csv"');
  res.send('﻿' + linhas.join('\n'));
});

// Pedidos individuais (gabarito do "Painel da live")
app.get('/api/pedidos', (_req, res) => res.json(sim.pedidosLista));
app.get('/api/pedidos.csv', (_req, res) => {
  const cols = ['numero', 'momento', 'tempoLiveSeg', 'comprador', 'produto', 'quantidade', 'precoUnitario', 'valor', 'origem'];
  const esc = (v) => (v == null ? '' : /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const linhas = [cols.join(';'), ...sim.pedidosLista.map((p) => cols.map((c) => esc(c === 'tempoLiveSeg' ? p.t : p[c])).join(';'))];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="pedidos_youtube_live.csv"');
  res.send('﻿' + linhas.join('\n'));
});

app.get('/api/chat',(_req, res) => res.json(sim.chat));

app.get('/api/ponte', (_req, res) => res.json(ponte.publico()));
app.post('/api/ponte', (req, res) => { ponte.configurar(req.body ?? {}); transmitir(); res.json(ponte.publico()); });
app.post('/api/ponte/testar', async (_req, res) => { const r = await ponte.testar(); transmitir(); res.json({ ...ponte.publico(), teste: { status: r.status, corpo: r.json } }); });

// Produção: serve o front compilado
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|ws).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => ws.send(JSON.stringify(estado())));

function transmitir() {
  if (!wss.clients.size) return;
  const msg = JSON.stringify(estado());
  for (const c of wss.clients) if (c.readyState === 1) c.send(msg);
}

// Relógio: a cada 1 s real, avança "velocidade" segundos simulados
setInterval(() => {
  for (let i = 0; i < sim.velocidade; i++) sim.passo();
  sim.verificarBloqueio();
  transmitir();
}, 1000);

server.listen(PORTA, () => {
  console.log(`Simulador YouTube Live (API) em http://localhost:${PORTA}`);
});
