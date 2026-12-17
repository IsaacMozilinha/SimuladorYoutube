import { useState } from 'react';
import { duracao } from '../fmt.js';

/**
 * Tela que substitui o Live Studio e o Painel quando a "plataforma" derruba a sessão.
 * Nenhum número da live aparece aqui (nenhum data-lm). Só o operador, no Controle do teste, libera a tela:
 * isso representa o login/verificação que, na vida real, só uma pessoa pode fazer.
 * Sinal estável para o coletor: [data-bloqueio="sessao|verificacao|desconectado"].
 */
const TEXTOS = {
  sessao: {
    icone: '🔒',
    titulo: 'Sua sessão expirou',
    texto: 'Por segurança, faça login novamente para continuar acessando o painel da transmissão.',
    botao: 'Fazer login',
  },
  verificacao: {
    icone: '🛡️',
    titulo: 'Detectamos uma atividade incomum',
    texto: 'Para proteger sua conta, confirme que é você antes de continuar. As métricas ficam indisponíveis até a verificação.',
    botao: 'Verificar',
  },
  desconectado: {
    icone: '⚠️',
    titulo: 'Você foi desconectado',
    texto: 'Sua conta foi acessada em outro navegador ou dispositivo. Entre novamente para continuar.',
    botao: 'Entrar novamente',
  },
};

export default function Bloqueio({ bloqueio }) {
  const t = TEXTOS[bloqueio.tipo] ?? TEXTOS.sessao;
  const [aviso, setAviso] = useState(false);
  return (
    <div className="bloqueio" role="alert" data-bloqueio={bloqueio.tipo}>
      <div className="bloqueio-card">
        <div className="bloqueio-icone" aria-hidden>{t.icone}</div>
        <h1>{t.titulo}</h1>
        <p>{t.texto}</p>
        <button
          className="btn azul"
          onClick={() => setAviso(true)}
        >
          {t.botao}
        </button>
        {aviso && <p className="bloqueio-aviso">No simulador, quem libera é o operador: Controle do teste › Bloqueio de tela › “Liberar (login do operador)”.</p>}
        <small className="dica">Indisponível há {duracao(bloqueio.bloqueadoHaSeg)}</small>
      </div>
    </div>
  );
}
