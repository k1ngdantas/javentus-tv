import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import mpegts from 'mpegts.js';
import { getProxyUrl, isTsFile } from '../utils/playerUtils';

const VideoPlayer = ({ channel, slotIndex, isActive, onClear, onSelectSlot, mosaicCount }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);
  const mpegtsRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !channel) return;

    // Reiniciar estado
    setLoading(true);
    setError(false);

    // Limpar players anteriores
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (mpegtsRef.current) {
      mpegtsRef.current.destroy();
      mpegtsRef.current = null;
    }

    // Aplicar Proxy (Sempre usar nosso proxy para emular VLC)
    const url = getProxyUrl(channel.url);

    const tryPlay = () => {
      setLoading(false);
      video.play().catch(() => {});
    };

    const handleError = (e) => {
      console.error('Player Error:', e);
      setLoading(false);
      setError(true);
    };

    const isTs = isTsFile(channel.url);

    if (isTs && mpegts.getFeatureList().mseLivePlayback) {
      // Suporte para .ts via mpegts.js
      try {
        const player = mpegts.createPlayer({
          type: 'mse',
          isLive: true,
          url: url,
          cors: true,
          withCredentials: false
        });
        player.attachMediaElement(video);
        player.load();
        player.on(mpegts.Events.ERROR, handleError);
        
        const playPromise = player.play();
        if (playPromise) {
          playPromise.then(tryPlay).catch(handleError);
        } else {
          tryPlay();
        }
        mpegtsRef.current = player;
      } catch (err) {
        handleError(err);
      }
    } else if (Hls.isSupported() && !url.match(/\.(mp4|mkv|webm)$/i)) {
      // Suporte para HLS (.m3u8) com configurações de alta resiliência (estilo VLC)
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        maxBufferSize: 60 * 1000 * 1000,
        manifestLoadingMaxRetry: 20,
        manifestLoadingRetryDelay: 1000,
        levelLoadingMaxRetry: 20,
        levelLoadingRetryDelay: 1000,
        fragLoadingMaxRetry: 20,
        fragLoadingRetryDelay: 1000,
        xhrSetup: (xhr) => { 
          xhr.withCredentials = false;
        }
      });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, tryPlay);
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              handleError(data);
              break;
          }
        }
      });
      hlsRef.current = hls;
    } else {
      // Fallback nativo
      video.src = url;
      video.addEventListener('canplay', tryPlay, { once: true });
      video.addEventListener('error', handleError, { once: true });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (mpegtsRef.current) {
        mpegtsRef.current.destroy();
        mpegtsRef.current = null;
      }
      video.pause();
      video.src = '';
      video.load();
    };
  }, [channel]);

  const toggleFullscreen = (e) => {
    if (e) e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  return (
    <div 
      ref={containerRef}
      className={`player-slot ${!channel ? 'empty' : 'has-channel'} ${isActive ? 'active-slot' : ''}`}
      onClick={() => onSelectSlot(slotIndex)}
      onDoubleClick={toggleFullscreen}
      style={{ border: isActive ? '2px solid var(--accent)' : '' }}
    >
      {!channel && (
        <div className="slot-overlay">
          <div className="slot-num">{slotIndex + 1}</div>
          <p>Clique num canal para assistir aqui</p>
        </div>
      )}

      {channel && (
        <>
          <video 
            ref={videoRef}
            controls={true}
            muted={slotIndex > 0}
            playsInline
            style={{ display: error ? 'none' : 'block' }}
          />

          {loading && (
            <div className="slot-loading">
              <div className="spinner"></div>
            </div>
          )}

          {error && (
            <div className="slot-error">
              <div className="err-icon">📵</div>
              <p>{channel.name}</p>
              <p>Canal indisponível no navegador</p>
              <p className="err-detail">Tente recarregar ou verifique se o canal está online.</p>
              <button className="btn-retry" onClick={() => {
                onClear(slotIndex);
                setTimeout(() => onSelectSlot(slotIndex), 100);
              }}>↺ Tentar novamente</button>
            </div>
          )}

          <div className="slot-info">
            <span className="slot-channel-name">{channel.name}</span>
            <button className="slot-fullscreen" onClick={toggleFullscreen} title="Tela cheia">
              {isFullscreen ? '⊠' : '⛶'}
            </button>
            <button className="slot-close" onClick={(e) => {
              e.stopPropagation();
              onClear(slotIndex);
            }}>✕ Fechar</button>
          </div>
        </>
      )}
    </div>
  );
};

export default VideoPlayer;

