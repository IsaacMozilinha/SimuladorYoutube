import { useEffect, useState } from 'react';
import { useSim, useAviso } from './sim.js';
import Studio from './pages/Studio.jsx';
import Assistir from './pages/Assistir.jsx';
import Controle from './pages/Controle.jsx';
import Gabarito from './pages/Gabarito.jsx';
import Painel from './pages/Painel.jsx';
import Bloqueio from './components/Bloqueio.jsx';

const ROTAS = [
  { caminho: '/', rotulo: 'Live Studio', comp: Studio, bloqueavel: true },
  { caminho: '/painel', rotulo: 'Painel da live ↗', comp: Painel, novaAba: true, bloqueavel: true },
  { caminho: '/assistir', rotulo: 'Página do espectador', comp: Assistir },
  { caminho: '/controle', rotulo: 'Controle do teste', comp: Controle },
  { caminho: '/gabarito', rotulo: 'Gabarito', comp: Gabarito },
];

export default function App() {
  const { estado, conectado } = useSim();
  const aviso = useAviso();
  const [caminho, setCaminho] = useState(location.pathname);

  useEffect(() => {
    const voltar = () => setCaminho(location.pathname);
    addEventListener('popstate', voltar);
    return () => removeEventListener('popstate', voltar);
  }, []);

  const ir = (e, c) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // deixa abrir em outra aba
    e.preventDefault();
    history.pushState(null, '', c);
    setCaminho(c);
  };

  const rota = ROTAS.find((r) => r.caminho === caminho) ?? ROTAS[0];
  const Pagina = rota.comp;

  useEffect(() => { document.title = `${rota.rotulo} · Simulador YouTube Live`; }, [rota]);

  return (
    <div className={`app rota-${rota.caminho.slice(1) || 'studio'}`}>
      <nav className="nav">
        <a className="marca" href="/" onClick={(e) => ir(e, '/')}>
          <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden><rect x="2" y="6" width="28" height="20" rx="6" fill="#e62117" /><path d="M13 11l8 5-8 5z" fill="#fff" /></svg>
          <span>Live Studio <small>simulador</small></span>
        </a>
        <div className="nav-links">
          {ROTAS.map((r) => (
            r.novaAba
              ? <a key={r.caminho} href={r.caminho} className={r === rota ? 'ativo' : ''} target="_blank" rel="noopener">{r.rotulo}</a>
              : <a key={r.caminho} href={r.caminho} className={r === rota ? 'ativo' : ''} onClick={(e) => ir(e, r.caminho)}>{r.rotulo}</a>
          ))}
        </div>
        <span className={`conexao ${conectado ? 'ok' : ''}`}>{conectado ? 'Conectado' : 'Sem conexão com o servidor'}</span>
      </nav>
      {rota.bloqueavel && estado?.bloqueio?.ativo && estado.bloqueio.tipo !== 'sutil' ? <Bloqueio bloqueio={estado.bloqueio} /> : <Pagina estado={estado} />}
      {aviso && <div className="aviso" role="alert">{aviso}</div>}
    </div>
  );
}
