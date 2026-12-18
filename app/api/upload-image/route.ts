import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'O ImgBB ainda não foi configurado no servidor (IMGBB_API_KEY).' }, { status: 503 });
    const form = await request.formData();
    const file = form.get('image');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Selecione uma imagem para enviar.' }, { status: 400 });
    if (!['image/webp', 'image/jpeg', 'image/png'].includes(file.type)) return NextResponse.json({ error: 'Formato inválido. Envie uma imagem.' }, { status: 415 });
    if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: 'A imagem otimizada ultrapassou 8 MB.' }, { status: 413 });
    const bytes = Buffer.from(await file.arrayBuffer());
    const body = new URLSearchParams();
    body.set('image', bytes.toString('base64'));
    body.set('name', 'kisarena-pergunta-' + Date.now());
    const response = await fetch('https://api.imgbb.com/1/upload?key=' + encodeURIComponent(apiKey), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result?.success || !result?.data?.url) return NextResponse.json({ error: result?.error?.message || 'O ImgBB não aceitou a imagem.' }, { status: 502 });
    return NextResponse.json({ url: result.data.url });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Falha ao enviar a imagem.' }, { status: 500 });
  }
}
