export default async function handler(req, res) {
  const { url } = req.query;

  if (!url) {
    return res.status(400).send('URL is required');
  }

  try {
    const decodedUrl = decodeURIComponent(url);
    const lowercaseUrl = decodedUrl.toLowerCase();
    const origin = new URL(decodedUrl).origin;
    
    // REDIRECIONAMENTO ESTRATÉGICO PARA ECONOMIZAR BANDA
    // Se for um segmento de vídeo (.ts, .mp4, etc), redirecionamos o navegador para a fonte original.
    // Isso economiza 100% da banda da Vercel para esses arquivos.
    if (lowercaseUrl.includes('.ts') || 
        lowercaseUrl.endsWith('.mp4') || 
        lowercaseUrl.endsWith('.mkv') || 
        lowercaseUrl.endsWith('.avi')) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Location', decodedUrl);
      return res.status(302).end();
    }

    const response = await fetch(decodedUrl, {
      headers: {
        'User-Agent': 'VLC/3.0.18 LibVLC/3.0.18',
        'Accept': '*/*',
        'Connection': 'keep-alive',
      },
    });

    if (!response.ok) {
      return res.status(response.status).send('Error fetching remote resource');
    }

    const contentType = response.headers.get('content-type') || '';
    
    // Configurar headers de CORS fundamentais
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Content-Type', contentType);

    // Se for um manifesto HLS, reescrever URLs
    if (contentType.includes('mpegurl') || contentType.includes('application/x-mpegURL') || decodedUrl.includes('.m3u8')) {
      let text = await response.text();
      
      // Reescrever caminhos relativos para caminhos absolutos baseados no origin
      // E envolver todos os links (absolutos e relativos) no nosso proxy
      const lines = text.split('\n');
      const rewrittenLines = lines.map(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          let absoluteUrl = trimmed;
          if (!trimmed.startsWith('http')) {
            // Transformar relativo em absoluto
            if (trimmed.startsWith('/')) {
              absoluteUrl = origin + trimmed;
            } else {
              // Relativo ao diretório do manifesto
              const parts = decodedUrl.split('/');
              parts.pop();
              absoluteUrl = parts.join('/') + '/' + trimmed;
            }
          }
          // Envolver no proxy
          const baseUrl = req.headers.host ? `https://${req.headers.host}` : '';
          return `${baseUrl}/api/proxy?url=${encodeURIComponent(absoluteUrl)}`;
        }
        return line;
      });

      return res.send(rewrittenLines.join('\n'));
    }

    // Para arquivos binários (.ts, .mp4, etc), transmitir o stream de forma eficiente
    const { Readable } = await import('node:stream');
    Readable.fromWeb(response.body).pipe(res);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).send('Proxy internal error: ' + error.message);
  }
}
