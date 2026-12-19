/**
 * Seção "Personalização" sem 3D: três botões de uso (`button[data-uso]`, com `aria-pressed`) trocam
 * qual elemento `[data-uso-alvo]` (render e texto do que muda) fica visível.
 * @param {HTMLElement} secao
 */
export function ligarPersonalizacao(secao) {
  const botoes = [...secao.querySelectorAll('button[data-uso]')]
  const alvos = [...secao.querySelectorAll('[data-uso-alvo]')]

  function escolherUso(uso) {
    for (const botao of botoes) botao.setAttribute('aria-pressed', String(botao.dataset.uso === uso))
    for (const alvo of alvos) alvo.hidden = alvo.dataset.usoAlvo !== uso
  }

  for (const botao of botoes) botao.addEventListener('click', () => escolherUso(botao.dataset.uso))
}
