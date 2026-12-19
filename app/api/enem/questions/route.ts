import { NextRequest, NextResponse } from 'next/server';

export const revalidate = 86400;

export async function GET(request: NextRequest) {
  const year = request.nextUrl.searchParams.get('year') || '';
  const language = request.nextUrl.searchParams.get('language');
  const offsetValue = Number(request.nextUrl.searchParams.get('offset') || '0');

  if (!/^20(0[9]|1[0-9]|2[0-3])$/.test(year) ||
      (language && !['ingles', 'espanhol'].includes(language)) ||
      !Number.isInteger(offsetValue) || offsetValue < 0 || offsetValue > 200 || offsetValue % 50 !== 0) {
    return NextResponse.json({ error: 'Parâmetros inválidos para carregar a prova.' }, { status: 400 });
  }

  try {
    // A ENEM API aceita no máximo 50 questões por chamada.
    const params = new URLSearchParams({ limit: '50', offset: String(offsetValue) });
    if (language) params.set('language', language);

    const response = await fetch(`https://api.enem.dev/v1/exams/${year}/questions?${params.toString()}`, {
      next: { revalidate: 86400 },
      headers: { Accept: 'application/json' },
    });

    if (response.status === 429) {
      return NextResponse.json(
        { error: 'O banco ENEM está limitando consultas neste momento. Aguarde alguns segundos e tente novamente.' },
        { status: 429, headers: { 'Retry-After': response.headers.get('Retry-After') || '2' } },
      );
    }

    if (!response.ok) {
      const details = await response.json().catch(() => null);
      return NextResponse.json(
        { error: details?.message || `A API ENEM respondeu com erro ${response.status}.` },
        { status: response.status },
      );
    }

    const payload = await response.json();
    if (!Array.isArray(payload.questions)) {
      return NextResponse.json({ error: 'A API ENEM retornou um formato inesperado.' }, { status: 502 });
    }

    return NextResponse.json(
      { year: Number(year), metadata: payload.metadata ?? null, total: payload.questions.length, questions: payload.questions },
      { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } },
    );
  } catch {
    return NextResponse.json(
      { error: 'Não foi possível conectar ao banco ENEM. Tente novamente em alguns instantes.' },
      { status: 502 },
    );
  }
}
