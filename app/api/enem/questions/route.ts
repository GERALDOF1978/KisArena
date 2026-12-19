import { NextRequest, NextResponse } from 'next/server';

export const revalidate = 86400;

export async function GET(request: NextRequest) {
  const year = request.nextUrl.searchParams.get('year') || '2025';
  const language = request.nextUrl.searchParams.get('language');
  if (!/^20(0[9]|1[0-9]|2[0-6])$/.test(year) || (language && !['ingles','espanhol'].includes(language))) {
    return NextResponse.json({ error: 'Parâmetros inválidos.' }, { status: 400 });
  }
  try {
    const pages = await Promise.all([0, 100].map(async offset => {
      const params = new URLSearchParams({ limit: '100', offset: String(offset) });
      if (language) params.set('language', language);
      const response = await fetch(`https://api.enem.dev/v1/exams/${year}/questions?${params.toString()}`, { next: { revalidate: 86400 } });
      if (!response.ok) throw new Error('Fonte de questões indisponível.');
      const data = await response.json();
      const questions = Array.isArray(data) ? data : data.questions;
      if (!Array.isArray(questions)) throw new Error('Formato de questões inválido.');
      return questions;
    }));
    const questions = pages.flat();
    if (questions.length < 90) return NextResponse.json({ error: 'A fonte retornou um caderno incompleto.' }, { status: 502 });
    return NextResponse.json({ questions }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } });
  } catch {
    return NextResponse.json({ error: 'Não foi possível carregar as questões do banco ENEM. Tente novamente.' }, { status: 502 });
  }
}
