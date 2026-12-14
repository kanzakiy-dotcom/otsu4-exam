import type { Question, QuestionSetMeta } from '../../types/exam';
import { year2026Questions } from './year_2026';
import { year2025Questions } from './year_2025';
import { mock01Questions } from './mock_01';

/**
 * 収録されている全問題セットのメタデータ配列
 * 将来的に year_2017〜year_2024 や mock_02〜mock_03 を追加する際は、
 * 各ファイルをインポートしてこの配列へ追記するだけで全画面・集計に自動反映されます。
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
    setId: 'mock-01',
    setLabel: '2027年予想模試 第1回',
    shortLabel: '予想模試①',
    year: 2027,
    sourceType: 'prediction',
    description: '2027年2月の本番試験に向けた厳選オリジナル予想問題35問セット',
    questions: mock01Questions,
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
