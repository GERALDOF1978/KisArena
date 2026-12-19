'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, CalendarDays, CheckCircle2, Clock3, GraduationCap, Play, RotateCcw, Trophy } from 'lucide-react';

type EnemAlternative = { letter: string; text: string | null; file: string | null; isCorrect?: boolean };
type EnemQuestion = {
  title: string;
  index: number;
  discipline: string | null;
  language: string | null;
  year: number;
  context: string | null;
  files: string[];
  correctAlternative: string | null;
  alternativesIntroduction: string | null;
  alternatives: EnemAlternative[];
};
type ExamScore = { correct: number; wrong: number; blank: number; annulled: number; total: number };
type DemoQuestion = { prompt: string; options: string[]; answer: number; explanation: string; area: string };

const years = Array.from({ length: 15 }, (_, index) => 2023 - index);
const demoQuestion: DemoQuestion = {
  area: 'Matemática',
  prompt: 'Uma loja oferece 20% de desconto em um produto que custa R$ 150,00. Qual é o preço do produto após o desconto?',
  options: ['R$ 110,00', 'R$ 115,00', 'R$ 120,00', 'R$ 125,00', 'R$ 130,00'],
  answer: 2,
  explanation: '20% de R$ 150,00 corresponde a R$ 30,00. Subtraindo o desconto, o preço final é R$ 120,00. Esta é uma questão autoral de demonstração.',
};
const disciplineNames: Record<string, string> = {
  'ciencias-humanas': 'Ciências Humanas',
  'ciencias-natureza': 'Ciências da Natureza',
  linguagens: 'Linguagens',
  matematica: 'Matemática',
};

export default function EnemStudy({ onBack }: { onBack: () => void }) {
  const [year, setYear] = useState(2023);
  const [day, setDay] = useState<'1' | '2'>('1');
  const [language, setLanguage] = useState<'ingles' | 'espanhol'>('ingles');
  const [view, setView] = useState<'catalog' | 'practice' | 'result' | 'exam' | 'exam-result'>('catalog');
  const [questions, setQuestions] = useState<EnemQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [current, setCurrent] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [score, setScore] = useState<ExamScore | null>(null);
  const [demoAnswer, setDemoAnswer] = useState<number | null>(null);

  const firstQuestion = day === '1' ? 1 : 91;
  const lastQuestion = day === '1' ? 90 : 180;
  const activeQuestions = useMemo(
    () => questions.filter(question => question.index >= firstQuestion && question.index <= lastQuestion),
    [questions, firstQuestion, lastQuestion],
  );
  const activeQuestion = activeQuestions.find(question => question.index === current);

  async function loadExam() {
    setLoading(true);
    setError('');
    setAnswers({});
    setScore(null);
    try {
      const languageParam = day === '1' ? `&language=${language}` : '';
      const response = await fetch(`/api/enem/questions?year=${year}${languageParam}`, { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Não foi possível carregar a prova.');
      const received = (payload.questions || []) as EnemQuestion[];
      // A API deve entregar o caderno completo. A escolha inglês/espanhol
      // é aplicada localmente às cinco questões de língua estrangeira.
      const unique = received.filter((question, index, all) => {
        const firstDayLanguageItem = question.index >= 1 && question.index <= 5 && Boolean(question.language);
        if (firstDayLanguageItem && question.language !== language) return false;
        if (question.index >= 1 && question.index <= 5 && !question.language) {
          return !all.some(item => item.index === question.index && Boolean(item.language));
        }
        if (question.index > 5 && question.language) return false;
        return all.findIndex(item => item.index === question.index && item.language === question.language) === index;
      });
      if (unique.filter(question => question.index >= firstQuestion && question.index <= lastQuestion).length < 80) {
        throw new Error('A prova retornou questões insuficientes para este dia.');
      }
      setQuestions(unique);
      setCurrent(firstQuestion);
      setView('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar as questões.');
    } finally {
      setLoading(false);
    }
  }

  function finishExam() {
    let correct = 0;
    let wrong = 0;
    let blank = 0;
    let annulled = 0;
    for (const question of activeQuestions) {
      if (!question.correctAlternative) annulled++;
      else if (!answers[question.index]) blank++;
      else if (answers[question.index] === question.correctAlternative) correct++;
      else wrong++;
    }
    setScore({ correct, wrong, blank, annulled, total: activeQuestions.length - annulled });
    setView('exam-result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function backToCatalog() {
    setView('catalog');
    setQuestions([]);
    setAnswers({});
    setError('');
    setScore(null);
    setDemoAnswer(null);
  }

  function startDemo() {
    setDemoAnswer(null);
    setView('practice');
  }

  return <section className="enem-shell">
    <button className="back" onClick={view === 'catalog' ? onBack : backToCatalog}><ArrowLeft size={17}/> {view === 'catalog' ? 'Voltar ao KisArena' : 'Voltar ao catálogo'}</button>

    {view === 'catalog' && <>
      <div className="enem-hero">
        <div className="enem-hero-icon"><GraduationCap size={36}/></div>
        <span className="eyebrow">KISARENA • ÁREA DE ESTUDOS</span>
        <h1>Simulados <em>ENEM</em></h1>
        <p>Resolva provas de edições anteriores com enunciados, imagens e alternativas diretamente no KisArena. Sem abrir PDF ou sair da plataforma.</p>
        <div className="enem-stats">
          <div><b>2009–2023</b><span>Acervo disponível</span></div>
          <div><b>180 questões</b><span>Por edição</span></div>
          <div><b>5 alternativas</b><span>De A até E</span></div>
        </div>
      </div>

      <div className="enem-section-head">
        <div><span className="eyebrow">ACERVO DE PROVAS</span><h2>Escolha uma edição</h2><p>Selecione o ano, o dia e o idioma da prova de Linguagens.</p></div>
        <span className="enem-source-tag"><CheckCircle2 size={14}/> Banco ENEM</span>
      </div>

      <div className="enem-filter-grid">
        <label>Ano da prova<select value={year} onChange={event => setYear(Number(event.target.value))}>
          {years.map(item => <option value={item} key={item}>{item}</option>)}
        </select></label>
        <label>Dia da prova<select value={day} onChange={event => setDay(event.target.value as '1' | '2')}>
          <option value="1">1º dia • Linguagens e Humanas</option><option value="2">2º dia • Natureza e Matemática</option>
        </select></label>
        {day === '1' ? <label>Idioma estrangeiro<select value={language} onChange={event => setLanguage(event.target.value as 'ingles' | 'espanhol')}>
          <option value="ingles">Inglês</option><option value="espanhol">Espanhol</option>
        </select></label> : <label>Áreas do conhecimento<input value="Natureza e Matemática" readOnly /></label>}
      </div>

      <article className="enem-edition-card">
        <div className="enem-edition-top"><div className="enem-year">{year}</div><div><span className="eyebrow">PROVA OFICIAL • APLICAÇÃO REGULAR</span><h3>ENEM {year}</h3><p>{day === '1' ? '1º dia • Linguagens e Ciências Humanas' : '2º dia • Ciências da Natureza e Matemática'}</p></div><CalendarDays size={25}/></div>
        <div className="enem-paper-row"><div><BookOpen size={18}/><span>{day === '1' ? 'Questões 1 a 90' : 'Questões 91 a 180'}</span></div><span className="enem-loaded">Disponível para estudo</span></div>
        <p className="enem-rights-note">As questões são obtidas do banco público ENEM API. O KisArena apresenta o texto, os arquivos de imagem, as cinco alternativas e a correção do próprio banco. O resultado é uma contagem de acertos, não uma nota TRI oficial.</p>
        <button className="primary full" disabled={loading} onClick={() => void loadExam()}><Play size={16}/>{loading ? 'Carregando questões…' : 'Iniciar simulado • 90 questões'}</button>
        {error && <div className="enem-error"><p>{error}</p><button className="secondary" onClick={() => void loadExam()}>Tentar novamente</button></div>}
      </article>

      <div className="enem-section-head enem-practice-head"><div><span className="eyebrow">TREINO IMEDIATO</span><h2>Experimente uma questão</h2><p>Teste a interface com uma questão autoral de demonstração.</p></div></div>
      <button className="enem-demo-card" onClick={startDemo}><div className="enem-demo-icon"><BookOpen size={24}/></div><div><b>Questão demonstrativa • Matemática</b><span>Uma pergunta, cinco alternativas e explicação comentada.</span></div><Play size={19}/></button>
      <p className="enem-footnote">Fonte: API ENEM (enem.dev), com questões de 2009 a 2023. Edições fora desse intervalo não são apresentadas como disponíveis.</p>
    </>}

    {view === 'exam' && <>
      <div className="enem-practice enem-full-exam">
        <div className="enem-practice-top"><span className="eyebrow">SIMULADO ENEM {year} • {day}º DIA</span><span><Clock3 size={15}/> 90 questões</span></div>
        <div className="enem-question-meta"><span>{disciplineNames[activeQuestion?.discipline || ''] || 'ENEM'}</span><span>Questão {current} de 180</span></div>
        <div className="enem-answer-nav">{activeQuestions.map(question => <button key={question.index} className={(current === question.index ? 'current ' : '') + (answers[question.index] ? 'answered' : '')} onClick={() => setCurrent(question.index)}>{question.index}</button>)}</div>
        {activeQuestion ? <div className="enem-question-content">
          <h2>{activeQuestion.title || `Questão ${activeQuestion.index}`}</h2>
          {activeQuestion.context && <div className="enem-question-statement">{activeQuestion.context}</div>}
          {activeQuestion.files?.map((src, index) => <img className="enem-question-image" key={src + index} src={src} alt={`Imagem de apoio da questão ${current}`} loading="lazy"/> )}
          {activeQuestion.alternativesIntroduction && <p className="enem-alternatives-intro">{activeQuestion.alternativesIntroduction}</p>}
        </div> : <div className="enem-loading">Carregando questão…</div>}
        <div className="enem-options">{(activeQuestion?.alternatives || []).map(option => <button key={option.letter} className={answers[current] === option.letter ? 'selected' : ''} onClick={() => setAnswers(previous => ({ ...previous, [current]: option.letter }))}><b>{option.letter}</b><span>{option.text}{option.file && <img className="enem-option-image" src={option.file} alt={`Imagem da alternativa ${option.letter}`} loading="lazy"/>}</span>{answers[current] === option.letter && <CheckCircle2 size={18}/>}</button>)}</div>
        <div className="enem-exam-actions"><button className="secondary" disabled={current === firstQuestion} onClick={() => setCurrent(value => value - 1)}>Anterior</button><button className="primary" disabled={current === lastQuestion} onClick={() => setCurrent(value => value + 1)}>Próxima questão</button></div>
        <p className="enem-footnote">Suas respostas ficam nesta sessão. Você pode navegar pelas questões antes de finalizar. A correção usa o gabarito associado a cada questão no banco ENEM API.</p>
        <button className="primary full" disabled={activeQuestions.length < 80} onClick={finishExam}>Finalizar e corrigir simulado</button>
      </div>
    </>}

    {view === 'exam-result' && score && <div className="enem-result">
      <div className="enem-result-icon"><Trophy size={34}/></div><span className="eyebrow">RESULTADO DO SIMULADO ENEM {year}</span><h2>Seu desempenho</h2>
      <div className="enem-score">{score.correct}/{score.total}<span>acertos válidos</span></div>
      <div className="enem-result-breakdown"><div><b>{score.correct}</b><span>Acertos</span></div><div><b>{score.wrong}</b><span>Erros</span></div><div><b>{score.blank}</b><span>Em branco</span></div><div><b>{score.annulled}</b><span>Anuladas</span></div></div>
      <p className="enem-footnote">Resultado calculado pelas respostas corretas informadas no banco. Não representa a nota TRI oficial do ENEM.</p>
      <button className="primary" onClick={() => void loadExam()}><RotateCcw size={16}/> Refazer simulado</button><button className="secondary" onClick={backToCatalog}>Voltar ao catálogo</button>
    </div>}

    {view === 'practice' && <div className="enem-practice">
      <div className="enem-practice-top"><span className="eyebrow">QUESTÃO AUTORAL DE DEMONSTRAÇÃO</span><span><Clock3 size={15}/> Sem limite de tempo</span></div>
      <div className="enem-progress"><i style={{ width: '100%' }}/></div>
      <div className="enem-question-meta"><span>{demoQuestion.area}</span><span>Questão 1 de 1</span></div>
      <h2>{demoQuestion.prompt}</h2>
      <div className="enem-options">{demoQuestion.options.map((option, index) => <button key={option} className={demoAnswer === index ? 'selected' : ''} onClick={() => setDemoAnswer(index)}><b>{String.fromCharCode(65 + index)}</b><span>{option}</span>{demoAnswer === index && <CheckCircle2 size={18}/>}</button>)}</div>
      <button className="primary full" disabled={demoAnswer === null} onClick={() => setView('result')}>Confirmar resposta</button>
      <p className="enem-footnote">Esta questão foi criada para testar a interface. Não pertence a uma edição oficial do ENEM.</p>
    </div>}

    {view === 'result' && <div className="enem-result">
      <div className="enem-result-icon">{demoAnswer === demoQuestion.answer ? <Trophy size={34}/> : <BookOpen size={34}/>}</div><span className="eyebrow">RESULTADO DO TREINO</span>
      <h2>{demoAnswer === demoQuestion.answer ? 'Resposta correta!' : 'Vamos revisar?'}</h2>
      <div className="enem-score">{demoAnswer === demoQuestion.answer ? '1/1' : '0/1'}<span>acertos</span></div>
      <div className={'enem-feedback ' + (demoAnswer === demoQuestion.answer ? 'correct' : 'incorrect')}><b>Alternativa correta: C — {demoQuestion.options[demoQuestion.answer]}</b><p>{demoQuestion.explanation}</p></div>
      <button className="primary" onClick={startDemo}><RotateCcw size={16}/> Refazer questão</button><button className="secondary" onClick={backToCatalog}>Voltar aos simulados</button>
    </div>}
  </section>;
}
