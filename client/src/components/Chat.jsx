import { useEffect, useRef, useState } from 'react';
import { acao } from '../sim.js';
import { hora, brl } from '../fmt.js';

const COR_SUPERCHAT = (v) => (v >= 100 ? 'sc-vermelho' : v >= 50 ? 'sc-magenta' : v >= 20 ? 'sc-laranja' : v >= 10 ? 'sc-amarelo' : 'sc-azul');

/**
 * Chat ao vivo. modo="studio" (moderação + mensagens como canal) ou "espectador".
 * Cada mensagem tem data-* estáveis para o coletor: data-chat-id, data-autor, data-selo.
 */
export default function Chat({ estado, modo = 'studio' }) {
  const [aba, setAba] = useState('chat');
  const [texto, setTexto] = useState('');
  const [nome, setNome] = useState('@voce.teste');
  const lista = useRef(null);
  const colado = useRef(true);
  const chat = estado?.chat ?? [];
  const atividades = estado?.atividades ?? [];
  const canal = estado?.config.canal;
  const noAr = estado?.status === 'aovivo' || estado?.status === 'pausado';

  useEffect(() => {
    const el = lista.current;
    if (el && colado.current) el.scrollTop = el.scrollHeight;
  }, [chat.at(-1)?.id, atividades.at(-1)?.id, aba]); // a lista é limitada a 150: o tamanho para de mudar, o último id não

  const aoRolar = () => {
    const el = lista.current;
    colado.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (!texto.trim()) return;
    if (modo === 'studio') await acao('enviarChat', { texto, comoCanal: true });
    else await acao('enviarChat', { texto, autor: nome });
    setTexto('');
    colado.current = true;
  };

  return (
    <section className="chat" aria-label="Chat ao vivo">
      <header className="chat-topo">
        <div className="chat-abas" role="tablist">
          <button role="tab" aria-selected={aba === 'chat'} className={aba === 'chat' ? 'ativa' : ''} onClick={() => setAba('chat')}>Chat ao vivo</button>
          <button role="tab" aria-selected={aba === 'atividade'} className={aba === 'atividade' ? 'ativa' : ''} onClick={() => setAba('atividade')}>Atividade</button>
        </div>
        <span className="chat-total" data-lm="comentarios" data-valor={estado?.painel.comentarios ?? 0}>
          {(estado?.painel.comentarios ?? 0).toLocaleString('pt-BR')} mensagens
        </span>
      </header>

      {estado?.mensagemFixada && aba === 'chat' && (
        <div className="chat-fixada" data-chat-fixada>
          <span className="rotulo">📌 Fixada por {canal?.nome}</span>
          <div><b className="autor">{estado.mensagemFixada.autor}</b> {estado.mensagemFixada.texto}</div>
          {modo === 'studio' && <button className="link" onClick={() => acao('desafixarMensagem')}>Desafixar</button>}
        </div>
      )}

      <div className="chat-lista" ref={lista} onScroll={aoRolar} data-lm-chat={aba}>
        {aba === 'chat' && chat.map((m) => (
          m.removida ? (
            <div key={m.id} className="msg removida">[mensagem removida]</div>
          ) : (
            <div key={m.id} className={`msg tipo-${m.tipo} ${m.superChat ? 'superchat ' + COR_SUPERCHAT(m.superChat) : ''}`}
              data-chat-id={m.id} data-autor={m.autor} data-selo={m.selo ?? ''} data-momento={m.momento} data-tipo={m.tipo}>
              {m.superChat && <div className="sc-topo"><b>{m.autor}</b> <span className="sc-valor">{brl(m.superChat)}</span></div>}
              <span className="msg-hora">{hora(m.momento).slice(0, 5)}</span>
              <span className="avatar" aria-hidden>{m.autor.replace('@', '').slice(0, 1).toUpperCase()}</span>
              {!m.superChat && <span className={`autor ${m.selo === 'Proprietário' ? 'dono' : m.selo === 'Moderador' ? 'mod' : m.selo?.startsWith('Membro') ? 'membro' : ''}`}>{m.autor}</span>}
              {m.selo && <span className="selo" title={m.selo}>{m.selo}</span>}
              <span className="msg-texto">{m.texto}</span>
              {modo === 'studio' && m.tipo !== 'canal' && (
                <span className="msg-acoes">
                  <button title="Fixar mensagem" aria-label={`Fixar mensagem de ${m.autor}`} onClick={() => acao('fixarMensagem', { id: m.id })}>📌</button>
                  <button title="Remover" aria-label={`Remover mensagem de ${m.autor}`} onClick={() => acao('removerMensagem', { id: m.id })}>🗑️</button>
                  <button title="Ocultar usuário no canal" aria-label={`Ocultar ${m.autor}`} onClick={() => acao('ocultarUsuario', { autor: m.autor })}>🚫</button>
                </span>
              )}
            </div>
          )
        ))}
        {aba === 'atividade' && atividades.map((a) => (
          <div key={a.id} className={`ativ ativ-${a.tipo}`} data-atividade-id={a.id} data-tipo={a.tipo} data-momento={a.momento}>
            <span className="msg-hora">{hora(a.momento).slice(0, 5)}</span>
            <span className="ativ-icone" aria-hidden>{{ entrada: '👋', inscrito: '🔔', membro: '⭐', superchat: '💲', sistema: '📡' }[a.tipo] ?? '•'}</span>
            <span>{a.texto}</span>
          </div>
        ))}
        {aba === 'chat' && !chat.length && <p className="vazio">As mensagens aparecem aqui quando a transmissão começar.</p>}
      </div>

      <form className="chat-envio" onSubmit={enviar}>
        {modo === 'espectador' && (
          <input className="chat-nome" value={nome} onChange={(e) => setNome(e.target.value)} aria-label="Seu @ no chat" />
        )}
        <input
          value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={200} disabled={!noAr}
          placeholder={noAr ? (modo === 'studio' ? `Converse como ${canal?.nome ?? 'o canal'}…` : 'Diga algo…') : 'Chat disponível durante a transmissão'}
          aria-label="Mensagem do chat"
        />
        <button type="submit" disabled={!noAr || !texto.trim()}>Enviar</button>
      </form>
    </section>
  );
}
