# MetroSystem — esboço de desenvolvimento

Projeto de trabalho para evoluir o [MetroSystem](https://metrosystemgame.com/), com foco no editor de redes, nos mapas salvos e na simulação.

## Ferramentas propostas

| Ferramenta | Uso |
| --- | --- |
| Git e GitHub | Versionar mudanças, organizar tarefas em Issues e revisar pull requests. |
| VS Code e Chrome DevTools | Editar código e diagnosticar a interface, a rede e o desempenho da simulação. |
| Runtime e gerenciador de pacotes do projeto | Rodar o jogo localmente. Confirmar versões e comandos no código-fonte. |
| Validador JSON Schema | Conferir a estrutura dos mapas salvos assim que o formato real for identificado. |
| QGIS | Inspecionar os arquivos GeoJSON exportados pelo editor. |
| Playwright | Testar criação de linhas, salvamento e reabertura de mapas no navegador. |

## Primeiros passos

1. Importar o código-fonte original e registrar os comandos de instalação, execução local e build.
2. Exportar um mapa pequeno pelo jogo, remover dados pessoais se houver e guardar uma cópia como amostra de teste.
3. Identificar onde o código define estações, linhas, modais, custos e persistência. Documentar o formato de salvamento antes de alterá-lo.
4. Conferir se o mapa de teste abre e se pode ser salvo e reaberto. Validar a exportação GeoJSON no QGIS.
5. Implementar uma melhoria pequena, como duplicar uma linha para planejar uma variante. Conferir estações compartilhadas e compatibilidade com os mapas existentes antes de publicar.

A pilha técnica e o formato interno serão confirmados ao importar o código-fonte. Este esboço contém o plano de trabalho.

## Traçado

O Traçado é um jogo de planejamento e operação de redes esquemáticas. Permite adicionar e remover estações e trechos multimodais, duplicar cenários, comparar quantidade de estações e trechos e medir a extensão em unidades do desenho. As redes ficam salvas no navegador e podem ser exportadas em JSON.

Na raiz, execute `python3 -m http.server 3000` e abra `http://localhost:3000`. O jogo usa HTML, CSS e JavaScript sem dependências externas. O mapa e a demanda são fictícios. As distâncias usam unidades do desenho.


### Como jogar

1. Escolha um dos três desafios e observe o limite de créditos e a meta de passageiros.
2. Construa estações dentro das áreas dos cinco bairros e ligue-as com trechos. Ônibus têm menor custo, metrô tem maior capacidade e VLT fica entre os dois.
3. Selecione **Simular turno**. Os veículos percorrem os trechos enquanto a demanda é avaliada. A missão exige que os cinco bairros façam parte da mesma rede e que o total de passageiros transportados atinja a meta.
4. Duplique o cenário para experimentar mudanças e comparar redes.

O modelo distribui viagens entre pares de bairros pelas rotas mais rápidas ainda disponíveis. Cada trecho tem capacidade por turno compartilhada entre os sentidos.
