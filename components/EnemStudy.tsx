'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, CalendarDays, CheckCircle2, Clock3, GraduationCap, Layers3, Play, RotateCcw, Trophy, FileCheck2, ShieldAlert } from 'lucide-react';
import dayOne from '@/data/enem/2025-regular-d1-caderno1-azul.json';
import dayTwo from '@/data/enem/2025-regular-d2-caderno7-azul.json';

type AnswerPaper = {
  edition: number;
  application: string;
  day: number;
  booklet: number;
  color: string;
  rightsStatus: string;
  publicationStatus: string;
  officialExamUrl: string;
  officialAnswerKeyUrl: string;
  sections: Array<{ area: string; firstQuestion: number; lastQuestion: number; answers: unknown[] | Record<string, unknown> }>;
};
const importedPapers: AnswerPaper[] = [dayOne as AnswerPaper, dayTwo as AnswerPaper];
function answerKeyMap(paper: AnswerPaper, language: 'english'|'spanish' = 'english') {
  const key: Record<number, string | null> = {};
  for (const section of paper.sections) {
    const raw = section.answers;
    if (Array.isArray(raw)) raw.forEach((v, i) => { key[section.firstQuestion + i] = v as string | null; });
    else {
      const record = raw as Record<string, unknown>;
      const languageAnswers = (record[language] as unknown[]) || (record.english as unknown[]) || [];
      languageAnswers.forEach((v, i) => { key[section.firstQuestion + i] = v as string | null; });
      (record.commonQuestions6to45 as unknown[] || []).forEach((v, i) => { key[6 + i] = v as string | null; });
    }
  }
  return key;
}
function paperStats(paper: AnswerPaper) {
  let total = 0;
  let annulled = 0;
  for (const section of paper.sections) {
    const answers = section.answers;
    let values: unknown[];
    if (Array.isArray(answers)) {
      values = answers;
    } else {
      const record = answers as Record<string, unknown>;
      if (Array.isArray(record.commonQuestions6to45)) {
        const english = Array.isArray(record.english) ? record.english : [];
        const spanish = Array.isArray(record.spanish) ? record.spanish : [];
        const languageAnswers = english.length >= spanish.length ? english : spanish;
        values = [...languageAnswers, ...(record.commonQuestions6to45 as unknown[])];
      } else {
        values = Object.values(record).flatMap(value => Array.isArray(value) ? value : []);
      }
    }
    total += values.length;
    annulled += values.filter(value => value === null).length;
  }
  return { total, annulled };
}
type EnemQuestion = { index:number; discipline:string|null; language:string|null; context:string|null; files:string[]; alternativesIntroduction:string|null; alternatives:{letter:string;text:string|null;file:string|null}[]; correctAlternative:string|null };
type DemoQuestion = { prompt: string; options: string[]; answer: number; explanation: string; area: string };
const demoQuestion: DemoQuestion = {
  area: 'Matemática',
  prompt: 'Uma loja oferece 20% de desconto em um produto que custa R$ 150,00. Qual é o preço do produto após o desconto?',
  options: ['R$ 110,00', 'R$ 115,00', 'R$ 120,00', 'R$ 125,00', 'R$ 130,00'],
  answer: 2,
  explanation: '20% de R$ 150,00 corresponde a R$ 30,00. Subtraindo o desconto: R$ 150,00 − R$ 30,00 = R$ 120,00. Esta é uma questão autoral de demonstração, não uma questão oficial do ENEM.'
};

const years = Array.from({ length: 29 }, (_, index) => 2026 - index);
const examFormat = (year: number) => year < 2009 ? 'Formato antigo' : 'Modelo de dois dias';

export default function EnemStudy({ onBack }: { onBack: () => void }) {
  const [year, setYear] = useState(2025);
  const [day, setDay] = useState('1');
  const [application, setApplication] = useState('regular');
  const [view, setView] = useState<'catalog'|'practice'|'result'|'exam'|'exam-result'>('catalog');
  const [activePaper, setActivePaper] = useState<AnswerPaper | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<number,string>>({});
  const [examQuestions, setExamQuestions] = useState<Record<number,EnemQuestion>>({});
  const [examLoading, setExamLoading] = useState(false);
  const [examError, setExamError] = useState('');
  const [examQuestion, setExamQuestion] = useState(1);
  const [language, setLanguage] = useState<'english'|'spanish'>('english');
  const [examScore, setExamScore] = useState<{correct:number;wrong:number;blank:number;annulled:number;total:number}|null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const yearDescription = useMemo(() => year < 2009
    ? 'As edições de 1998 a 2008 seguem o formato histórico, com prova de dia único.'
    : 'A partir de 2009, o exame passou a ser organizado em dois dias, com quatro áreas de conhecimento.',
  [year]);

  async function loadExamQuestions(paper: AnswerPaper, selectedLanguage: 'english'|'spanish') {
    setExamLoading(true); setExamError('');
    try {
      const lang = selectedLanguage === 'spanish' ? 'espanhol' : 'ingles';
      const languageParam = paper.day === 1 ? `&language=${lang}` : '';
      const response = await fetch(`/api/enem/questions?year=${paper.edition}${languageParam}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Não foi possível carregar o banco de questões do ENEM.');
      const payload = await response.json();
      const questions = (payload.questions || []) as EnemQuestion[];
      const first = paper.day === 1 ? 1 : 91;
      const last = paper.day === 1 ? 90 : 180;
      const indexed: Record<number,EnemQuestion> = {};
      questions.filter(q => q.index >= first && q.index <= last).forEach(q => { indexed[q.index] = q; });
      if (Object.keys(indexed).length < 85) throw new Error('O banco de questões retornou dados incompletos para este caderno. Tente novamente mais tarde.');
      setExamQuestions(indexed);
    } catch (error) {
      setExamError(error instanceof Error ? error.message : 'Erro ao carregar as questões.');
    } finally { setExamLoading(false); }
  }
  function startFullExam(paper: AnswerPaper) {
    setActivePaper(paper); setExamAnswers({}); setExamQuestions({});
    setExamQuestion(paper.day === 1 ? 1 : 91); setExamScore(null); setView('exam');
    window.scrollTo({top:0,behavior:'smooth'});
    void loadExamQuestions(paper, language);
  }
  function finishFullExam() { if (!activePaper) return; const key=answerKeyMap(activePaper,language); const start=activePaper.day===1?1:91; const end=activePaper.day===1?90:180; let correct=0,wrong=0,blank=0,annulled=0; for(let q=start;q<=end;q++){ const k=key[q]; if(k===null || k===undefined){annulled++;continue;} const a=examAnswers[q]; if(!a) blank++; else if(a===k) correct++; else wrong++; } setExamScore({correct,wrong,blank,annulled,total:end-start+1-annulled}); setView('exam-result'); }
  function startDemo() {
    setAnswer(null);
    setSubmitted(false);
    setView('practice');
  }
  function finishDemo() {
    if (answer === null) return;
    setSubmitted(true);
    setView('result');
  }
  function backToCatalog() {
    setView('catalog');
    setAnswer(null);
    setSubmitted(false);
  }

  const selectedPaper = importedPapers.find(item => item.edition === year && item.application === application && String(item.day) === day);

  return <section className="enem-shell">
    <button className="back" onClick={view === 'catalog' ? onBack : backToCatalog}><ArrowLeft size={17}/> {view === 'catalog' ? 'Voltar ao KisArena' : 'Voltar ao catálogo'}</button>
    {view === 'catalog' && <>
      <div className="enem-hero">
        <div className="enem-hero-icon"><GraduationCap size={36}/></div>
        <span className="eyebrow">KISARENA • ÁREA DE ESTUDOS</span>
        <h1>Simulados <em>ENEM</em></h1>
        <p>Prepare-se com provas organizadas por edição. Faça simulados, acompanhe seus resultados e revise os conteúdos sem sair do KisArena.</p>
        <div className="enem-stats">
          <div><b>1998–2026</b><span>Anos catalogáveis</span></div>
          <div><b>5 alternativas</b><span>Formato de resposta</span></div>
          <div><b>100% interno</b><span>Experiência KisArena</span></div>
        </div>
      </div>

      <div className="enem-section-head">
        <div><span className="eyebrow">ACERVO HISTÓRICO</span><h2>Escolha uma edição</h2><p>Selecione o ano e a aplicação para consultar a disponibilidade do simulado.</p></div>
        <span className="enem-source-tag"><CheckCircle2 size={14}/> Referência: INEP</span>
      </div>

      <div className="enem-filter-grid">
        <label>Ano da prova<select value={year} onChange={e => { setYear(Number(e.target.value)); setDay(Number(e.target.value) < 2009 ? '1' : '1'); }}>{
          years.map(y => <option value={y} key={y}>{y}</option>)
        }</select></label>
        <label>Aplicação<select value={application} onChange={e => setApplication(e.target.value)}><option value="regular">Regular</option><option value="ppl">PPL</option><option value="reaplicacao">Reaplicação</option></select></label>
        <label>Dia da prova<select value={day} onChange={e => setDay(e.target.value)}>{(year < 2009 ? ['1'] : ['1','2']).map(d => <option value={d} key={d}>{year < 2009 ? 'Dia único' : d + 'º dia'}</option>)}</select></label>
      </div>

      <article className="enem-edition-card">
        <div className="enem-edition-top"><div className="enem-year">{year}</div><div><span className="eyebrow">{examFormat(year)}</span><h3>ENEM {year}</h3><p>{application === 'regular' ? 'Aplicação regular' : application === 'ppl' ? 'Pessoas privadas de liberdade (PPL)' : 'Reaplicação'}</p></div><CalendarDays size={25}/></div>
        <p className="enem-year-description">{yearDescription}</p>
        {(() => {
          const paper = selectedPaper;
          if (!paper) return <><div className="enem-paper-row"><div><Layers3 size={18}/><span>{year < 2009 ? 'Prova de dia único' : day + 'º dia de aplicação'}</span></div><span className="enem-pending">Ainda não importado</span></div><p className="enem-rights-note">Esta edição está no catálogo de referência, mas ainda não tem caderno e gabarito importados e conferidos no KisArena. A demonstração abaixo usa uma questão autoral, não oficial.</p></>;
          const stats = paperStats(paper);
          return <><div className="enem-paper-row"><div><Layers3 size={18}/><span>{paper.day}º dia • Caderno {paper.booklet} • {paper.color}</span></div><span className="enem-loaded"><FileCheck2 size={13}/> Gabarito importado</span></div><div className="enem-paper-row"><div><BookOpen size={18}/><span>{stats.total} posições de resposta • {paper.sections.length} áreas</span></div><span className="enem-loaded">Questões no KisArena</span></div>{stats.annulled > 0 && <div className="enem-paper-row"><div><ShieldAlert size={18}/><span>{stats.annulled} questões anuladas</span></div><span className="enem-pending">Sem alternativa</span></div>}<p className="enem-rights-note">As questões são carregadas em formato próprio do KisArena, com enunciados, alternativas e imagens quando disponíveis. Responda às 90 questões e confira pelo gabarito oficial. A correção é por quantidade de acertos e não reproduz a nota TRI.</p></>;
        })()}
        {selectedPaper?.publicationStatus === 'answer_key_only' && <button className="primary full" onClick={() => startFullExam(selectedPaper)}><Play size={16}/> Iniciar simulado completo • 90 questões</button>}<button className="secondary" onClick={startDemo}><Play size={16}/> Experimentar questão autoral</button>
      </article>

      <div className="enem-section-head enem-practice-head"><div><span className="eyebrow">TREINO IMEDIATO</span><h2>Experimente uma questão</h2><p>Questão autoral de demonstração para testar o funcionamento das cinco alternativas.</p></div></div>
      <button className="enem-demo-card" onClick={startDemo}><div className="enem-demo-icon"><BookOpen size={24}/></div><div><b>Questão demonstrativa • Matemática</b><span>Uma pergunta, cinco alternativas e explicação comentada.</span></div><Play size={19}/></button>
      <p className="enem-footnote">O catálogo de edições é baseado na página oficial de Provas e Gabaritos do INEP. No momento, o acervo de questões integrado contempla a aplicação regular de 2025 (caderno azul). As demais edições aparecem no catálogo, mas serão liberadas quando seus bancos estiverem disponíveis e conferidos.</p>
    </>}

    {view === 'exam' && activePaper && <div className="enem-practice enem-full-exam">
      <div className="enem-practice-top"><span className="eyebrow">SIMULADO ENEM {activePaper.edition} • {activePaper.day}º DIA • CADERNO {activePaper.booklet} AZUL</span><span><Clock3 size={15}/> 90 questões</span></div>
      {activePaper.day===1 && <label className="enem-language">Língua estrangeira<select value={language} onChange={e=>{const next=e.target.value as 'english'|'spanish';setLanguage(next);void loadExamQuestions(activePaper,next);}}><option value="english">Inglês</option><option value="spanish">Espanhol</option></select></label>}
      {examLoading && <div className="enem-loading">Carregando as questões diretamente no KisArena…</div>}
      {examError && <div className="enem-error"><p>{examError}</p><button className="secondary" onClick={()=>void loadExamQuestions(activePaper,language)}>Tentar novamente</button></div>}
      <div className="enem-question-meta"><span>{activePaper.day===1 ? (examQuestion<=45?'Linguagens':'Ciências Humanas') : (examQuestion<=135?'Ciências da Natureza':'Matemática')}</span><span>Questão {examQuestion} de {activePaper.day===1?'90':'180'}</span></div>
      <div className="enem-answer-nav">{Array.from({length:90},(_,i)=>i+(activePaper.day===1?1:91)).map(q=><button key={q} className={(examQuestion===q?'current ':'')+(examAnswers[q]?'answered':'')} onClick={()=>setExamQuestion(q)}>{q}</button>)}</div>
      {examQuestions[examQuestion] ? <div className="enem-question-content">
        <h2>Questão {examQuestion}</h2>
        {examQuestions[examQuestion].context && <div className="enem-question-statement">{examQuestions[examQuestion].context}</div>}
        {examQuestions[examQuestion].files?.map((src,i)=><img className="enem-question-image" key={src+i} src={src} alt={`Imagem de apoio da questão ${examQuestion}`} loading="lazy" />)}
        {examQuestions[examQuestion].alternativesIntroduction && <p className="enem-alternatives-intro">{examQuestions[examQuestion].alternativesIntroduction}</p>}
      </div> : <h2>{examError ? 'Questão indisponível no momento' : 'Preparando questão…'}</h2>}
      <div className="enem-options">{(examQuestions[examQuestion]?.alternatives?.length ? examQuestions[examQuestion].alternatives : ['A','B','C','D','E'].map(letter=>({letter,text:null,file:null}))).map(option=><button key={option.letter} disabled={!examQuestions[examQuestion]} className={examAnswers[examQuestion]===option.letter?'selected':''} onClick={()=>setExamAnswers(prev=>({...prev,[examQuestion]:option.letter}))}><b>{option.letter}</b><span>{option.text || (option.file ? <img className="enem-option-image" src={option.file} alt={`Alternativa ${option.letter}`} /> : `Alternativa ${option.letter}`)}</span>{examAnswers[examQuestion]===option.letter && <CheckCircle2 size={18}/>}</button>)}</div>
      <div className="enem-exam-actions"><button className="secondary" disabled={examQuestion===(activePaper.day===1?1:91)} onClick={()=>setExamQuestion(q=>q-1)}>Anterior</button><button className="primary" disabled={examQuestion===(activePaper.day===1?90:180) || !examQuestions[examQuestion]} onClick={()=>setExamQuestion(q=>q+1)}>Próxima questão</button></div>
      <p className="enem-footnote">Questões e imagens são fornecidas pelo banco público ENEM API (projeto comunitário, licença GPL-2.0), exibidas diretamente no KisArena. Suas respostas ficam nesta sessão do navegador. Ao finalizar, o KisArena compara suas marcações com o gabarito oficial importado. Questões anuladas não contam como erro.</p>
      <button className="primary full" disabled={Object.keys(examQuestions).length < 85} onClick={finishFullExam}>Finalizar e corrigir simulado</button>
    </div>}
    {view === 'exam-result' && activePaper && examScore && <div className="enem-result">
      <div className="enem-result-icon"><Trophy size={34}/></div><span className="eyebrow">RESULTADO DO SIMULADO ENEM {activePaper.edition}</span><h2>Seu desempenho</h2>
      <div className="enem-score">{examScore.correct}/{examScore.total}<span>acertos válidos</span></div>
      <div className="enem-result-breakdown"><div><b>{examScore.correct}</b><span>Acertos</span></div><div><b>{examScore.wrong}</b><span>Erros</span></div><div><b>{examScore.blank}</b><span>Em branco</span></div><div><b>{examScore.annulled}</b><span>Anuladas</span></div></div>
      <p className="enem-footnote">Correção pelo gabarito oficial do caderno {activePaper.booklet} azul. O resultado é uma conferência simples de acertos; não representa a nota TRI oficial do ENEM.</p>
      <button className="primary" onClick={()=>startFullExam(activePaper)}><RotateCcw size={16}/> Refazer simulado</button><button className="secondary" onClick={backToCatalog}>Voltar ao catálogo</button>
    </div>}
    {view === 'practice' && <div className="enem-practice">
      <div className="enem-practice-top"><span className="eyebrow">QUESTÃO AUTORAL DE DEMONSTRAÇÃO</span><span><Clock3 size={15}/> Sem limite de tempo</span></div>
      <div className="enem-progress"><i style={{width:'100%'}}/></div>
      <div className="enem-question-meta"><span>{demoQuestion.area}</span><span>Questão 1 de 1</span></div>
      <h2>{demoQuestion.prompt}</h2>
      <div className="enem-options">{demoQuestion.options.map((option, index) => <button key={option} disabled={submitted} className={answer === index ? 'selected' : ''} onClick={() => setAnswer(index)}><b>{String.fromCharCode(65 + index)}</b><span>{option}</span>{answer === index && <CheckCircle2 size={18}/>}</button>)}</div>
      <button className="primary full" disabled={answer === null} onClick={finishDemo}>Confirmar resposta</button>
      <p className="enem-footnote">Esta questão foi criada para testar a interface. Não pertence a nenhuma edição oficial do ENEM.</p>
    </div>}

    {view === 'result' && <div className="enem-result">
      <div className="enem-result-icon">{answer === demoQuestion.answer ? <Trophy size={34}/> : <BookOpen size={34}/>}</div>
      <span className="eyebrow">RESULTADO DO TREINO</span>
      <h2>{answer === demoQuestion.answer ? 'Resposta correta!' : 'Vamos revisar?'}</h2>
      <div className="enem-score">{answer === demoQuestion.answer ? '1/1' : '0/1'}<span>acertos</span></div>
      <div className={'enem-feedback ' + (answer === demoQuestion.answer ? 'correct' : 'incorrect')}><b>Alternativa correta: C — {demoQuestion.options[demoQuestion.answer]}</b><p>{demoQuestion.explanation}</p></div>
      <button className="primary" onClick={startDemo}><RotateCcw size={16}/> Refazer questão</button>
      <button className="secondary" onClick={backToCatalog}>Voltar aos simulados</button>
    </div>}
  </section>;
}