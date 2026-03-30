import { useState, useEffect, useCallback } from 'react';
import { getProxyUrl } from '../utils/playerUtils';

const M3U_URL = 'https://raw.githubusercontent.com/Ramys/Iptv-Brasil-2026/refs/heads/master/novalista.m3u8';
const CHECK_TIMEOUT_MS = 5000;
const CHECK_CONCURRENCY = 20;

export const STATUS = {
  PENDING: 'pending',
  CHECKING: 'checking',
  OK: 'ok',
  FAIL: 'fail'
};

const parseM3U = (text) => {
  const channels = [];
  const lines = text.split(/\r?\n/);
  let info = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF')) {
      const nameMatch = line.match(/,(.+)$/);
      const logoMatch = line.match(/tvg-logo="([^"]*)"/);
      const groupMatch = line.match(/group-title="([^"]*)"/);
      const idMatch = line.match(/tvg-id="([^"]*)"/);

      info = {
        id: idMatch ? idMatch[1] : Math.random().toString(36).substr(2, 9),
        name: nameMatch ? nameMatch[1].trim() : '???',
        logo: logoMatch ? logoMatch[1] : '',
        group: groupMatch ? groupMatch[1].trim() : 'Outros',
        status: STATUS.PENDING,
      };
    } else if (line.startsWith('#')) {
      // skip
    } else if (info) {
      if (line.startsWith('http')) {
        channels.push({ ...info, url: line });
      }
      info = null;
    }
  }
  return channels;
};

export const useChannels = () => {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checkProgress, setCheckProgress] = useState({ done: 0, total: 0 });

  const fetchChannels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(M3U_URL);
      if (!res.ok) throw new Error('Falha ao baixar lista');
      const text = await res.text();
      const parsed = parseM3U(text);
      setChannels(parsed);
      setCheckProgress({ done: 0, total: parsed.length });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChannels();
  }, [fetchChannels]);

  // Background check
  useEffect(() => {
    if (channels.length === 0 || checkProgress.done >= channels.length) return;

    let cancelled = false;
    
    const startCheck = async () => {
      const queue = [...channels].filter(c => c.status === STATUS.PENDING);
      let doneCount = 0;

      const runBatch = async () => {
        const batch = queue.splice(0, CHECK_CONCURRENCY);
        if (batch.length === 0 || cancelled) return;

        await Promise.all(batch.map(async (ch) => {
          if (cancelled) return;
          
          // Update status to checking
          setChannels(prev => prev.map(c => c.url === ch.url ? { ...c, status: STATUS.CHECKING } : c));

          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
            
            const proxyUrl = getProxyUrl(ch.url);
            
            await fetch(proxyUrl, {
              method: 'GET',
              mode: 'cors', // Usar cors agora que temos o proxy que adiciona os headers
              signal: controller.signal,
              cache: 'no-store'
            });
            
            clearTimeout(timer);
            if (!cancelled) {
              setChannels(prev => prev.map(c => c.url === ch.url ? { ...c, status: STATUS.OK } : c));
            }
          } catch (e) {
            if (!cancelled) {
              const newStatus = e.name === 'AbortError' ? STATUS.FAIL : STATUS.OK;
              setChannels(prev => prev.map(c => c.url === ch.url ? { ...c, status: newStatus } : c));
            }
          }
          doneCount++;
        }));

        setCheckProgress(prev => ({ ...prev, done: prev.done + batch.length }));
        
        if (!cancelled && queue.length > 0) {
          await runBatch();
        }
      };

      await runBatch();
    };

    startCheck();

    return () => { cancelled = true; };
  }, [channels.length === 0]); // Só inicia uma vez quando a lista chega

  return { channels, loading, error, checkProgress, retry: fetchChannels };
};
