# QA — desempenho (2026-12-26)

Tarefa `qualidade/portao-desempenho`. Comandos: `npm run lighthouse` e `npm run medir:quadros`, contra o build servido em `/plantea/`, numa GTX 1650.

## Resultado: 60 fps aprovado, Lighthouse reprovado

| Medida | Limite | Resultado | |
|---|---|---|---|
| LCP | ≤ 2,5 s | 1,2 s, na imagem do topo | aprovado |
| CLS | ≤ 0,1 | 0 | aprovado |
| TBT | ≤ 200 ms | 3.216 ms | **reprovado** |
| Performance | ≥ 90 | 70 | **reprovado** |
| Quadros no topo | mediana ≥ 58 fps, p95 ≤ 20 ms | 178,6 fps, 5,7 ms | aprovado |
| Quadros na vista explodida | mediana ≥ 58 fps, p95 ≤ 20 ms | 178,6 fps, 11,1 ms | aprovado |

Lighthouse: perfil de celular, mediana de 3 rodadas. Quadros: CPU 4× mais lenta, sem entrar no modo leve.

## O que foi corrigido

O 3D compilava os sombreadores de uma vez e travava a página por 672 ms. Agora a compilação é assíncrona (`compileAsync`), e essa parte não gera mais tarefa longa sem desaceleração de CPU. O TBT caiu de 3.674 para 3.216 ms.

## Por que ainda reprova

Sobram duas tarefas de cerca de 400 ms cada, medidas sem desaceleração: ligar a GPU ao criar o primeiro contexto WebGL e gerar o ambiente de luz. O Lighthouse multiplica esse tempo por 4, embora boa parte seja espera da GPU, e não trabalho da CPU.

| Cenário (uma rodada cada) | Performance | TBT |
|---|---|---|
| Página sem o pedaço do 3D, só com a checagem de WebGL | 77 | 1.150 ms |
| Com 3D, CPU desacelerada de verdade em vez de simulada | 72 | 730 ms |

Mesmo sem o 3D, a checagem de WebGL já passa do limite. Enquanto o 3D iniciar sozinho, ajuste de código não leva o TBT a 200 ms.

## Decisão pendente do Luiz

1. **Aceitar a exceção de TBT e performance (recomendado).** A página aparece em 1,2 s, não pula e roda a 60 fps. O custo é uma travada curta logo após o carregamento.
2. **Iniciar o 3D só no primeiro toque, rolagem ou movimento do mouse.** A nota tende a subir, mas a travada passa para o momento em que a pessoa começa a usar a página.

## Não conferido

Celular real: falta o Luiz abrir a página com `?quadros` no próprio aparelho.
