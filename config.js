/* ==========================================================================
   GYM RPG v7.0 — Configuração de Perfil: MIDINA
   Guarda este ficheiro como "config.js" no repositório GYM-RPG-Lov
   ========================================================================== */

window.PROFILE = {
  // Identidade e Tema
  theme: 'midina',
  subtitle: 'A Ascensão da Valquíria',
  defaultName: 'Midina',
  isMidina: true,
  partnerUrl: 'https://joaocarlosrochasoares-tech.github.io/GYM-RPG/',

  accentHex: '#38bdf8',
  accent2: '#0284c7',
  accentSoft: '#7dd3fc',
  accentRgb: '56, 189, 248',

  // Chaves de Armazenamento (100% compatíveis com os dados atuais da Midina)
  storageKey: 'gymrpg_midina_v1',
  imgKey: 'gymrpg-midina-img',
  draftKey: 'gymrpg-midina-draft',
  idbName: 'gymrpg-midina-media',
  duoKey: 'gymrpg-midina-duo-cfg',
  gCfgKey: 'gymrpg-midina-g-cfg',
  gTokKey: 'gymrpg-midina-gtok',
  gAccKey: 'gymrpg-midina-gacc',
  gBaseKey: 'gymrpg-midina-base',
  gLinkedPrefix: 'gymrpg-midina-linked-',
  backupSyncKey: 'gymrpg-midina-backup-sync',
  driveFile: 'gymrpg-midina.json',
  exportPrefix: 'treinos-midina',

  // Perfil Base e Regras de Força / Arena
  defaultProfile: { kg: 60, cm: 165, age: 28 },
  lifts: { sup: 'Supino', agach: 'Agachamento', dead: 'Deadlift', hip: 'Elev. Pélvica' },
  limits: { sup: 1.2, agach: 2.0, dead: 2.25, hip: 2.5 },
  maxRmReps: 12,
  hasProvas: false,
  specialCardioXP: false,

  // Multiplicadores da Arena (Cabo de Guerra — corrida mantém 7,5×; musculação passa de 4,5× para 3,6× a partir de 21/12/2026)
  get kmMult() {
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    return today >= '2026-12-21' ? 312.5 : 250;
  },
  get relBoost() {
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    return today >= '2026-12-21' ? 2.16 : 2.7;
  },
  tugBounds: [20, 80],

  // Missões da Semana
  missionForceDays: ['Dia1', 'Dia2', 'Dia3', 'Dia4', 'Dia5', 'Corrida Fim de Semana'],
  missionBonusDays: ['Dia5'],
  missionLabels: [
    '3 treinos na semana (Dia1–5 / Corrida)',
    '1 recorde pessoal',
    'Dia5 (Glúteo/Pernas) feito'
  ],

  // Plano de Treinos
  days: ['Dia1', 'Dia2', 'Dia3', 'Dia4', 'Dia5', 'Corrida Fim de Semana'],
  legacyDays: { 1: 'Dia1', 2: 'Dia2', 3: 'Dia3', 4: 'Dia4', 5: 'Dia5' },
  plans: {
    'Dia1': ['AGACHAMENTO', 'LEG PRESS', 'AFUNDOS', 'CADEIRA EXTENSORA', 'PANTURRILHA'],
    'Dia2': ['PULLDOWN', 'REMADA BAIXA', 'REMADA UNILAT.', 'ROSCA BICEP', 'ROSCA MARTELO'],
    'Dia3': ['DESENVOLVIMENTO', 'ELEVAÇÃO LATERAL', 'SUPINO', 'TRICEP', 'FLEXÃO'],
    'Dia4': ['DEADLIFT', 'SUPINO INCLINADO', 'CRUNCH ABDOMINAL', 'HIPEREXTENSÃO LOMBAR', 'CARDIO (20/30MIN)'],
    'Dia5': ['ELEVAÇÃO PÉLVICA', 'AGACHAMENTO SUMO', 'BÚLGAROS', 'CADEIRA ABDUTORA ABRIR', 'EXTENSÃO DE GLÚTEO'],
    'Corrida Fim de Semana': ['CORRIDA']
  },

  // Ranks e Fases do Avatar
  ranks: [
    [1, 'Iniciante Determinada'],
    [11, 'Amazonas de Ferro'],
    [21, 'Atleta em Ascensão'],
    [31, 'Guerreira Esculpida'],
    [41, 'Valquíria Robusta'],
    [51, 'Deusa do Foco'],
    [61, 'Titã de Elite'],
    [71, 'Imperatriz do Aço'],
    [81, 'Deusa da Força'],
    [91, 'Colosso Lendária']
  ],

  avatarBodyDiv: 6.5,
  avatarCover: true,
  avatarFilterBlue: true,
  videoTransform: 'scale(2.8) translateY(-0.46%)',

  avatarVideos: {
    1:  'media/f1_video.mp4',
    11: 'media/f2_video.mp4',
    21: 'media/f3_video.mp4',
    31: 'media/f4_video.mp4',
    41: 'media/f5_video.mp4',
    51: null,
    61: null,
    71: null,
    81: null,
    91: null
  },

  avatarStages: {
    1:  { frente: 'media/f1_frente.webp', costas: 'media/f1_costas.webp' },
    11: { frente: 'media/f2_frente.webp', costas: 'media/f2_costas.webp' },
    21: { frente: 'media/f3_frente.webp', costas: 'media/f3_costas.webp' },
    31: { frente: 'media/f4_frente.webp', costas: 'media/f4_costas.webp' },
    41: { frente: 'media/f5_frente.webp', costas: 'media/f5_costas.webp' },
    51: { frente: 'media/f6_frente.webp', costas: 'media/f6_costas.webp' },
    61: { frente: 'media/f7_frente.webp', costas: 'media/f7_costas.webp' },
    71: { frente: 'media/f8_frente.jpg',  costas: 'media/f8_costas.jpg' },
    81: { frente: 'media/f9_frente.jpg',  costas: 'media/f9_costas.jpg' },
    91: { frente: 'media/f10_frente.jpg', costas: 'media/f10_costas.jpg' }
  },

  // Coordenadas do Scanner Muscular (ajustadas à silhueta dela)
  muscleZones: {
    frente: [
      { id: 'ombros',     n: 'Ombros',        pts: [[82, 80, 10], [120, 80, 10]] },
      { id: 'peito',      n: 'Peito',         pts: [[89, 90, 13], [112, 90, 13]] },
      { id: 'biceps',     n: 'Bíceps',        pts: [[78, 104, 9], [123, 104, 9]] },
      { id: 'core',       n: 'Core / Abdómen', pts: [[100, 116, 15]] },
      { id: 'quadriceps', n: 'Quadríceps',    pts: [[85, 182, 18], [116, 182, 18]] }
    ],
    costas: [
      { id: 'ombros',  n: 'Ombros (Post.)',   pts: [[82, 91, 10], [119, 91, 10]] },
      { id: 'costas',  n: 'Costas / Dorsais', pts: [[89, 103, 13], [112, 103, 13]] },
      { id: 'triceps', n: 'Tríceps',          pts: [[77, 108, 9], [123, 108, 9]] },
      { id: 'lombar',  n: 'Lombar',           pts: [[100, 122, 14]] },
      { id: 'gluteos', n: 'Glúteos',          pts: [[86, 152, 16], [114, 152, 16]] },
      { id: 'isquios', n: 'Isquiotibiais',    pts: [[84, 190, 17], [116, 190, 17]] },
      { id: 'gemeos',  n: 'Gémeos',           pts: [[84, 238, 13], [116, 238, 13]] }
    ]
  },

  // Conquistas
  achievements: {
    liftThresholds: [20, 35, 50, 65, 85, 110, 140],
    liftRanks: ['Iniciada', 'Aprendiz', 'Guerreira', 'Valquíria', 'Titã', 'Imperatriz', 'Deusa do Ferro'],
    volTiers: [
      [5, '5 Toneladas'],
      [25, '25 Toneladas'],
      [50, '50 Toneladas'],
      [100, 'Centena de Ferro'],
      [250, '250 Toneladas'],
      [500, 'Liga de Ferro'],
      [1e3, 'Mil Toneladas']
    ],
    secrets: [
      ['Trio de Aço', 'Supino + Agachamento + Deadlift somam 200 kg de 1RM', s => s.b.sup + s.b.agach + s.b.dead >= 200],
      ['Totalista de Elite', 'Os 3 grandes somam 300 kg de 1RM', s => s.b.sup + s.b.agach + s.b.dead >= 300],
      ['Rainha do Glúteo', 'Elevação Pélvica de 1,5× o peso corporal', s => typeof D !== 'undefined' && D.p.kg && s.b.hip >= 1.5 * D.p.kg],
      ['Agachamento 1,5×', 'Agachamento de 1,5× o peso corporal', s => typeof D !== 'undefined' && D.p.kg && s.b.agach >= 1.5 * D.p.kg],
      ['Deadlift 1,8×', 'Deadlift de 1,8× o peso corporal', s => typeof D !== 'undefined' && D.p.kg && s.b.dead >= 1.8 * D.p.kg],
      ['Sessão Titânica', '5 toneladas numa só sessão', s => s.mv >= 5e3],
      ['Semana Completa', 'Os 5 dias de treino feitos na mesma semana', s => s.full],
      ['Maratona de Ferro', '25 séries numa só sessão', s => s.ms >= 25]
    ]
  }
};
