/**
 * Seção "Personalização": três botões de uso (`button[data-uso]`, com `aria-pressed`) trocam qual elemento
 * `[data-uso-alvo]` (render e texto do que muda) fica visível. Com 3D, os renders ficam ocultos pelo CSS e
 * quem desenha lê `usoAtual()` para deformar a palmilha.
 * @param {HTMLElement} secao
 * @returns {{ usoAtual: () => string }}
 */
export function ligarPersonalizacao(secao) {
  const botoes = [...secao.querySelectorAll('button[data-uso]')]
  const alvos = [...secao.querySelectorAll('[data-uso-alvo]')]
  let usoAtual = botoes.find((botao) => botao.getAttribute('aria-pressed') === 'true')?.dataset.uso

  function escolherUso(uso) {
    usoAtual = uso
    for (const botao of botoes) botao.setAttribute('aria-pressed', String(botao.dataset.uso === uso))
    for (const alvo of alvos) alvo.hidden = alvo.dataset.usoAlvo !== uso
  }

  for (const botao of botoes) botao.addEventListener('click', () => escolherUso(botao.dataset.uso))
  return { usoAtual: () => usoAtual }
}
