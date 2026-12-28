# QA — desempenho (2026-12-28)

Tarefa `qualidade/portao-desempenho`. Comandos: `npm run lighthouse` e `npm run medir:quadros`, contra o build servido em `/plantea/`, numa GTX 1650. Substitui a medição de 2026-12-26.

## Resultado: aprovado

Atualização de 2026-12-28: a preparação do 3D foi repartida em tarefas menores e o TBT passou a cumprir a meta. Performance 98, LCP 1,3 s, CLS 0, TBT mediano de 136 ms. Quadros nos dois trechos: 59,9 fps, p95 de 16,8 ms. A tabela abaixo mostra as medições anteriores, mais a coluna nova do TBT.

| Medida | Limite | 2026-12-26 | 2026-12-27 | |
|---|---|---|---|---|
| Performance | ≥ 90 | 70 | 92 | aprovado |
| LCP | ≤ 2,5 s | 1,2 s | 1,2 s, na imagem do topo | aprovado |
| CLS | ≤ 0,1 | 0 | 0 | aprovado |
| TBT | ≤ 200 ms | 3.216 ms | 307 ms | aprovado em 2026-12-28, com 136 ms |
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

## TBT: o que ainda oscila

Antes e depois da divisão, com 6 rodadas de cada: mediana de 191 para 140 ms. Em 72 aberturas seguidas com um build não minificado, mediana de 142 ms, 70 abaixo de 200 e a pior com 283.

Algumas rodadas isoladas ainda passam de 1 s (vistas em 4 de cerca de 20 do build final). No caso registrado, a página ficou 235 ms parada, com 4 ms de cálculo, esperando a placa de vídeo abrir o contexto WebGL, e o Lighthouse multiplica essa espera por 4. Medindo essa espera direto:

| Situação | Aberturas | Espera acima de 50 ms |
|---|---|---|
| Chrome recém-aberto | 131 | 0 |
| Chrome recém-aberto, sem encerrar o worker | 131 | 2 (cerca de 220 ms) |
| Chrome já aberto | 110 | 0 |

A causa provável é a partida do próprio Chrome, que cada rodada abre do zero; não está provada. Fazer o worker esperar a resposta da placa (`readPixels`) não eliminou a espera e foi descartado.

## Celular real

O Luiz contou na ligação de 2026-12-28 (transcrição de voz): sem travar, 59 fps, densidade 2,00. Não informou o modelo do aparelho.
