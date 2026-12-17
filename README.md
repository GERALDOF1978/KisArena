# KisArena

Aplicação Next.js + Firebase para criar quizzes, guardar a biblioteca por usuário e jogar partidas ao vivo sincronizadas em vários celulares.

## Tecnologias sem mensalidade obrigatória
- Next.js hospedável na Vercel.
- Firebase Authentication (e-mail/senha, Google e acesso anônimo para participantes).
- Cloud Firestore para quizzes, salas, jogadores e respostas em tempo real.
- As funções usadas no MVP estão disponíveis no plano gratuito Spark dentro das cotas. Não há Cloud Functions, servidor pago ou banco externo.

## Configuração local
1. Instale Node.js 20 ou superior.
2. Copie `.env.example` para `.env.local`.
3. Preencha as variáveis com as credenciais do app Web do Firebase.
4. No Firebase Console, habilite Authentication > Email/Password, Google e Anonymous.
5. Crie o banco Firestore em modo produção e publique `firestore.rules` e `storage.rules` (Storage não é necessário para o fluxo atual).
6. Execute `npm install` e `npm run dev`.
7. Para validar a produção localmente: `npm run build`.

## Deploy
- GitHub: envie o conteúdo desta pasta, mas nunca `.env.local`.
- Vercel: importe o repositório e configure as mesmas variáveis `NEXT_PUBLIC_FIREBASE_*` em Project Settings > Environment Variables.
- O primeiro deploy deve ser validado no log de build antes de compartilhar o endereço.

## Modelo de dados
- `users/{uid}/quizzes/{quizId}`: biblioteca privada do usuário.
- `rooms/{PIN}`: estado público da sala, perguntas sem gabarito.
- `rooms/{PIN}/players/{uid}`: participantes e pontuação.
- `rooms/{PIN}/answers/{uid_questionIndex}`: respostas, visíveis somente ao apresentador.
- `rooms/{PIN}/scored/{questionIndex}`: trava de pontuação para evitar duplicação.
- `roomKeys/{PIN}`: gabarito privado, somente apresentador.

## Estado e limitações do MVP
- Cadastro/login por e-mail e Google; participantes entram anonimamente com PIN.
- Biblioteca sincronizada pelo Firestore.
- Sala, participantes e perguntas sincronizados por listeners em tempo real.
- O apresentador controla o avanço; acertos rendem 1.000 pontos.
- O MVP ainda não possui relógio regressivo autoritativo, reconexão sofisticada, moderação/banimento ou proteção antifraude equivalente a backend confiável. Não publicar como produto competitivo de alto risco sem endurecer as regras e testar abuso.
- O Firestore Spark tem cotas diárias e limites de tráfego. O uso acima das cotas pode interromper operações até a renovação; não há cobrança automática no Spark. Não habilite Blaze/billing sem decisão explícita.
