export type QuizQuestion = { id: string; text: string; options: string[]; correctIndex: number; seconds: number };
export type Quiz = { id: string; title: string; description: string; questions: QuizQuestion[]; updatedAt?: number };
export type RoomQuestion = { id: string; text: string; options: string[]; seconds: number };
export type Room = { id: string; code: string; ownerUid: string; hostName: string; title: string; status: 'lobby'|'question'|'finished'; questionIndex: number; questions: RoomQuestion[]; createdAt: number };
export type Player = { id: string; name: string; score: number; joinedAt: number };
