import type { SubjectId, UserSettings } from '../types/exam';

/** 乙4試験の3科目メタ情報（配点・合格ライン基準） */
export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  examQuestionCount: number; // 本番35問中の配点問題数
  passLinePercent: number; // 合格基準（60%）
  passQuestionCount: number; // 本番で最低必要な正答数
  accentColor: string;
  description: string;
}

export const SUBJECT_ORDER: SubjectId[] = [
  'law',
  'physics_chemistry',
  'properties_extinguishing',
];

export const SUBJECT_META: Record<SubjectId, SubjectMeta> = {
  law: {
    id: 'law',
    name: '危険物に関する法令',
    shortName: '法令',
    examQuestionCount: 15,
    passLinePercent: 60,
    passQuestionCount: 9,
    accentColor: '#2563eb',
    description: '指定数量・製造所等の基準・免状・予防規程・定期点検など',
  },
  physics_chemistry: {
    id: 'physics_chemistry',
    name: '基礎的な物理学及び基礎的な化学',
    shortName: '物理・化学',
    examQuestionCount: 10,
    passLinePercent: 60,
    passQuestionCount: 6,
    accentColor: '#7c3aed',
    description: '燃焼理論・引火点と発火点・静電気・化学変化・計算問題など',
  },
  properties_extinguishing: {
    id: 'properties_extinguishing',
    name: '危険物の性質並びに火災予防及び消火の方法',
    shortName: '性質・消火',
    examQuestionCount: 10,
    passLinePercent: 60,
    passQuestionCount: 6,
    accentColor: '#ea580c',
    description: '第4類の品名と性状比較・貯蔵取扱・消火設備と消火剤など',
  },
};

/** 合格基準パーセンテージ（全科目共通 60%） */
export const PASS_THRESHOLD_PERCENT = 60;

/** 本番試験の制限時間（秒）：120分 = 7,200秒 */
export const MOCK_EXAM_DURATION_SECONDS = 120 * 60;

/** 本番試験の総問題数 */
export const MOCK_EXAM_TOTAL_QUESTIONS = 35;

/** localStorage の保存キー */
export const STORAGE_KEY = 'otsu4_exam_app_data_v1';

/** データスキーマのバージョン */
export const STORAGE_DATA_VERSION = 1;

/** ユーザー設定の初期値 */
export const DEFAULT_USER_SETTINGS: UserSettings = {
  examDate: '2027-02-20',
  theme: 'light',
  soundEnabled: true,
  dailyGoalCount: 15,
};

/** 選択肢の丸数字ラベル */
export const CHOICE_LABELS = ['1', '2', '3', '4', '5'] as const;
