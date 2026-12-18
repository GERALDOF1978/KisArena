import { collection, doc, getDoc, getDocs, increment, onSnapshot, query, runTransaction, serverTimestamp, Unsubscribe, updateDoc, where } from 'firebase/firestore';
import { db } from './client';
import type { Quiz, Room, Player, RoomQuestion } from '@/types';

const code = () => Math.floor(100000 + Math.random() * 900000).toString();
export async function createRoom(uid: string, hostName: string, quiz: Quiz, advanceMode: 'automatic'|'manual' = 'automatic'): Promise<string> {
  const questions: RoomQuestion[] = quiz.questions.map(({ id, text, options, seconds, type, imageUrl }) => ({ id, text, options: type === 'truefalse' ? ['Verdadeiro','Falso'] : options, seconds, type: type || 'multiple', imageUrl: imageUrl || '' }));
  for (let attempt = 0; attempt < 5; attempt++) {
    const pin = code(); const roomRef = doc(db, 'rooms', pin);
    try {
      await runTransaction(db, async tx => {
        const exists = await tx.get(roomRef); if (exists.exists()) throw new Error('PIN_COLLISION');
        tx.set(roomRef, { code: pin, ownerUid: uid, hostName, title: quiz.title, status: 'lobby', questionIndex: -1, questionCount: questions.length, optionCounts: questions.map(q => q.options.length), questionSeconds: questions.map(q => q.seconds), advanceMode, createdAt: Date.now(), createdAtServer: serverTimestamp() });
        tx.set(doc(db, 'roomContent', pin), { ownerUid: uid, questions });
        tx.set(doc(db, 'roomKeys', pin), { ownerUid: uid, answers: quiz.questions.map(q => q.correctIndex) });
      });
      return pin;
    } catch (e) { if (attempt === 4 || (e as Error).message !== 'PIN_COLLISION') throw e; }
  }
  throw new Error('Não foi possível gerar um PIN. Tente novamente.');
}
export async function joinRoom(pinInput: string, playerId: string, playerName: string) {
  const pin = pinInput.replace(/\D/g, '').slice(0, 6); if (pin.length !== 6) throw new Error('Digite os seis números do PIN.');
  const roomRef = doc(db, 'rooms', pin); const playerRef = doc(db, 'rooms', pin, 'players', playerId);
  await runTransaction(db, async tx => {
    const snap = await tx.get(roomRef); if (!snap.exists()) throw new Error('Sala não encontrada. Confira o PIN.');
    if (snap.data().status !== 'lobby') throw new Error('Esta partida já começou.');
    tx.set(playerRef, { name: playerName.trim().slice(0, 24), score: 0, joinedAt: Date.now() });
  });
  return pin;
}
export function watchRoom(pin: string, callback: (room: Room | null) => void): Unsubscribe {
  return onSnapshot(doc(db, 'rooms', pin), snap => callback(snap.exists() ? ({ id: snap.id, ...snap.data() } as Room) : null));
}
export function watchHostQuestions(pin: string, callback: (questions: RoomQuestion[]) => void): Unsubscribe {
  return onSnapshot(doc(db, 'roomContent', pin), snap => callback(snap.exists() ? (snap.data().questions as RoomQuestion[]) : []));
}
export function watchPlayers(pin: string, callback: (players: Player[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'rooms', pin, 'players'), snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as Player))));
}
export function watchAnswerCount(pin: string, questionIndex: number, callback: (count: number) => void): Unsubscribe {
  return onSnapshot(query(collection(db, 'rooms', pin, 'answers'), where('questionIndex', '==', questionIndex)), snap => callback(snap.size));
}
export async function startRoom(pin: string, uid: string) {
  const ref = doc(db, 'rooms', pin); const snap = await getDoc(ref);
  if (!snap.exists() || snap.data().ownerUid !== uid) throw new Error('Somente o apresentador pode iniciar.');
  await updateDoc(ref, { status: 'question', questionIndex: 0, questionStartedAt: Date.now() });
}
export async function nextQuestion(pin: string, uid: string) {
  const ref = doc(db, 'rooms', pin); const current = await getDoc(ref);
  if (!current.exists() || current.data().ownerUid !== uid) throw new Error('Ação não autorizada.');
  const index = current.data().questionIndex as number;
  if (index < 0) throw new Error('A partida ainda não começou.');
  const [keySnap, answerSnap, playerSnap] = await Promise.all([
    getDoc(doc(db, 'roomKeys', pin)),
    getDocs(query(collection(db, 'rooms', pin, 'answers'), where('questionIndex', '==', index))),
    getDocs(collection(db, 'rooms', pin, 'players')),
  ]);
  const correct = keySnap.data()?.answers?.[index];
  const questionStartedAt = Number(current.data().questionStartedAt || Date.now());
  const questionSeconds = Number(current.data().questionSeconds?.[index] || 20);
  const answered = new Map(answerSnap.docs.map(d => [d.data().playerId as string, d.data()]));
  const marker = doc(db, 'rooms', pin, 'scored', String(index));
  await runTransaction(db, async tx => {
    const [roomNow, markerNow] = await Promise.all([tx.get(ref), tx.get(marker)]);
    if (!roomNow.exists() || roomNow.data().ownerUid !== uid) throw new Error('Ação não autorizada.');
    if (roomNow.data().questionIndex !== index) throw new Error('A pergunta já mudou.');
    if (!markerNow.exists()) {
      for (const player of playerSnap.docs) {
        const answer = answered.get(player.id);
        if (answer && answer.optionIndex === correct) {
          const elapsedMs = Math.max(0, Number(answer.submittedAt || questionStartedAt) - questionStartedAt);
          const durationMs = Math.max(1, questionSeconds * 1000);
          // Pontuação linear: cada segundo consumido reduz os pontos proporcionalmente.
          // Em 60s: 1s ≈ 983 pts, 31s ≈ 483 pts, 59s ≈ 17 pts e 60s = 0.
          const speedFactor = Math.max(0, 1 - Math.min(1, elapsedMs / durationMs));
          const points = Math.round(1000 * speedFactor);
          tx.update(player.ref, { score: increment(points) });
        }
      }
      tx.set(marker, { completedAt: Date.now() });
    }
    const next = index + 1;
    tx.update(ref, next >= roomNow.data().questionCount ? { status: 'finished' } : { questionIndex: next, questionStartedAt: Date.now() });
  });
}
export async function submitAnswer(pin: string, playerId: string, questionIndex: number, optionIndex: number) {
  const roomRef = doc(db, 'rooms', pin); const answerRef = doc(db, 'rooms', pin, 'answers', `${playerId}_${questionIndex}`);
  await runTransaction(db, async tx => {
    const room = await tx.get(roomRef);
    if (!room.exists() || room.data().status !== 'question' || room.data().questionIndex !== questionIndex) throw new Error('O tempo desta pergunta terminou.');
    const startedAt = Number(room.data().questionStartedAt || Date.now());
    const seconds = Number(room.data().questionSeconds?.[questionIndex] || 20);
    if (Date.now() > startedAt + seconds * 1000) throw new Error('O tempo desta pergunta terminou.');
    const prior = await tx.get(answerRef); if (prior.exists()) throw new Error('Você já respondeu esta pergunta.');
    tx.set(answerRef, { playerId, questionIndex, optionIndex, submittedAt: Date.now() });
  });
}