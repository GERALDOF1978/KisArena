import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'KisArena', description: 'Crie quizzes, desafie amigos e jogue ao vivo.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
