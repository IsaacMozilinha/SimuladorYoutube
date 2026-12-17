# Simulador YouTube Live Shopping

Simula uma live shopping no YouTube (painel do Live Studio, página do espectador, chat, produto fixado e métricas
de Shopping) para testar se o **LiveMetria** coleta as métricas corretamente.

| Camada | Tecnologia |
|---|---|
| Servidor (motor da simulação) | Node 20 + Express + WebSocket (`ws`), porta **5090** |
| Front-end | React 19 + Vite 6, porta **5174** (o LiveMetria usa 5173) |

## Como rodar

```powershell
cd C:\Users\Isaac\source\repos\SimuladorYoutube
npm run instalar
npm run dev
```

Abra http://localhost:5174.

## Telas

| Endereço | O que é |
|---|---|
| `/` **Live Studio** | O "console da live" que o robô do LiveMetria lê. Métricas ao vivo, Shopping (com a tabela por produto e o botão Fixar), fontes de tráfego, público e chat com moderação (fixar mensagem, remover, ocultar usuário, responder como o canal). **Não mostra Pedidos nem Impressões da live**: esses ficam só no Painel da live. |
| `/painel` **Painel da live** (abre em outra aba) | Só três métricas da mesma live: **Pedidos**, **Impressões** (da live) e **Espectadores × vendas** (pedidos ÷ espectadores únicos, em %). |
| `/assistir` **Página do espectador** | A live como o público vê: card do produto em destaque, prateleira de produtos e chat. Os botões **Ver / 🛒 / Comprar** somam exatamente 1 no funil, bom para testes de contagem exata. |
| `/controle` **Controle do teste** | Iniciar, pausar, encerrar, velocidade (1× a 30×), avançar no tempo, configurar canal e audiência, **cenários de teste**, chat manual e envio direto ao LiveMetria. |
| `/gabarito` **Gabarito** | Valores reais gravados a cada 5 s simulados, com os nomes de campo do LiveMetria. Download em CSV e JSON, e CSV dos pedidos individuais. |

## Como testar o LiveMetria

### Teste completo (robô lendo a tela)

1. Suba o LiveMetria (API 5080 + front 5173) e o simulador.
2. No Chrome do robô, abra `http://localhost:5174/` (Live Studio) no lugar do console do TikTok, e a aba do LiveMetria.
3. Use no prompt do robô: `handle: "@bellamakestore"`, `nomeLoja: "Bella Make Store"`, `treino: true` (dá para trocar em **Controle › Configuração**).
4. Clique em **Iniciar transmissão** e fixe um produto. Em **Controle**, dispare os cenários.
5. Depois, compare as leituras gravadas no LiveMetria com o **Gabarito** do mesmo horário.

Para o `ler()` do coletor, cada número da tela tem seletor estável, com o mesmo nome do campo da API:

```js
const num = (k) => Number(document.querySelector(`[data-lm="${k}"]`)?.dataset.valor);
// Studio: espectadoresAgora, espectadoresTotal, visualizacoes, gmv, itens, carrinhos, comentarios, curtidas,
// compartilhamentos, impressoesProduto, cliquesProduto, novosSeguidores, tempoMedioSeg,
// viewsMais1Min, taxaSeguidasPct, estoqueProdutoFixado, estoqueInicialProdutoFixado
// Painel da live (/painel): pedidos, impressoesLive, taxaCompraEspectadoresPct
// Produtos: tr[data-produto] com td[data-campo="preco|estoque|impressoes|views|cliques|carrinhos|gmv"] (pedidos por produto: só no Gabarito)
// Tráfego:  tr[data-canal] com td[data-campo="pctImpressoes|pctVisualizacoes|gmv"]
// Público:  [data-lm="publico.genero"] .barra[data-nome][data-pct] (também publico.idade, publico.regiao, publico.inscritos)
// Chat:     .msg[data-chat-id][data-autor][data-selo][data-momento] .msg-texto
// Atividade (aba "Atividade" do chat): .ativ[data-tipo="entrada|inscrito|membro|superchat"]
```

Os textos visíveis seguem os rótulos do YouTube Studio em português ("Espectadores simultâneos", "Tempo médio de exibição",
"Inscritos ganhos" etc.), então a leitura por `innerText` também funciona.

### Teste de navegação entre abas

Pedidos e Impressões da live existem só no **Painel da live** (`/painel`). Para a leitura completa, o robô precisa
manter as duas abas abertas e juntar os números: do Studio vem o resto (espectadores, GMV, carrinho, produtos, chat…),
do Painel vem `pedidos` e `impressoesLive`. Os seletores são os mesmos (`[data-lm="pedidos"]`, `[data-lm="impressoesLive"]`).

A métrica **Espectadores × vendas** fica em `[data-lm="taxaCompraEspectadoresPct"]` (pedidos ÷ espectadores únicos × 100).
Ela não é campo do `/api/robo/leitura`; para conferir, use `pedidos` e `espectadoresTotal` do Gabarito.

### Teste só da ingestão (sem robô)

Em **Controle › Envio direto ao LiveMetria**, informe a URL (`http://localhost:5080`) e a chave `Robo:ApiKey` e clique em
**Ligar envio**. O simulador faz o papel do coletor: `iniciar` (com `plataforma: "YouTube"`) → `leitura` a cada N s →
`chat` (só mensagens novas + atividade) → `encerrar` ao fim. A chave fica só na memória do servidor do simulador.

## Cenários de teste

| Cenário | Gatilho do LiveMetria | Efeito |
|---|---|---|
| Queda de audiência | G1 | Espectadores −40% em 1–2 min |
| Pico de audiência | G11 | Espectadores +60% |
| Chat frio | G4 | Mensagens caem para 10% |
| Produto fixado sem cliques | G7 | CTR do fixado cai para 10% |
| Clique sem carrinho | G6 | Cliques continuam, carrinho quase zero |
| Nenhum pedido | G15 | Nenhum pedido concluído |
| Retenção baixa | G3 | Tempo médio de exibição cai |
| Números congelados | G17 | O painel do Studio para de atualizar (o gabarito continua) |
| Turbo (publicidade) | T1 | Tráfego pago em "Publicidade no YouTube" |
| Esgotar / estoque baixo no fixado | G10 | Estoque 0 / 10% |
| Rajada de pedidos no fixado | G8 | 4 pedidos em ~2 min |
| Rajada de perguntas / Ataque / Queixas técnicas | PERG / ATAQUE / TECNICO | Mensagens no chat |
| Onda de entradas | ENTRADA | 12 entradas na aba Atividade |
| Super Chat | — | Super Chat com pergunta |

## Observações

- **Horários:** os `momento` seguem o relógio simulado. Com velocidade acima de 1× ou usando "Avançar no tempo", eles
  ficam à frente da hora real, assim como o "Simular leitura" do LiveMetria. Para testar o encerramento automático e
  as janelas de tempo reais, use 1×.
- O estado fica em memória: reiniciar o servidor zera a simulação. Por isso o `npm run dev` roda a API sem `--watch`
  (no Windows ele reiniciava sozinho e zerava a live). Depois de mudar o código do servidor, reinicie o `npm run dev`.
- O Painel da live respeita o cenário G17: com os números congelados, ele também para.
- O YouTube não mostra "fulano entrou na live" publicamente. A aba **Atividade** simula isso para alimentar a regra
  ENTRADA do LiveMetria.
- "Pedidos perdidos (sem estoque)" aparece só no Controle. É o que o público tentou comprar com o produto esgotado.
