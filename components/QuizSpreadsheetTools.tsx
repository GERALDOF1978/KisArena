'use client';
import { useRef, useState } from 'react';
import type { Quiz, QuizQuestion } from '@/types';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';

function parseCsv(text: string): string[][] {
  const rows: string[][]=[]; let row:string[]=[]; let cell=''; let quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(ch==='"'&&text[i+1]==='"'&&quoted){cell+='"';i++;}
    else if(ch==='"'){quoted=!quoted;}
    else if(ch===';'&&!quoted){row.push(cell.trim());cell='';}
    else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());if(row.some(v=>v!==''))rows.push(row);row=[];cell='';}
    else cell+=ch;
  }
  row.push(cell.trim());if(row.some(v=>v!==''))rows.push(row);return rows;
}
const headers=['nome_quiz','categoria','pergunta','tipo','resposta_a','resposta_b','resposta_c','resposta_d','correta','tempo_segundos'];
export default function QuizSpreadsheetTools({quiz,onImport}:{quiz:Quiz;onImport:(quiz:Quiz)=>void}) {
 const fileRef=useRef<HTMLInputElement>(null);const [status,setStatus]=useState('');
 function downloadTemplate(){
  const lines=[headers.join(';'),['Meu Quiz de exemplo','Conhecimentos Gerais','Qual é a capital do Brasil?','multipla escolha','Brasília','São Paulo','Rio de Janeiro','Salvador','A','20'].join(';'),['Meu Quiz de exemplo','Conhecimentos Gerais','O Brasil fica na América do Sul?','verdadeiro ou falso','Verdadeiro','Falso','','','A','15'].join(';')];
  const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='modelo-kisarena.csv';a.click();URL.revokeObjectURL(url);
 }
 async function importFile(file?:File){
  if(!file)return;
  try{
   const raw=await file.text();const rows=parseCsv(raw);if(rows.length<2)throw new Error('A planilha não tem perguntas.');
   const header=rows[0].map(v=>v.toLowerCase().replace(/^\uFEFF/,''));const idx=(name:string)=>header.indexOf(name);
   for(const key of ['pergunta','tipo','resposta_a','resposta_b','correta','tempo_segundos'])if(idx(key)<0)throw new Error('Colunas obrigatórias ausentes. Baixe o modelo KisArena.');
   const get=(r:string[],key:string)=>idx(key)>=0?r[idx(key)]||'':'';
   const questions:QuizQuestion[]=rows.slice(1).map((r,i)=>{
    const type=/verdadeiro|falso|truefalse/i.test(get(r,'tipo'))?'truefalse':'multiple';
    const options=type==='truefalse'?['Verdadeiro','Falso']:[get(r,'resposta_a'),get(r,'resposta_b'),get(r,'resposta_c'),get(r,'resposta_d')];
    const correctRaw=get(r,'correta').trim();const letters=['A','B','C','D'];let correctIndex=letters.indexOf(correctRaw.toUpperCase());
    if(correctIndex<0&&/^[1-4]$/.test(correctRaw))correctIndex=Number(correctRaw)-1;
    if(correctIndex<0)correctIndex=options.findIndex(o=>o.toLowerCase()===correctRaw.toLowerCase());
    if(correctIndex<0)throw new Error('Resposta correta inválida na linha '+(i+2)+'. Use A, B, C ou D.');
    if(type==='multiple'&&options.some(o=>!o))throw new Error('Alternativas incompletas na linha '+(i+2)+'.');
    const seconds=Number(get(r,'tempo_segundos'))||20;
    return{id:crypto.randomUUID(),text:get(r,'pergunta'),options,correctIndex,seconds:Math.min(180,Math.max(5,seconds)),type};
   });
   if(questions.some(q=>!q.text))throw new Error('Existe pergunta sem texto.');
   const first=rows[1];onImport({...quiz,title:get(first,'nome_quiz')||quiz.title,category:get(first,'categoria')||quiz.category||'Conhecimentos Gerais',questions});
   setStatus(questions.length+' perguntas importadas. Revise e salve o quiz.');
  }catch(e){setStatus((e as Error).message||'Não foi possível ler a planilha.');}
  if(fileRef.current)fileRef.current.value='';
 }
 return <div className="spreadsheet-tools"><div><FileSpreadsheet/><div><b>Importar perguntas por planilha</b><small>Excel ou Google Planilhas: use o modelo CSV do KisArena.</small></div></div><button type="button" className="secondary small" onClick={downloadTemplate}><Download size={15}/> Baixar modelo</button><button type="button" className="primary small" onClick={()=>fileRef.current?.click()}><Upload size={15}/> Importar CSV</button><input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={e=>void importFile(e.target.files?.[0])}/>{status&&<p role="status">{status}</p>}</div>;
}
