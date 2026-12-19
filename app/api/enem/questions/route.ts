import { NextRequest, NextResponse } from 'next/server';

export const revalidate = 86400;

export async function GET(request: NextRequest) {
  const year = request.nextUrl.searchParams.get('year') || '';
  const language = request.nextUrl.searchParams.get('language');

  if (!/^20(0[9]|1[0-9]|2[0-3])$/.test(year) || (language && !['ingles', 'espanhol'].includes(language))) {
    return NextResponse.json({ error: 'Ano ou idioma inválido. O acervo integrado vai de 2009 a 2023.' }, { status: 400 });
  }

  try {
    // Uma única chamada evita atingir o limite de 1 requisição por segundo da API.
    const params = new URLSearchParams({ limit: '200', offset: '0' });
    if (language) params.set('language', language);

    const response = await fetch(`https://api.enem.dev/v1/exams/${year}/questions?${params.toString()}`, {
      next: { revalidate: 86400 },
      headers: { Accept: 'application/json' },
    });

    if (response.status === 429) {
      return NextResponse.json(
        { error: 'O banco ENEM está recebendo muitas consultas. Aguarde alguns segundos e tente novamente.' },
        { status: 429, headers: { 'Retry-After': response.headers.get('Retry-After') || '10' } },
      );
    }
    if (!response.ok) throw new Error(`API ENEM respondeu ${response.status}`);

    const payload = await response.json();
    if (!Array.isArray(payload.questions)) throw new Error('Formato de resposta inválido');

    const questions = payload.questions;
    if (questions.length < 170) {
      return NextResponse.json({ error: 'A edição retornou um conjunto incompleto de questões.' }, { status: 502 });
    }

    return NextResponse.json(
      { year: Number(year), metadata: payload.metadata ?? null, total: questions.length, questions },
      { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } },
    );
  } catch {
    return NextResponse.json({ error: 'Não foi possível carregar as questões do banco ENEM. Tente novamente.' }, { status: 502 });
  }
}
