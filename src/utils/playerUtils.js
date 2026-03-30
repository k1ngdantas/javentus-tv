export const getProxyUrl = (url) => {
  if (!url) return '';
  
  // Usamos nosso próprio proxy interno para emular o VLC
  // Isso resolve CORS e Mixed Content de forma robusta
  const baseUrl = window.location.origin;
  return `${baseUrl}/api/proxy?url=${encodeURIComponent(url)}`;
};

export const isTsFile = (url) => {
  return url && url.toLowerCase().includes('.ts');
};

export const isHlsFile = (url) => {
  // Alguns links .ts do Xtream Codes na verdade funcionam melhor se convertidos para .m3u8 no hls.js
  // Mas se for um stream TS bruto, precisamos do mpegts.js
  return url && (url.toLowerCase().includes('.m3u8') || url.toLowerCase().includes('.m3u'));
};
