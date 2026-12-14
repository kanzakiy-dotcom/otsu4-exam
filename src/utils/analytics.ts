import {
  PASS_THRESHOLD_PERCENT,
  SUBJECT_META,
  SUBJECT_ORDER,
} from '../constants/exam';
import type {
  AnswerRecord,
  MockExamAnswerDetail,
  MockExamResult,
  MockExamSubjectScore,
  Question,
  QuestionSetMeta,
  SubjectId,
} from '../types/exam';

/** ローカル日付を YYYY-MM-DD 形式へ変換 */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** ISO文字列からローカル日付キー（YYYY-MM-DD）を取得 */
export function isoToLocalDateKey(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return toLocalDateKey(date);
}

/** 0〜100%を小数点第1位で丸めて算出 */
export function calcPercent(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 1000) / 10;
}

/**
 * 試験日までの残り日数を計算（当日は 0、過去は負の値）
 */
export function calculateDaysUntilExam(examDateStr: string, baseDate: Date = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDateStr);
  if (!match) return 0;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const today = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/** 問題ごとの学習統計 */
export interface QuestionPerformance {
  questionId: string;
  attempts: number;
  correctCount: number;
  accuracy: number;
  lastIsCorrect: boolean;
  lastAnsweredAt: string;
}

/**
 * 問題IDごとの解答履歴サマリーマップを構築
 */
export function buildQuestionPerformanceMap(
  answerRecords: AnswerRecord[],
): Record<string, QuestionPerformance> {
  const map: Record<string, QuestionPerformance> = {};

  // 時系列順に並べて最新状態を正確に反映
  const sorted = [...answerRecords].sort((a, b) => a.answeredAt.localeCompare(b.answeredAt));

  for (const rec of sorted) {
    const existing = map[rec.questionId];
    if (!existing) {
      map[rec.questionId] = {
        questionId: rec.questionId,
        attempts: 1,
        correctCount: rec.isCorrect ? 1 : 0,
        accuracy: rec.isCorrect ? 100 : 0,
        lastIsCorrect: rec.isCorrect,
        lastAnsweredAt: rec.answeredAt,
      };
    } else {
      existing.attempts += 1;
      if (rec.isCorrect) existing.correctCount += 1;
      existing.accuracy = calcPercent(existing.correctCount, existing.attempts);
      existing.lastIsCorrect = rec.isCorrect;
      existing.lastAnsweredAt = rec.answeredAt;
    }
  }

  return map;
}

/**
 * 弱点問題を抽出する
 * 定義：少なくとも1回解答しており、「直近の解答が不正解」または「累計正答率が60%未満」の問題
 */
export function getWeakQuestions(
  questions: Question[],
  answerRecords: AnswerRecord[],
): Question[] {
  const perfMap = buildQuestionPerformanceMap(answerRecords);
  return questions
    .filter((q) => {
      const perf = perfMap[q.id];
      if (!perf) return false;
      return !perf.lastIsCorrect || perf.accuracy < PASS_THRESHOLD_PERCENT;
    })
    .sort((a, b) => {
      const pa = perfMap[a.id];
      const pb = perfMap[b.id];
      // 正答率が低い順、同率なら直近で間違えた問題を優先
      if (pa.accuracy !== pb.accuracy) return pa.accuracy - pb.accuracy;
      if (pa.lastIsCorrect !== pb.lastIsCorrect) return pa.lastIsCorrect ? 1 : -1;
      return b.year - a.year;
    });
}

/** 科目別の集計統計 */
export interface SubjectStat {
  subject: SubjectId;
  totalQuestions: number; // 収録問題数
  attemptedUniqueQuestions: number; // 1回以上解いたユニーク問題数
  totalAttempts: number; // 累計解答回数
  correctAttempts: number; // 累計正答回数
  latestCorrectUnique: number; // 最新解答が正解のユニーク問題数
  latestAccuracy: number; // 最新状態ベース正答率（0〜100）
  cumulativeAccuracy: number; // 累計正答率（0〜100）
  meetsPassLine: boolean; // 1問以上解いており最新正答率60%以上
}

/**
 * 3科目ごとの進捗・正答率・合格ライン60%達成状況を算出
 */
export function calculateSubjectStats(
  questions: Question[],
  answerRecords: AnswerRecord[],
): Record<SubjectId, SubjectStat> {
  const perfMap = buildQuestionPerformanceMap(answerRecords);
  const result = {} as Record<SubjectId, SubjectStat>;

  for (const subject of SUBJECT_ORDER) {
    const subjectQuestions = questions.filter((q) => q.subject === subject);
    const subjectRecords = answerRecords.filter((r) => r.subject === subject);

    let attemptedUnique = 0;
    let latestCorrectUnique = 0;
    for (const q of subjectQuestions) {
      const perf = perfMap[q.id];
      if (perf) {
        attemptedUnique += 1;
        if (perf.lastIsCorrect) latestCorrectUnique += 1;
      }
    }

    const totalAttempts = subjectRecords.length;
    const correctAttempts = subjectRecords.filter((r) => r.isCorrect).length;
    const latestAccuracy = calcPercent(latestCorrectUnique, attemptedUnique);
    const cumulativeAccuracy = calcPercent(correctAttempts, totalAttempts);

    result[subject] = {
      subject,
      totalQuestions: subjectQuestions.length,
      attemptedUniqueQuestions: attemptedUnique,
      totalAttempts,
      correctAttempts,
      latestCorrectUnique,
      latestAccuracy,
      cumulativeAccuracy,
      meetsPassLine: attemptedUnique > 0 && latestAccuracy >= PASS_THRESHOLD_PERCENT,
    };
  }

  return result;
}

/** 細分類ジャンル（subCategory）別の集計統計 */
export interface SubCategoryStat {
  subject: SubjectId;
  subCategory: string;
  totalQuestions: number;
  attemptedUniqueQuestions: number;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number; // 最新状態ベース（解答済みが0なら0）
  cumulativeAccuracy: number;
  meetsPassLine: boolean;
}

/**
 * 科目×細分類ジャンル別の集計を算出
 */
export function calculateSubCategoryStats(
  questions: Question[],
  answerRecords: AnswerRecord[],
): SubCategoryStat[] {
  const perfMap = buildQuestionPerformanceMap(answerRecords);
  const groups = new Map<string, { subject: SubjectId; subCategory: string; questions: Question[] }>();

  for (const q of questions) {
    const key = `${q.subject}::${q.subCategory}`;
    const existing = groups.get(key);
    if (existing) {
      existing.questions.push(q);
    } else {
      groups.set(key, { subject: q.subject, subCategory: q.subCategory, questions: [q] });
    }
  }

  const stats: SubCategoryStat[] = [];

  for (const group of groups.values()) {
    const questionIds = new Set(group.questions.map((q) => q.id));
    const records = answerRecords.filter((r) => questionIds.has(r.questionId));

    let attemptedUnique = 0;
    let latestCorrectUnique = 0;
    for (const q of group.questions) {
      const perf = perfMap[q.id];
      if (perf) {
        attemptedUnique += 1;
        if (perf.lastIsCorrect) latestCorrectUnique += 1;
      }
    }

    const totalAttempts = records.length;
    const correctAttempts = records.filter((r) => r.isCorrect).length;
    const accuracy = calcPercent(latestCorrectUnique, attemptedUnique);

    stats.push({
      subject: group.subject,
      subCategory: group.subCategory,
      totalQuestions: group.questions.length,
      attemptedUniqueQuestions: attemptedUnique,
      totalAttempts,
      correctAttempts,
      accuracy,
      cumulativeAccuracy: calcPercent(correctAttempts, totalAttempts),
      meetsPassLine: attemptedUnique > 0 && accuracy >= PASS_THRESHOLD_PERCENT,
    });
  }

  return stats;
}

/** 年代別・セット別の集計統計 */
export interface SetStat {
  setId: string;
  setLabel: string;
  shortLabel: string;
  year: number;
  sourceType: QuestionSetMeta['sourceType'];
  totalQuestions: number;
  attemptedUniqueQuestions: number;
  progressPercent: number;
  latestAccuracy: number;
  mockAttempts: number;
  bestMockAccuracy: number | null;
  passedMockCount: number;
}

/**
 * 年度・予想模試セットごとの進捗・正答率・模試成績を算出
 */
export function calculateSetStats(
  questionSets: QuestionSetMeta[],
  answerRecords: AnswerRecord[],
  mockExamResults: MockExamResult[],
): SetStat[] {
  const perfMap = buildQuestionPerformanceMap(answerRecords);

  return questionSets.map((set) => {
    let attemptedUnique = 0;
    let latestCorrectUnique = 0;

    for (const q of set.questions) {
      const perf = perfMap[q.id];
      if (perf) {
        attemptedUnique += 1;
        if (perf.lastIsCorrect) latestCorrectUnique += 1;
      }
    }

    const setMocks = mockExamResults.filter((m) => m.setId === set.setId);
    const bestMockAccuracy =
      setMocks.length > 0 ? Math.max(...setMocks.map((m) => m.overallAccuracy)) : null;
    const passedMockCount = setMocks.filter((m) => m.passed).length;

    return {
      setId: set.setId,
      setLabel: set.setLabel,
      shortLabel: set.shortLabel,
      year: set.year,
      sourceType: set.sourceType,
      totalQuestions: set.questions.length,
      attemptedUniqueQuestions: attemptedUnique,
      progressPercent: calcPercent(attemptedUnique, set.questions.length),
      latestAccuracy: calcPercent(latestCorrectUnique, attemptedUnique),
      mockAttempts: setMocks.length,
      bestMockAccuracy,
      passedMockCount,
    };
  });
}

/**
 * 本番模擬試験の採点・合否判定を実行する
 * 乙4の本番ルール：
 * - 3科目（法令・物理化学・性質消火）それぞれで60%以上を取得した場合のみ「合格」
 * - 総合正答率が80%でも、1科目でも60%未満なら「不合格」
 */
export function evaluateMockExam(params: {
  questions: Question[];
  selections: Record<string, 0 | 1 | 2 | 3 | 4 | undefined>;
  durationSeconds: number;
  setId: string;
  setLabel: string;
  takenAt?: string;
  id?: string;
}): MockExamResult {
  const {
    questions,
    selections,
    durationSeconds,
    setId,
    setLabel,
    takenAt = new Date().toISOString(),
    id = `mock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  } = params;

  const answers: MockExamAnswerDetail[] = [];
  const subjectTotals: Record<SubjectId, { correct: number; total: number }> = {
    law: { correct: 0, total: 0 },
    physics_chemistry: { correct: 0, total: 0 },
    properties_extinguishing: { correct: 0, total: 0 },
  };

  let totalCorrect = 0;

  for (const q of questions) {
    const selected = selections[q.id];
    const selectedIndex = selected === undefined ? null : selected;
    const isCorrect = selectedIndex === q.correctIndex;

    if (isCorrect) {
      totalCorrect += 1;
      subjectTotals[q.subject].correct += 1;
    }
    subjectTotals[q.subject].total += 1;

    answers.push({
      questionId: q.id,
      selectedIndex,
      isCorrect,
    });
  }

  const subjectScores = {} as Record<SubjectId, MockExamSubjectScore>;
  let allSubjectsPassed = true;

  for (const subject of SUBJECT_ORDER) {
    const { correct, total } = subjectTotals[subject];
    const accuracy = calcPercent(correct, total);
    // 出題された科目は60%以上が必須（通常35問模試では全3科目が出題される）
    const subjectPassed = total > 0 ? accuracy >= PASS_THRESHOLD_PERCENT : false;
    if (!subjectPassed) {
      allSubjectsPassed = false;
    }
    subjectScores[subject] = {
      subject,
      correctCount: correct,
      totalCount: total,
      accuracy,
      passed: subjectPassed,
    };
  }

  return {
    id,
    setId,
    setLabel,
    takenAt,
    durationSeconds,
    totalCorrect,
    totalQuestions: questions.length,
    overallAccuracy: calcPercent(totalCorrect, questions.length),
    subjectScores,
    passed: questions.length > 0 && allSubjectsPassed,
    answers,
  };
}

/** 配列をシャッフルして新しい配列を返す（Fisher-Yates） */
export function shuffleArray<T>(items: T[], randomFn: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 全収録問題からランダム35問（法令15・物理化学10・性質消火10）を抽出する
 * 収録数が満たない場合は利用可能な問題を科目順にすべて返す
 */
export function selectRandomMockQuestions(
  allQuestions: Question[],
  randomFn: () => number = Math.random,
): Question[] {
  const picked: Question[] = [];
  for (const subject of SUBJECT_ORDER) {
    const quota = SUBJECT_META[subject].examQuestionCount;
    const pool = shuffleArray(
      allQuestions.filter((q) => q.subject === subject),
      randomFn,
    );
    picked.push(...pool.slice(0, quota));
  }
  return picked;
}

/** 連続学習ストリーク統計 */
export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  todayCount: number;
  activeDaysCount: number;
}

/**
 * 解答履歴から連続学習日数（ストリーク）と本日の演習数を算出
 */
export function calculateStreak(
  answerRecords: AnswerRecord[],
  baseDate: Date = new Date(),
): StreakSummary {
  const countsByDate = new Map<string, number>();
  for (const rec of answerRecords) {
    const key = isoToLocalDateKey(rec.answeredAt);
    if (!key) continue;
    countsByDate.set(key, (countsByDate.get(key) ?? 0) + 1);
  }

  const today = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const todayKey = toLocalDateKey(today);
  const todayCount = countsByDate.get(todayKey) ?? 0;

  // 現在ストリーク：今日学習していれば今日から、今日未学習なら昨日から遡る
  const cursor = new Date(today);
  if (todayCount === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let currentStreak = 0;
  while (countsByDate.has(toLocalDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // 最長ストリークの算出
  const sortedDates = Array.from(countsByDate.keys()).sort();
  let longestStreak = 0;
  let running = 0;
  let prevTime: number | null = null;

  for (const dateStr of sortedDates) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const time = new Date(y, m - 1, d).getTime();
    if (prevTime !== null && Math.round((time - prevTime) / (1000 * 60 * 60 * 24)) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevTime = time;
  }

  return {
    currentStreak,
    longestStreak,
    todayCount,
    activeDaysCount: countsByDate.size,
  };
}

/** GitHub風ヒートマップの1日セル */
export interface HeatmapDay {
  dateKey: string; // YYYY-MM-DD
  label: string; // 例: "12月14日"
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  dayOfWeek: number; // 0(日)〜6(土)
  isToday: boolean;
}

/**
 * 直近 N 週間（デフォルト12週間）の日別学習カレンダーデータを構築
 */
export function buildActivityHeatmap(
  answerRecords: AnswerRecord[],
  weeks: number = 12,
  baseDate: Date = new Date(),
): HeatmapDay[][] {
  const countsByDate = new Map<string, number>();
  for (const rec of answerRecords) {
    const key = isoToLocalDateKey(rec.answeredAt);
    if (!key) continue;
    countsByDate.set(key, (countsByDate.get(key) ?? 0) + 1);
  }

  const today = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const todayKey = toLocalDateKey(today);

  // 今週の土曜日を終端とし、weeks週間前の日曜日から開始
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + (6 - today.getDay()));

  const totalDays = weeks * 7;
  const startDate = new Date(endDate);
  startDate.setDate(endDate.getDate() - (totalDays - 1));

  const columns: HeatmapDay[][] = [];
  const cursor = new Date(startDate);

  for (let w = 0; w < weeks; w += 1) {
    const weekDays: HeatmapDay[] = [];
    for (let d = 0; d < 7; d += 1) {
      const dateKey = toLocalDateKey(cursor);
      const count = countsByDate.get(dateKey) ?? 0;
      const level: 0 | 1 | 2 | 3 | 4 =
        count === 0 ? 0 : count < 5 ? 1 : count < 15 ? 2 : count < 30 ? 3 : 4;

      weekDays.push({
        dateKey,
        label: `${cursor.getMonth() + 1}月${cursor.getDate()}日`,
        count,
        level,
        dayOfWeek: d,
        isToday: dateKey === todayKey,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    columns.push(weekDays);
  }

  return columns;
}

/** 秒数を「MM:SS」または「H:MM:SS」へ整形 */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
