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
  const [view, setView] = useState<'catalog'|'practice'|'result'>('catalog');
  const [answer, setAnswer] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const yearDescription = useMemo(() => year < 2009
    ? 'As edições de 1998 a 2008 seguem o formato histórico, com prova de dia único.'
    : 'A partir de 2009, o exame passou a ser organizado em dois dias, com quatro áreas de conhecimento.',
  [year]);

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
          const paper = importedPapers.find(item => item.edition === year && item.application === application && String(item.day) === day);
          if (!paper) return <><div className="enem-paper-row"><div><Layers3 size={18}/><span>{year < 2009 ? 'Prova de dia único' : day + 'º dia de aplicação'}</span></div><span className="enem-pending">Ainda não importado</span></div><p className="enem-rights-note">Esta edição está no catálogo de referência, mas ainda não tem caderno e gabarito importados e conferidos no KisArena. A demonstração abaixo usa uma questão autoral, não oficial.</p></>;
          const stats = paperStats(paper);
          return <><div className="enem-paper-row"><div><Layers3 size={18}/><span>{paper.day}º dia • Caderno {paper.booklet} • {paper.color}</span></div><span className="enem-loaded"><FileCheck2 size={13}/> Gabarito importado</span></div><div className="enem-paper-row"><div><BookOpen size={18}/><span>{stats.total} posições de resposta • {paper.sections.length} áreas</span></div><span className="enem-pending">Somente gabarito</span></div>{stats.annulled > 0 && <div className="enem-paper-row"><div><ShieldAlert size={18}/><span>{stats.annulled} questões anuladas</span></div><span className="enem-pending">Sem alternativa</span></div>}<p className="enem-rights-note">O gabarito está estruturado para revisão editorial. Os enunciados, textos de apoio, alternativas e imagens ainda não foram incorporados. Por isso, este caderno ainda não pode ser iniciado como prova. O conteúdo oficial só será liberado após conferência e validação dos direitos de uso.</p></>;
        })()}
        <button className="secondary" onClick={startDemo}><Play size={16}/> Experimentar questão autoral</button>
      </article>

      <div className="enem-section-head enem-practice-head"><div><span className="eyebrow">TREINO IMEDIATO</span><h2>Experimente uma questão</h2><p>Questão autoral de demonstração para testar o funcionamento das cinco alternativas.</p></div></div>
      <button className="enem-demo-card" onClick={startDemo}><div className="enem-demo-icon"><BookOpen size={24}/></div><div><b>Questão demonstrativa • Matemática</b><span>Uma pergunta, cinco alternativas e explicação comentada.</span></div><Play size={19}/></button>
      <p className="enem-footnote">O catálogo de edições é baseado na página oficial de Provas e Gabaritos do INEP. A seleção de uma edição ainda não inicia uma prova oficial: os cadernos precisam ser importados e conferidos antes da publicação.</p>
    </>}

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