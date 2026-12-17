import { useEffect, useRef, useState, useCallback } from 'react';

export const API_BASE = import.meta.env.VITE_API_URL || '';
const WS_BASE = import.meta.env.VITE_WS_URL || `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}`;

// Conexão única com o servidor do simulador (WebSocket) + ações via POST /api/acao
export function useSim() {
  const [estado, setEstado] = useState(null);
  const [conectado, setConectado] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    let parar = false;
    let timer;
    const conectar = () => {
      const ws = new WebSocket(`${WS_BASE}/ws`);
      wsRef.current = ws;
      ws.onopen = () => setConectado(true);
      ws.onmessage = (ev) => setEstado(JSON.parse(ev.data));
      ws.onclose = () => {
        setConectado(false);
        if (!parar) timer = setTimeout(conectar, 1500);
      };
    };
    conectar();
    return () => { parar = true; clearTimeout(timer); wsRef.current?.close(); };
  }, []);

  return { estado, conectado };
}

let avisar = () => {};
export function definirAviso(fn) { avisar = fn; }

export async function acao(tipo, dados = {}) {
  const r = await fetch(`${API_BASE}/api/acao`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, ...dados }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) avisar(j.erro ?? `Erro ${r.status}`);
  return j;
}

export async function api(caminho, corpo) {
  const r = await fetch(`${API_BASE}${caminho}`, corpo === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
  });
  return r.json();
}

export function useAviso() {
  const [msg, setMsg] = useState(null);
  const mostrar = useCallback((m) => { setMsg(m); setTimeout(() => setMsg(null), 4000); }, []);
  useEffect(() => definirAviso(mostrar), [mostrar]);
  return msg;
}
