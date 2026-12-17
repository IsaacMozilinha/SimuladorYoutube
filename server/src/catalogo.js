// Dados fixos do simulador: canal, produtos, fontes de tráfego, público e frases do chat.

export const CANAL_PADRAO = {
  nome: 'Bella Make Store',
  handle: '@bellamakestore',
  inscritos: 48210,
};

export const TITULO_PADRAO = 'LIVE SHOPPING 🔴 Skincare com até 40% OFF + frete grátis';

// atratividade: multiplica a taxa de cliques do produto
export const PRODUTOS_PADRAO = [
  { id: 'p1', nome: 'Sérum Vitamina C 30ml', preco: 89.9, estoque: 120, atratividade: 1.25 },
  { id: 'p2', nome: 'Protetor Solar FPS 50 Toque Seco', preco: 69.9, estoque: 200, atratividade: 1.0 },
  { id: 'p3', nome: 'Kit Skincare Noite (3 itens)', preco: 199.9, estoque: 40, atratividade: 0.85 },
  { id: 'p4', nome: 'Base Líquida Matte 30ml', preco: 59.9, estoque: 150, atratividade: 1.0 },
  { id: 'p5', nome: 'Paleta de Sombras 12 Cores', preco: 79.9, estoque: 60, atratividade: 0.9 },
  { id: 'p6', nome: 'Pincel Kabuki Profissional', preco: 34.9, estoque: 300, atratividade: 0.7 },
];

// Fontes de tráfego do YouTube Studio. ctr = taxa de cliques das impressões (null = fonte sem impressão no YouTube)
// inscrito = chance de quem chega por essa fonte já ser inscrito no canal
export const FONTES_TRAFEGO = [
  { canal: 'Recursos de navegação', peso: 30, ctr: 0.055, inscrito: 0.45 },
  { canal: 'Vídeos sugeridos', peso: 18, ctr: 0.042, inscrito: 0.2 },
  { canal: 'Notificações', peso: 14, ctr: 0.12, inscrito: 0.95 },
  { canal: 'Feed do Shorts', peso: 12, ctr: 0.03, inscrito: 0.15 },
  { canal: 'Pesquisa do YouTube', peso: 8, ctr: 0.08, inscrito: 0.25 },
  { canal: 'Páginas do canal', peso: 7, ctr: 0.15, inscrito: 0.7 },
  { canal: 'Externo', peso: 6, ctr: null, inscrito: 0.3 },
  { canal: 'Direto ou desconhecido', peso: 5, ctr: null, inscrito: 0.4 },
  { canal: 'Publicidade no YouTube', peso: 0, ctr: 0.02, inscrito: 0.05 },
];

export const GENERO = [
  { nome: 'Feminino', peso: 78 },
  { nome: 'Masculino', peso: 20 },
  { nome: 'Especificado pelo usuário', peso: 2 },
];

export const IDADE = [
  { nome: '13–17 anos', peso: 2 },
  { nome: '18–24 anos', peso: 18 },
  { nome: '25–34 anos', peso: 36 },
  { nome: '35–44 anos', peso: 25 },
  { nome: '45–54 anos', peso: 12 },
  { nome: '55–64 anos', peso: 5 },
  { nome: '65+ anos', peso: 2 },
];

export const REGIAO = [
  { nome: 'São Paulo', peso: 34 },
  { nome: 'Rio de Janeiro', peso: 12 },
  { nome: 'Minas Gerais', peso: 11 },
  { nome: 'Bahia', peso: 7 },
  { nome: 'Paraná', peso: 6 },
  { nome: 'Rio Grande do Sul', peso: 6 },
  { nome: 'Pernambuco', peso: 5 },
  { nome: 'Outros', peso: 19 },
];

export const NOMES = [
  'Ana', 'Bia', 'Carla', 'Duda', 'Fernanda', 'Gabi', 'Helena', 'Isabela', 'Júlia', 'Karina', 'Larissa', 'Mari',
  'Natália', 'Paula', 'Rafa', 'Sabrina', 'Tati', 'Vanessa', 'Yasmin', 'Aline', 'Bruna', 'Camila', 'Débora',
  'Elaine', 'Flávia', 'Grazi', 'Jéssica', 'Lu', 'Mônica', 'Priscila', 'Renata', 'Simone', 'Thaís', 'Lucas',
  'Pedro', 'Rodrigo', 'Marcos', 'Felipe', 'João', 'Rose', 'Cris', 'Dani', 'Kelly', 'Lívia', 'Manu', 'Nanda',
];
export const SOBRENOMES = [
  'Silva', 'Souza', 'Oliveira', 'Santos', 'Lima', 'Costa', 'Ferreira', 'Almeida', 'Ribeiro', 'Carvalho',
  'Gomes', 'Martins', 'Rocha', 'Dias', 'Barbosa', 'Moura', 'Pires', 'Cardoso', 'Teixeira', 'Nunes',
];

// Selos do chat do YouTube (null = espectador comum)
export const SELOS = [
  { selo: null, peso: 86 },
  { selo: 'Membro (1 mês)', peso: 4 },
  { selo: 'Membro (6 meses)', peso: 3 },
  { selo: 'Membro (1 ano)', peso: 2 },
  { selo: 'Moderador', peso: 1 },
  { selo: 'Verificado', peso: 0.5 },
  { selo: 'Novo no chat', peso: 3.5 },
];

export const FRASES = {
  comentario: [
    'que lindo!!', 'amei essa cor 😍', 'boa noite gente', 'chegueiiii 🙋‍♀️', 'mostra de perto por favor',
    'uau 😮', 'vocês arrasam ❤️', 'primeira vez aqui', 'assistindo do trabalho kkkk', 'lindaaa',
    '❤️❤️❤️', '🔥🔥🔥', 'manda um beijo pra mim', 'uso esse há 2 meses, é muito bom', 'minha pele ficou ótima com esse',
    'adoro as lives de vocês', 'oi oi', 'que textura linda', 'quero tudo kkkk', 'esse eu já tenho, recomendo',
    'saudades das lives', 'boa noite de Recife', 'boa noite de BH 👋', 'cheguei atrasada', 'o kit é perfeito pra presente',
  ],
  pergunta: [
    'quanto tá o {produto}?', 'tem frete grátis?', 'parcela em quantas vezes?', 'serve pra pele oleosa?',
    'o {produto} tem em outra cor?', 'qual o prazo de entrega pra Bahia?', 'tem cupom?', 'como faço pra comprar?',
    'o kit vem com quantos itens?', 'aceita pix?', 'qual o tamanho do {produto}?', 'o {produto} é vegano?',
    'quanto custa o frete pra SP?', 'tem desconto no {produto}?', 'dá pra trocar se não gostar?',
    'o {produto} funciona pra pele sensível?', 'onde clica pra comprar o {produto}?',
  ],
  ataque: [
    'isso é golpe', 'não comprem, é fraude', 'comprei e nunca chegou, golpistas', 'não confiem nessa loja',
    'enganação total', 'scam',
  ],
  tecnico: [
    'travou aqui', 'tá sem som', 'a live tá travando', 'não tô ouvindo nada', 'imagem travada', 'tá com lag',
    'som cortando', 'tela preta aqui',
  ],
  compra: [
    'acabei de comprar o {produto}! 🛍️', 'comprei o {produto} 😍', 'coloquei o {produto} no carrinho 🛒',
    'garanti o meu {produto}!',
  ],
};

export const VALORES_SUPERCHAT = [2, 5, 10, 20, 50, 100];
