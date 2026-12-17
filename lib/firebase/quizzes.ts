import { collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './client';
import type { Quiz } from '@/types';

export function subscribeQuizzes(uid: string, callback: (items: Quiz[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'quizzes'), orderBy('updatedAt', 'desc'));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as Quiz))));
}
export async function saveQuiz(uid: string, quiz: Quiz) {
  await setDoc(doc(db, 'users', uid, 'quizzes', quiz.id), { ...quiz, updatedAt: Date.now() });
}
export async function deleteQuiz(uid: string, quizId: string) {
  await deleteDoc(doc(db, 'users', uid, 'quizzes', quizId));
}
