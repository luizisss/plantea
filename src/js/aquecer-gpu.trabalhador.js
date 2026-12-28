// Abre um contexto WebGL fora da thread da página: é o primeiro contexto que paga a partida da placa de vídeo.
try {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2')
  gl?.getParameter(gl.VERSION)
} finally {
  postMessage('pronto')
}
