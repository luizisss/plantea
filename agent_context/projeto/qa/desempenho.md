# QA — desempenho (2026-12-27)

Tarefa `qualidade/portao-desempenho`. Comandos: `npm run lighthouse` e `npm run medir:quadros`, contra o build servido em `/plantea/`, numa GTX 1650. Substitui a medição de 2026-12-26.

## Resultado: aprovado, com uma exceção (TBT)

| Medida | Limite | 2026-12-26 | 2026-12-27 | |
|---|---|---|---|---|
| Performance | ≥ 90 | 70 | 92 | aprovado |
| LCP | ≤ 2,5 s | 1,2 s | 1,2 s, na imagem do topo | aprovado |
| CLS | ≤ 0,1 | 0 | 0 | aprovado |
| TBT | ≤ 200 ms | 3.216 ms | 307 ms | **reprovado** |
| Quadros no topo | mediana ≥ 58 fps, p95 ≤ 20 ms | 178,6 fps, 5,7 ms | 178,6 fps, 5,7 ms | aprovado |
| Quadros na vista explodida | mediana ≥ 58 fps, p95 ≤ 20 ms | 178,6 fps, 11,1 ms | 178,6 fps, 11,2 ms | aprovado |

Lighthouse: perfil de celular, mediana de 3 rodadas. O TBT varia entre rodadas (235, 307 e 513 ms nesta medição; mediana de 285 ms numa anterior no mesmo dia; com as imagens refeitas, performance 91 e TBT mediano de 318 ms), então `npm run lighthouse` continua saindo com REPROVADO. Quadros: CPU 4× mais lenta, densidade 2,00, sem entrar no modo leve.

## O que tirou o peso da abertura

| Causa | Antes | Agora |
|---|---|---|
| Ligar a GPU (primeiro contexto WebGL) | cerca de 550 ms na página | num worker, fora da página |
| Gerar o ambiente de luz | 370 a 700 ms | pronto em `ambiente.bin` (64 KB); em 13 renders, no máximo 1 nível de 255 de diferença, em até 224 pixels |
| Texturas enviadas de uma vez | uma tarefa longa | uma por tarefa |

Em três aberturas do build, antes dos últimos ajustes, o 3D ficou pronto em 1,7 a 1,9 s.

## Exceção de TBT

O Luiz pediu para aplicar o que fosse melhor para o projeto (2026-12-27). Com isso, a decisão foi manter o 3D iniciando sozinho e aceitar o TBT acima do limite, sem mudar o limite. Iniciar o 3D só na primeira interação passaria a travada para o momento em que a pessoa começa a usar a página. A tela de carregamento cobre esse intervalo.

## Não conferido

Celular real: falta o Luiz abrir a página com `?quadros` no próprio aparelho. A densidade maior do 3D pesa mais na placa de vídeo, e a simulação não desacelera a placa.
