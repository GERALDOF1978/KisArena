'use client';
import { useRef, useState } from 'react';
import type { Quiz, QuizQuestion } from '@/types';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';

function parseDelimited(text: string): string[][] {
  // Detecta o separador somente pelo cabeçalho: vírgulas dentro das perguntas
  // não podem fazer o parser escolher o delimitador errado.
  const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] || '';
  const candidates = [';', ',', '\t'];
  const delimiter = candidates
    .map(char => {
      let quoted = false, count = 0;
      for (let i = 0; i < firstLine.length; i++) {
        if (firstLine[i] === '"' && firstLine[i + 1] === '"' && quoted) i++;
        else if (firstLine[i] === '"') quoted = !quoted;
        else if (firstLine[i] === char && !quoted) count++;
      }
      return { char, count };
    })
    .sort((a, b) => b.count - a.count)[0].char;
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' && text[i + 1] === '"' && quoted) { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === delimiter && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some(v => v !== '')) rows.push(row);
      row = []; cell = '';
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some(v => v !== '')) rows.push(row);
  return rows;
}
function repairMojibake(value: string): string {
  if (!/(?:Ã[\u0080-\u00BF]|Â[\u0080-\u00BF])/.test(value)) return value;
  try {
    const bytes = Uint8Array.from(Array.from(value, ch => ch.charCodeAt(0)).filter(code => code <= 255));
    const repaired = new TextDecoder('utf-8').decode(bytes);
    const badBefore = (value.match(/(?:Ã[\u0080-\u00BF]|Â[\u0080-\u00BF])/g) || []).length;
    const badAfter = (repaired.match(/(?:Ã[\u0080-\u00BF]|Â[\u0080-\u00BF])/g) || []).length;
    return badAfter < badBefore ? repaired : value;
  } catch { return value; }
}
const headers = ['nome_quiz','categoria','pergunta','tipo','resposta_a','resposta_b','resposta_c','resposta_d','correta','tempo_segundos','imagem_url'];
const normalize = (value: string) => value.replace(/^\uFEFF/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[\s-]+/g, '_');
export default function QuizSpreadsheetTools({quiz,onImport}:{quiz:Quiz;onImport:(quizzes:Quiz[])=>void}) {
 const fileRef=useRef<HTMLInputElement>(null);const [status,setStatus]=useState('');const [busy,setBusy]=useState(false);
 function downloadTemplate(){
  const lines=[headers.join(';'),['Meu Quiz de exemplo','Conhecimentos Gerais','Qual é a capital do Brasil?','multipla escolha','Brasília','São Paulo','Rio de Janeiro','Salvador','A','20','https://exemplo.com/imagem-pergunta.jpg'].join(';'),['Meu Quiz de exemplo','Conhecimentos Gerais','O Brasil fica na América do Sul?','verdadeiro ou falso','Verdadeiro','Falso','','','A','15',''].join(';')];
  const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='modelo-kisarena.csv';a.click();URL.revokeObjectURL(url);
 }
 async function importFile(file?:File){
  if(!file)return;setBusy(true);setStatus('Lendo planilha...');
  try{
   const rows=parseDelimited((await file.text()).replace(/^\uFEFF/,''));if(rows.length<2)throw new Error('A planilha não tem perguntas.');
   const cleanRows=rows.map(row=>row.map(repairMojibake));
   const original=cleanRows[0].map(normalize);
   const aliases:Record<string,string[]> = {
    pergunta:['pergunta','questao','questao_pergunta','question','enunciado'],
    tipo:['tipo','tipo_pergunta','formato'],
    resposta_a:['resposta_a','alternativa_a','opcao_a','a'],
    resposta_b:['resposta_b','alternativa_b','opcao_b','b'],
    resposta_c:['resposta_c','alternativa_c','opcao_c','c'],
    resposta_d:['resposta_d','alternativa_d','opcao_d','d'],
    correta:['correta','resposta_correta','gabarito','alternativa_correta','resposta'],
    tempo_segundos:['tempo_segundos','tempo','segundos','duracao'],
    nome_quiz:['nome_quiz','quiz','titulo','nome'],
    categoria:['categoria','tema'],
    imagem_url:['imagem_url','url_imagem','imagem','image_url','image']
   };
   const indexes:Record<string,number>={};
   for(const [key,names] of Object.entries(aliases)) indexes[key]=original.findIndex(h=>names.includes(h));
   const missing=['pergunta','resposta_a','resposta_b','correta'].filter(k=>indexes[k]<0);
   if(missing.length)throw new Error('Não reconheci as colunas: '+missing.join(', ')+'. Use o modelo KisArena ou os cabeçalhos pergunta, resposta_a, resposta_b e correta.');
   const get=(r:string[],key:string)=>indexes[key]>=0?r[indexes[key]]||'':'';
   const questions:QuizQuestion[]=[];
   const questionMeta:Array<{title:string;category:string}>=[];
   for(let i=1;i<rows.length;i++){
    const r=cleanRows[i];const prompt=get(r,'pergunta');if(!prompt)continue;
    const type=/verdadeiro|falso|truefalse/i.test(get(r,'tipo'))?'truefalse':'multiple';
    const options=type==='truefalse'?['Verdadeiro','Falso']:[get(r,'resposta_a'),get(r,'resposta_b'),get(r,'resposta_c'),get(r,'resposta_d')].filter((v,j)=>j<2||v);
    const correctRaw=get(r,'correta').trim();const letters=['A','B','C','D'];let correctIndex=letters.indexOf(correctRaw.toUpperCase());
    if(correctIndex<0&&/^[1-4]$/.test(correctRaw))correctIndex=Number(correctRaw)-1;
    if(correctIndex<0)correctIndex=options.findIndex(o=>o.toLowerCase()===correctRaw.toLowerCase());
    if(correctIndex<0||correctIndex>=options.length)throw new Error('Resposta correta inválida na linha '+(i+1)+'. Use A, B, C ou D.');
    if(type==='multiple'&&options.length<2)throw new Error('Alternativas incompletas na linha '+(i+1)+'.');
    const seconds=Number(get(r,'tempo_segundos'))||20;const imageUrl=get(r,'imagem_url').trim();
    if(imageUrl&&!/^https?:\/\//i.test(imageUrl))throw new Error('URL de imagem inválida na linha '+(i+1)+'.');
    questions.push({id:crypto.randomUUID(),text:prompt,options,correctIndex,seconds:Math.min(180,Math.max(5,seconds)),type,...(imageUrl?{imageUrl}: {})});
    questionMeta.push({title:get(r,'nome_quiz')||quiz.title,category:get(r,'categoria')||'Conhecimentos Gerais'});
   }
   if(!questions.length)throw new Error('Nenhuma pergunta válida foi encontrada.');
   const withImages=questions.filter(q=>q.imageUrl).length;
   if(withImages){
    setStatus('Otimizando '+withImages+' imagem(ns) em WebP e enviando ao ImgBB...');
    let done=0;
    for(let i=0;i<questions.length;i++){
     const url=questions[i].imageUrl;if(!url)continue;
     const response=await fetch('/api/upload-image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({imageUrl:url})});
     const result=await response.json();
     if(!response.ok||!result.url)throw new Error('Falha na imagem da linha '+(i+2)+': '+(result.error||'não foi possível enviar ao ImgBB.'));
     questions[i]={...questions[i],imageUrl:result.url};done++;
     setStatus('Imagem '+done+' de '+withImages+' processada em WebP...');
    }
   }
   const groups=new Map<string,{title:string;category:string;questions:QuizQuestion[]}>();
   const normalizeGroupValue=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
   questions.forEach((question,index)=>{
    const meta=questionMeta[index];
    const title=(meta.title||quiz.title).trim()||quiz.title;
    const category=(meta.category||'Conhecimentos Gerais').trim()||'Conhecimentos Gerais';
    const key=normalizeGroupValue(title)+'::'+normalizeGroupValue(category);
    let group=groups.get(key);
    if(!group){group={title,category,questions:[]};groups.set(key,group);}
    group.questions.push(question);
   });
   const imported:Quiz[]=Array.from(groups.values()).map((group,index)=>({
    ...quiz,id:index===0?quiz.id:crypto.randomUUID(),title:group.title,category:group.category,questions:group.questions
   }));
   onImport(imported);
   setStatus(questions.length+' perguntas organizadas em '+imported.length+' quiz(es) por nome e categoria'+(withImages?' e '+withImages+' imagem(ns) convertidas para WebP e enviadas ao ImgBB':'')+'. Revise e salve o primeiro quiz.');
  }catch(e){setStatus((e as Error).message||'Não foi possível ler a planilha.');}
  finally{setBusy(false);if(fileRef.current)fileRef.current.value='';}
 }
 return <div className="spreadsheet-tools"><div><FileSpreadsheet/><div><b>Importar perguntas por planilha</b><small>O KisArena reconhece CSV separado por ponto e vírgula, vírgula ou tabulação. Links da coluna imagem_url são convertidos para WebP e enviados ao ImgBB.</small></div></div><button type="button" className="secondary small" onClick={downloadTemplate}><Download size={15}/> Baixar modelo</button><button type="button" className="primary small" disabled={busy} onClick={()=>fileRef.current?.click()}><Upload size={15}/> {busy?'Importando...':'Importar CSV'}</button><input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={e=>void importFile(e.target.files?.[0])}/>{status&&<p role="status">{status}</p>}</div>;
}
