import type { Question, QuestionSetMeta } from '../../types/exam';
import { year2026Questions } from './year_2026';
import { year2025Questions } from './year_2025';
import { year2024Questions } from './year_2024';
import { year2023Questions } from './year_2023';
import { year2022Questions } from './year_2022';
import { year2021Questions } from './year_2021';
import { year2020Questions } from './year_2020';
import { year2019Questions } from './year_2019';
import { year2018Questions } from './year_2018';
import { year2017Questions } from './year_2017';
import { mock01Questions } from './mock_01';
import { mock02Questions } from './mock_02';
import { mock03Questions } from './mock_03';

/**
 * 収録されている全問題セットのメタデータ配列（過去10年分＋予想模試3回＝計13セット・455問）
 */
export const QUESTION_SETS: QuestionSetMeta[] = [
  {
    setId: 'year-2026',
    setLabel: '2026年度 傾向再現（公式例題反映）',
    shortLabel: '2026年度',
    year: 2026,
    sourceType: 'past_trend',
    description: '最新の法改正および公式例題・直近出題傾向を反映した35問セット',
    questions: year2026Questions,
  },
  {
    setId: 'year-2025',
    setLabel: '2025年度 傾向再現',
    shortLabel: '2025年度',
    year: 2025,
    sourceType: 'past_trend',
    description: '2025年度の出題構成と頻出論点をバランス良く再現した35問セット',
    questions: year2025Questions,
  },
  {
    setId: 'year-2024',
    setLabel: '2024年度 傾向再現',
    shortLabel: '2024年度',
    year: 2024,
    sourceType: 'past_trend',
    description: 'セルフ監視緩和・EV設備・保安監督者・比熱潜熱・特殊引火物比較を重視した35問セット',
    questions: year2024Questions,
  },
  {
    setId: 'year-2023',
    setLabel: '2023年度 傾向再現',
    shortLabel: '2023年度',
    year: 2023,
    sourceType: 'past_trend',
    description: 'リチウムイオン蓄電池特例・タンク構造・静電気対策・水溶性液体消火を網羅した35問セット',
    questions: year2023Questions,
  },
  {
    setId: 'year-2022',
    setLabel: '2022年度 傾向再現',
    shortLabel: '2022年度',
    year: 2022,
    sourceType: 'past_trend',
    description: '許可/承認/届出・気体計算・酸化還元/イオン化傾向・第2石油類と比重1超物質の35問セット',
    questions: year2022Questions,
  },
  {
    setId: 'year-2021',
    setLabel: '2021年度 傾向再現',
    shortLabel: '2021年度',
    year: 2021,
    sourceType: 'past_trend',
    description: '免状/保安講習・定期点検/予防規程・燃焼4形態・有機化学・動植物油類の35問セット',
    questions: year2021Questions,
  },
  {
    setId: 'year-2020',
    setLabel: '2020年度 傾向再現',
    shortLabel: '2020年度',
    year: 2020,
    sourceType: 'past_trend',
    description: '携行缶販売規制・運搬/移送基準・消火設備所要単位・酸塩基/金属腐食の35問セット',
    questions: year2020Questions,
  },
  {
    setId: 'year-2019',
    setLabel: '2019年度 傾向再現',
    shortLabel: '2019年度',
    year: 2019,
    sourceType: 'past_trend',
    description: '製造所等12区分・給油取扱所・保安3役職・熱伝導/膨張・第1石油類詳細比較の35問セット',
    questions: year2019Questions,
  },
  {
    setId: 'year-2018',
    setLabel: '2018年度 傾向再現',
    shortLabel: '2018年度',
    year: 2018,
    sourceType: 'past_trend',
    description: '完成検査前検査・行政命令比較・貯蔵基準・同素体・二硫化炭素/エーテルの35問セット',
    questions: year2018Questions,
  },
  {
    setId: 'year-2017',
    setLabel: '2017年度 傾向再現',
    shortLabel: '2017年度',
    year: 2017,
    sourceType: 'past_trend',
    description: '危険物定義・甲乙丙権限・標識/掲示板・霧状強化液・常温固化物質の基礎徹底35問セット',
    questions: year2017Questions,
  },
  {
    setId: 'mock-01',
    setLabel: '2027年予想模試 第1回',
    shortLabel: '予想模試①',
    year: 2027,
    sourceType: 'prediction',
    description: '2027年2月の本番試験に向けた最新法改正＆頻出論点の厳選予想模試（第1回・35問）',
    questions: mock01Questions,
  },
  {
    setId: 'mock-02',
    setLabel: '2027年予想模試 第2回',
    shortLabel: '予想模試②',
    year: 2027,
    sourceType: 'prediction',
    description: '受験者が落としやすい鉄板ひっかけ＆実戦応用に特化した予想模試（第2回・35問）',
    questions: mock02Questions,
  },
  {
    setId: 'mock-03',
    setLabel: '2027年予想模試 第3回',
    shortLabel: '予想模試③',
    year: 2027,
    sourceType: 'prediction',
    description: '全19標準ジャンル・計算5パターン・最新法改正を網羅した直前総仕上げファイナル模試（35問）',
    questions: mock03Questions,
  },
];

/** 全セットを統合した問題一覧 */
export const ALL_QUESTIONS: Question[] = QUESTION_SETS.flatMap((set) => set.questions);

/** 問題IDから高速検索するためのマップ */
export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q]),
);

/** セットIDから問題セットを取得 */
export function getQuestionSetById(setId: string): QuestionSetMeta | undefined {
  return QUESTION_SETS.find((set) => set.setId === setId);
}

/** セットIDから問題配列を取得 */
export function getQuestionsBySetId(setId: string): Question[] {
  return getQuestionSetById(setId)?.questions ?? [];
}

/** 登録されている全細分類ジャンル一覧（重複排除・ソート済み） */
export function getAllSubCategories(): string[] {
  return Array.from(new Set(ALL_QUESTIONS.map((q) => q.subCategory))).sort((a, b) =>
    a.localeCompare(b, 'ja'),
  );
}

/** 登録されている全タグ一覧（出現回数順） */
export function getAllTags(): string[] {
  const counts = new Map<string, number>();
  for (const q of ALL_QUESTIONS) {
    for (const tag of q.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'))
    .map(([tag]) => tag);
}
