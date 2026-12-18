export type QuizQuestion = { id: string; text: string; options: string[]; correctIndex: number; seconds: number; type?: 'multiple'|'truefalse' };
export type Quiz = { id: string; title: string; description: string; questions: QuizQuestion[]; updatedAt?: number };
export type RoomQuestion = { id: string; text: string; options: string[]; seconds: number; type?: 'multiple'|'truefalse' };
export type Room = { id: string; code: string; ownerUid: string; hostName: string; title: string; status: 'lobby'|'question'|'finished'; questionIndex: number; questionCount: number; optionCounts: number[]; questionSeconds: number[]; advanceMode: 'automatic'|'manual'; questionStartedAt?: number; createdAt: number };
export type Player = { id: string; name: string; score: number; joinedAt: number };