/**
 * 乙種第4類危険物取扱者 試験対策アプリ 共通型定義
 * 全ワーカー・全モジュールはこの型定義に厳密準拠する。
 */

/** 乙4試験の3科目ID */
export type SubjectId = 'law' | 'physics_chemistry' | 'properties_extinguishing';

/** 問題データの出典種別 */
export type QuestionSourceType = 'past_trend' | 'official_sample' | 'prediction';

/** 乙4 5肢択一問題スキーマ（ANTIGRAVITY.md 準拠） */
export interface Question {
  id: string; // 例: "2026-law-01", "mock01-pc-03"
  setId: string; // 例: "year-2026", "year-2025", "mock-01"
  setLabel: string; // 例: "2026年度 傾向再現模試", "予想模試 第1回"
  year: number; // 例: 2026（予想問題は2027）
  sourceType: QuestionSourceType;
  subject: SubjectId;
  subCategory: string; // 細分類ジャンル（例: "指定数量・倍数", "製造所等の基準", "燃焼理論", "特殊引火物・第1石油類" など）
  questionNumber: number; // セット内通し番号 1〜35
  questionText: string; // 問題文
  choices: [string, string, string, string, string]; // 5肢択一
  correctIndex: 0 | 1 | 2 | 3 | 4;
  explanation: string; // 全体の要点解説
  choiceExplanations: [string, string, string, string, string]; // 各選択肢がなぜ正/誤かの丁寧な解説
  difficulty: 1 | 2 | 3; // 1:基礎 2:標準 3:応用
  tags: string[]; // 検索・復習用タグ（例: ["計算問題", "法改正", "頻出"]）
}

/** 問題セット（年度別・予想模試別）のメタデータ */
export interface QuestionSetMeta {
  setId: string;
  setLabel: string;
  shortLabel: string;
  year: number;
  sourceType: QuestionSourceType;
  description: string;
  questions: Question[];
}

// ============================================================
// 要点まとめ資料（Study Guide）用スキーマ
// ============================================================

/** ① 第4類品名・性状比較表の1行 */
export interface Class4SubstanceRow {
  id: string;
  categoryName: string; // 品名区分（例: "特殊引火物", "第1石油類（非水溶性）"）
  designatedQuantity: string; // 指定数量（例: "50 L", "200 L"）
  flashPointRange: string; // 引火点基準（例: "-20℃以下（沸点40℃以下）"）
  ignitionPointRange: string; // 発火点目安（例: "100℃以下（二硫化炭素 約90℃）"）
  waterSolubility: string; // 水溶性（例: "非水溶性（一部水溶性あり）"）
  specificGravity: string; // 液比重の傾向（例: "1より小（二硫化炭素は1.26）"）
  vaporDensity: string; // 蒸気比重の傾向（例: "1より大（空気より重い）"）
  examples: string[]; // 代表物質（例: ["ジエチルエーテル", "二硫化炭素", "アセトアルデヒド"]）
  keyPoints: string; // 試験で狙われる重要ポイント・注意点
}

/** 消火剤の適応度記号 */
export type ExtinguisherSuitability = '◎' | '○' | '△' | '×';

/** ② 消火設備・消火剤適合表の1行 */
export interface ExtinguisherRow {
  id: string;
  name: string; // 消火設備・消火剤名（例: "泡消火設備（耐アルコール泡）"）
  category: string; // 種別（例: "第3種・第5種（泡）"）
  class4NonWaterSoluble: ExtinguisherSuitability; // 第4類・非水溶性への適応
  class4WaterSoluble: ExtinguisherSuitability; // 第4類・水溶性への適応
  electricFire: ExtinguisherSuitability; // 電気火災への適応
  mechanism: string; // 主な消火作用（窒息・冷却・負触媒など）
  notes: string; // ひっかけポイント・補足
}

/** ③ 計算問題の解き方ガイドの1項目 */
export interface CalculationGuideItem {
  id: string;
  title: string; // 例: "指定数量の倍数計算"
  subject: SubjectId;
  frequency: '最頻出' | '頻出' | '標準';
  formula: string; // 基本公式
  formulaNote?: string; // 単位や前提条件の補足
  steps: string[]; // 解法ステップ
  exampleProblem: string; // 例題文
  exampleSolution: string[]; // 例題の途中式・解説ステップ
  exampleAnswer: string; // 例題の最終解答
  pitfalls: string[]; // よくある計算ミス・ひっかけ注意点
}

/** ④ 最新法令・法改正ポイントの1項目 */
export interface LawTopicItem {
  id: string;
  title: string;
  badge?: string; // 例: "最新改正", "超頻出", "数値暗記"
  summary: string; // 概要・結論
  details: string[]; // 重要ポイント箇条書き
  examTip: string; // 試験での出題パターン・狙われどころ
}

/** ⑤ 語呂合わせチートシートの1項目 */
export interface MnemonicItem {
  id: string;
  category: string; // 例: "第4類品名・指定数量", "特殊引火物", "保安距離"
  target: string; // 暗記対象
  phrase: string; // 語呂合わせ本体
  breakdown: string; // 語呂の対応解説
  note?: string; // 補足メモ
}

/** 要点まとめ資料の全体データ構造 */
export interface StudyGuideData {
  updatedAt: string; // 例: "2026-12"
  substances: Class4SubstanceRow[];
  extinguishers: ExtinguisherRow[];
  calculations: CalculationGuideItem[];
  lawTopics: LawTopicItem[];
  mnemonics: MnemonicItem[];
}

// ============================================================
// 学習履歴・模試結果・ユーザー設定用スキーマ
// ============================================================

/** 演習モード種別 */
export type StudyMode = 'drill' | 'mock' | 'weakness';

/** 1問ごとの解答履歴 */
export interface AnswerRecord {
  id: string;
  questionId: string;
  setId: string;
  subject: SubjectId;
  subCategory: string;
  selectedIndex: 0 | 1 | 2 | 3 | 4;
  isCorrect: boolean;
  mode: StudyMode;
  answeredAt: string; // ISO 8601
}

/** 模擬試験の科目別スコア */
export interface MockExamSubjectScore {
  subject: SubjectId;
  correctCount: number;
  totalCount: number;
  accuracy: number; // 0〜100（小数点第1位まで）
  passed: boolean; // 60%以上であれば true
}

/** 模擬試験の各問解答詳細 */
export interface MockExamAnswerDetail {
  questionId: string;
  selectedIndex: 0 | 1 | 2 | 3 | 4 | null; // 未解答は null
  isCorrect: boolean;
}

/** 本番模擬試験（35問）1回分の結果 */
export interface MockExamResult {
  id: string;
  setId: string; // 例: "year-2026" または "random-35"
  setLabel: string;
  takenAt: string; // ISO 8601
  durationSeconds: number; // 経過秒数
  totalCorrect: number;
  totalQuestions: number;
  overallAccuracy: number; // 0〜100
  subjectScores: Record<SubjectId, MockExamSubjectScore>;
  passed: boolean; // 全3科目すべて60%以上のみ true
  answers: MockExamAnswerDetail[];
}

/** ユーザー設定 */
export interface UserSettings {
  examDate: string; // YYYY-MM-DD（初期値: "2027-02-20"）
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  dailyGoalCount: number; // 1日の目標演習数（初期値: 15）
}

/** localStorage 永続化・JSONバックアップ用データ全体 */
export interface StoredAppData {
  version: number;
  exportedAt?: string;
  settings: UserSettings;
  answerRecords: AnswerRecord[];
  mockExamResults: MockExamResult[];
  bookmarks: string[];
}

/** アプリ内メイン画面ナビゲーションタブ */
export type AppView = 'home' | 'drill' | 'mock' | 'weakness' | 'analytics' | 'guide' | 'settings';
