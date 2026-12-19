# Simulados ENEM — KisArena

## Objetivo
Área independente de simulados individuais dentro do KisArena. O estudante escolhe o ano e o dia e resolve as questões dentro da plataforma, sem PDF ou navegação externa. O modo de partidas ao vivo permanece intacto.

## Fonte de questões
- API pública: https://api.enem.dev/v1
- Repositório: https://github.com/yunger7/enem-api
- Documentação: https://docs.enem.dev
- Acervo informado pelo projeto: 2.700+ questões, edições de 2009 a 2023.
- A API retorna os campos title, index, discipline, language, year, context, files, alternativesIntroduction, alternatives e correctAlternative.
- Endpoint: GET /v1/exams/{year}/questions
- Paginação: limit e offset. O KisArena solicita dois blocos (0 e 100) para obter a edição.
- Idiomas: ingles e espanhol; usar o parâmetro language no primeiro dia.
- A API e o projeto são licenciados sob GNU GPL-2.0. A documentação informa que os dados públicos podem ser utilizados sem atribuição obrigatória; manter referência à fonte no KisArena.

## Organização do simulado
- 1º dia: questões 1 a 90 (Linguagens e Ciências Humanas).
- 2º dia: questões 91 a 180 (Ciências da Natureza e Matemática).
- Cinco alternativas (A–E).
- Enunciados, textos de apoio e imagens são exibidos dentro do KisArena.
- A correção usa correctAlternative retornado pela própria API, nunca um gabarito de outra edição ou caderno.
- O resultado informa acertos, erros, questões em branco e anuladas. Não apresentar contagem simples como nota TRI.

## Restrições
- O acervo desta integração vai de 2009 a 2023. Não anunciar 2024, 2025 ou 2026 como disponíveis até que a fonte confirme esses dados.
- Não exibir PDF ao jogador.
- Não alterar o fluxo de partidas ao vivo, regras do Firestore ou estruturas de autenticação para esta integração.
- Manter a integração com GitHub, Vercel e Firebase nos planos gratuitos.

## Experiência do estudante
1. Acessar Estudar > Simulados ENEM.
2. Escolher ano, dia e idioma estrangeiro quando estiver no primeiro dia.
3. Responder e navegar entre as 90 questões.
4. Finalizar para conferir o desempenho pelo gabarito retornado pela API.
