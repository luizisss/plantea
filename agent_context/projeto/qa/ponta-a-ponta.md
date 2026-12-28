# QA — testes ponta a ponta (2026-12-27)

Tarefa `qualidade/testes-ponta-a-ponta`. Comando: `npm run build && npm test`, contra o build servido em `/plantea/`.

## Resultado: aprovado

| Navegador | Testes | Passaram | Falharam | Pulados |
|---|---|---|---|---|
| Chromium (Chrome do sistema) | 51 | 51 | 0 | 0 |
| Firefox 162 (playwright 1586) | 51 | 50 | 0 | 1 |
| WebKit 27.2 (playwright 2405) | 51 | 50 | 0 | 1 |

Suíte completa aprovada em 2026-12-27, com os três navegadores em paralelo. Unidade: 160/160. Protótipo: 21/21.

## Cobertura

| Item do plano | Arquivo em `testes/e2e/` |
|---|---|
| Fluxo do topo ao obrigado em 390 e 1440 | `fluxo-e-links` |
| Botões levam a `#pedido` | `pagina` |
| Links e arquivos das três páginas sem 404 | `fluxo-e-links` |
| Sem rolagem lateral em 390, 768, 1024 e 1440 | `pagina`, `paginas-secundarias` |
| Console sem erro | `pagina`, `paginas-secundarias`, `visualizador` |
| `href` do portfólio e os três avisos | `fluxo-e-links` |
| Validação e envio do formulário, com e sem JavaScript | `formulario` |
| Sem WebGL, 3D bloqueado e movimento reduzido | `visualizador` |
| Nenhum `%…%` no HTML final | `pagina` |
| Tela de carregamento: sai com o 3D, sem ele ou em 4 s | `pagina` |

## Falhas encontradas (todas dos testes, nenhuma do site)

- Arrasto com o dedo, intermitente no Chromium: a inércia do toque deslocava a página depois da volta ao topo. O teste agora espera a rolagem parar; passou 8 vezes em 8 repetições isoladas.
- Ordem de carregamento no Firefox: o `load` do `about:blank` era contado como o da página. Agora é ignorado.
- Lentidão no Firefox: cerca de 2 s por página ao abrir `localhost`. Os testes usam `127.0.0.1`.

## Limite conhecido

O arrasto com o dedo só é testado no Chromium, porque usa o protocolo do DevTools (CDP). O gesto em Safari e Firefox de celular não tem cobertura automática: conferir num aparelho real.
