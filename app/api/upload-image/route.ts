import { NextResponse } from 'next/server';
import sharp from 'sharp';

export const runtime = 'nodejs';
const MAX_BYTES = 8 * 1024 * 1024;

function isPublicImageUrl(value: string) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.localhost') || host === '::1' || host.startsWith('127.') || host.startsWith('10.') || host.startsWith('192.168.') || /^172\\.(1[6-9]|2[0-9]|3[0-1])\\./.test(host) || host === '169.254.169.254') return false;
    return true;
  } catch { return false; }
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'O ImgBB ainda não foi configurado no servidor (IMGBB_API_KEY).' }, { status: 503 });
    const contentType = request.headers.get('content-type') || '';
    let bytes: Buffer;
    if (contentType.includes('application/json')) {
      const payload = await request.json();
      const imageUrl = String(payload?.imageUrl || '');
      if (!isPublicImageUrl(imageUrl)) return NextResponse.json({ error: 'URL de imagem inválida ou não pública.' }, { status: 400 });
      const source = await fetch(imageUrl, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000) });
      if (!source.ok || !source.headers.get('content-type')?.toLowerCase().startsWith('image/')) return NextResponse.json({ error: 'O endereço não retornou uma imagem acessível.' }, { status: 415 });
      const declaredSize = Number(source.headers.get('content-length') || 0);
      if (declaredSize > MAX_BYTES) return NextResponse.json({ error: 'A imagem da URL ultrapassa 8 MB.' }, { status: 413 });
      const array = await source.arrayBuffer();
      if (array.byteLength > MAX_BYTES) return NextResponse.json({ error: 'A imagem da URL ultrapassa 8 MB.' }, { status: 413 });
      bytes = Buffer.from(array);
    } else {
      const form = await request.formData();
      const file = form.get('image');
      if (!(file instanceof File)) return NextResponse.json({ error: 'Selecione uma imagem para enviar.' }, { status: 400 });
      if (!['image/webp', 'image/jpeg', 'image/png'].includes(file.type)) return NextResponse.json({ error: 'Formato inválido. Envie uma imagem.' }, { status: 415 });
      if (file.size > MAX_BYTES) return NextResponse.json({ error: 'A imagem otimizada ultrapassou 8 MB.' }, { status: 413 });
      bytes = Buffer.from(await file.arrayBuffer());
    }
    const webp = await sharp(bytes, { limitInputPixels: 40000000 }).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    if (webp.byteLength > MAX_BYTES) return NextResponse.json({ error: 'A imagem convertida ultrapassou 8 MB.' }, { status: 413 });
    const body = new URLSearchParams();
    body.set('image', webp.toString('base64'));
    body.set('name', 'kisarena-pergunta-' + Date.now());
    const response = await fetch('https://api.imgbb.com/1/upload?key=' + encodeURIComponent(apiKey), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result?.success || !result?.data?.url) return NextResponse.json({ error: result?.error?.message || 'O ImgBB não aceitou a imagem.' }, { status: 502 });
    return NextResponse.json({ url: result.data.url, displayUrl: result.data.display_url, format: 'webp' });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Falha ao enviar a imagem.' }, { status: 500 });
  }
}
