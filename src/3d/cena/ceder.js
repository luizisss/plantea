/** Encerra a tarefa atual para o navegador responder ao visitante antes do próximo passo da montagem. */
export const cederAPagina = () => new Promise((resolver) => setTimeout(resolver))
