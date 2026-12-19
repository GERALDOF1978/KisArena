# Simulados ENEM — KisArena

## Objetivo
Criar uma área independente de simulados individuais dentro do KisArena. O estudante escolhe a edição, o dia e inicia a prova sem sair da plataforma. O modo de partidas ao vivo permanece intacto.

## Fonte e catálogo
- Fonte primária: página oficial do INEP de Provas e Gabaritos.
- Catálogo histórico disponível no portal: 1998 em diante; verificar cada edição e seus arquivos.
- Registrar ano, aplicação (regular/reaplicação/PPL quando disponível), dia, caderno/cor e URL oficial da prova e do gabarito.
- Não presumir que a disponibilidade de um PDF autoriza republicação integral. Antes de incorporar enunciados, textos, imagens ou gráficos no banco do KisArena, verificar a licença/autorização aplicável. Enquanto isso, manter metadados e links de referência oficiais apenas para uso administrativo/editorial, não como saída do jogador.

## Diferenças importantes do ENEM
- De 1998 a 2008, o formato antigo tinha 63 questões objetivas em um caderno, além da redação.
- A partir de 2009, o formato passou a ter 180 questões objetivas distribuídas em dois dias e quatro áreas, além da redação.
- As questões do ENEM usam cinco alternativas (A–E). O jogo ao vivo atual do KisArena usa quatro opções coloridas; portanto, o simulado deve ter componente próprio de resposta com cinco alternativas. Não alterar o fluxo de partidas ao vivo para acomodar o ENEM.
- Preservar imagens, gráficos, tabelas, textos de apoio e créditos quando houver autorização de uso.
- Gabaritos devem ser conferidos por edição, dia, caderno e versão; não misturar cores/cadernos.

## Experiência do estudante
1. Página inicial: acesso separado para Jogar e Estudar.
2. Área Estudar: cards de ENEM, matérias, assuntos e simulados autorais.
3. Simulados ENEM: filtro por ano, aplicação, dia e caderno.
4. Execução: uma questão por tela ou lista navegável, cinco alternativas, marcar/revisar, salvar progresso e entregar.
5. Resultado: total de acertos, percentual por área, respostas em branco, revisão comentada e histórico.
6. Redação: inicialmente apenas orientação e espaço de rascunho; correção automatizada não deve ser apresentada como nota oficial do INEP.

## Modelo de dados sugerido
- examEditions/{editionId}: year, application, format, officialSourceUrl, rightsStatus, publicationStatus.
- examEditions/{editionId}/papers/{paperId}: day, booklet, color, area, officialPdfUrl, officialAnswerKeyUrl, questionCount, rightsStatus.
- examEditions/{editionId}/papers/{paperId}/questions/{questionId}: number, statement, supportText, imageUrl, options A–E, correctOption, explanation, area, skill, sourcePage, rightsStatus.
- users/{uid}/examAttempts/{attemptId}: editionId, paperId, startedAt, submittedAt, answers, score, areaBreakdown, status.

## Importação editorial
Preparar um importador próprio para CSV/JSON com identificação da edição, aplicação, dia, caderno e área; número da questão, enunciado e texto de apoio; cinco alternativas A–E e gabarito; URL de imagem/figura e explicação comentada; habilidade/competência, página de origem e referência oficial; campo obrigatório de status de direitos: authorized, original, link_only, pending_review.
Validar duplicidade por edição + aplicação + dia + caderno + número da questão, verificar se o gabarito está entre A–E e manter imagens otimizadas em WebP quando o uso estiver autorizado.

## Etapas de implementação
1. Estrutura de catálogo e documentação (esta etapa).
2. Página Estudar e catálogo de edições, sem alterar o jogo atual.
3. Motor de simulado independente com cinco alternativas e salvamento de progresso.
4. Importador e banco de questões, após validação de direitos.
5. Relatórios, revisão comentada e histórico.
6. Testes em desktop e celular; publicar somente após validar build, Firestore e experiência do jogador.

## Restrições técnicas
- Manter Firebase, GitHub e Vercel nos planos gratuitos.
- Não alterar regras Firestore existentes sem necessidade comprovada.
- Não importar PDFs em massa nem executar scraping agressivo.
- Não apresentar links externos como experiência principal do aluno: o fluxo do simulado deve permanecer dentro do KisArena.

## Primeira carga de dados — ENEM 2025
- Importado em `data/enem/2025-regular-d1-caderno1-azul.json` o gabarito oficial do 1º dia, aplicação regular, caderno 1 (azul).
- Inclui chaves separadas de inglês e espanhol para as questões 1 a 5 e gabarito comum das questões seguintes.
- Fonte do caderno: https://download.inep.gov.br/enem/provas_e_gabaritos/2025_PV_impresso_D1_CD1.pdf
- Fonte do gabarito: https://download.inep.gov.br/enem/provas_e_gabaritos/2025_GB_impresso_D1_CD1.pdf
- Situação: gabarito estruturado, aguardando conferência independente; enunciados, textos de apoio e imagens ainda não foram importados nem liberados.
- Não misturar com outras cores de caderno, aplicações especiais ou reaplicação: cada combinação terá seu próprio identificador e gabarito.

### ENEM 2025 — gabaritos da aplicação regular
- 1º dia, caderno 1 (azul): `data/enem/2025-regular-d1-caderno1-azul.json`.
- 2º dia, caderno 7 (azul): `data/enem/2025-regular-d2-caderno7-azul.json`.
- Ambos organizados por área e intervalo oficial de numeração. O primeiro dia mantém gabaritos distintos de inglês e espanhol nas questões 1–5; as questões 6–45 usam gabarito comum.
- No 2º dia, as questões 123, 132 e 174 estão registradas como anuladas (`null`), sem letra atribuída.
- Cada arquivo mantém URLs oficiais de prova e gabarito e status `pending_review` / `answer_key_only`. Ainda não são simulados completos nem estão publicados para alunos.
- Validação estrutural: 90 posições por dia, 180 posições no conjunto, alternativas limitadas a A–E ou nulo para anuladas.
