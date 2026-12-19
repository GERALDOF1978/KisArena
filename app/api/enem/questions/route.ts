import { NextRequest, NextResponse } from 'next/server';

export const revalidate = 86400;

export async function GET(request: NextRequest) {
  const year = request.nextUrl.searchParams.get('year') || '2025';
  const language = request.nextUrl.searchParams.get('language') || 'ingles';
  if (!/^20(0[9]|1[0-9]|2[0-6])$/.test(year) || !['ingles','espanhol'].includes(language)) {
    return NextResponse.json({ error: 'Parâmetros inválidos.' }, { status: 400 });
  }
  try {
    const url = `https://api.enem.dev/v1/exams/${year}/questions?limit=100&offset=0&language=${language}`;
    const response = await fetch(url, { next: { revalidate: 86400 } });
    if (!response.ok) return NextResponse.json({ error: 'Fonte de questões temporariamente indisponível.' }, { status: 502 });
    const data = await response.json();
    const questions = Array.isArray(data) ? data : data.questions;
    if (!Array.isArray(questions)) return NextResponse.json({ error: 'Formato de questões inválido.' }, { status: 502 });
    return NextResponse.json({ questions }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } });
  } catch {
    return NextResponse.json({ error: 'Não foi possível conectar ao banco de questões.' }, { status: 502 });
  }
}
