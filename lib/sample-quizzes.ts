import type { Quiz } from '@/types';

export const sampleQuizzes: Quiz[] = [
  {
    id: 'modelo-conhecimentos-gerais',
    title: 'Conhecimentos gerais',
    category: 'Conhecimentos Gerais',
    description: 'Um desafio divertido com perguntas de cultura geral.',
    questions: [
      { id: 'cg-1', text: 'Qual é o maior planeta do Sistema Solar?', options: ['Terra', 'Júpiter', 'Marte', 'Vênus'], correctIndex: 1, seconds: 20 },
      { id: 'cg-2', text: 'Quantos lados tem um hexágono?', options: ['Cinco', 'Seis', 'Sete', 'Oito'], correctIndex: 1, seconds: 20 },
      { id: 'cg-3', text: 'Qual é o idioma oficial do Brasil?', options: ['Espanhol', 'Inglês', 'Português', 'Francês'], correctIndex: 2, seconds: 20 },
      { id: 'cg-4', text: 'Qual destes animais é um mamífero?', options: ['Tubarão', 'Sapo', 'Golfinho', 'Tartaruga'], correctIndex: 2, seconds: 20 },
      { id: 'cg-5', text: 'Quantos minutos há em duas horas?', options: ['60', '90', '100', '120'], correctIndex: 3, seconds: 20 }
    ]
  },
  {
    id: 'modelo-ciencias-natureza',
    title: 'Ciências e natureza',
    category: 'Ciências',
    description: 'Perguntas sobre corpo humano, meio ambiente e ciência.',
    questions: [
      { id: 'cn-1', text: 'Qual órgão bombeia o sangue pelo corpo?', options: ['Pulmão', 'Coração', 'Estômago', 'Rim'], correctIndex: 1, seconds: 20 },
      { id: 'cn-2', text: 'Qual gás as plantas absorvem na fotossíntese?', options: ['Oxigênio', 'Hidrogênio', 'Gás carbônico', 'Hélio'], correctIndex: 2, seconds: 20 },
      { id: 'cn-3', text: 'Em que estado a água fica quando congela?', options: ['Gasoso', 'Líquido', 'Sólido', 'Plasma'], correctIndex: 2, seconds: 20 },
      { id: 'cn-4', text: 'Qual é a estrela mais próxima da Terra?', options: ['Sirius', 'Sol', 'Vega', 'Lua'], correctIndex: 1, seconds: 20 },
      { id: 'cn-5', text: 'Quantos sentidos tradicionalmente reconhecemos?', options: ['Três', 'Quatro', 'Cinco', 'Seis'], correctIndex: 2, seconds: 20 }
    ]
  },
  {
    id: 'modelo-brasil-historia-geografia',
    title: 'Brasil: história e geografia',
    category: 'História',
    description: 'Teste seus conhecimentos sobre o nosso país.',
    questions: [
      { id: 'br-1', text: 'Qual é a capital do Brasil?', options: ['Rio de Janeiro', 'São Paulo', 'Brasília', 'Salvador'], correctIndex: 2, seconds: 20 },
      { id: 'br-2', text: 'Quantas regiões oficiais o Brasil possui?', options: ['Quatro', 'Cinco', 'Seis', 'Sete'], correctIndex: 1, seconds: 20 },
      { id: 'br-3', text: 'Qual é o maior estado brasileiro em área?', options: ['Pará', 'Minas Gerais', 'Amazonas', 'Bahia'], correctIndex: 2, seconds: 20 },
      { id: 'br-4', text: 'Em que ano ocorreu a Independência do Brasil?', options: ['1500', '1789', '1822', '1889'], correctIndex: 2, seconds: 20 },
      { id: 'br-5', text: 'Qual bioma ocupa grande parte do Centro-Oeste brasileiro?', options: ['Pampa', 'Pantanal', 'Caatinga', 'Cerrado'], correctIndex: 3, seconds: 20 }
    ]
  }
];
