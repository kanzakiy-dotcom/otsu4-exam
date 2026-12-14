import {
  DEFAULT_USER_SETTINGS,
  STORAGE_DATA_VERSION,
  STORAGE_KEY,
} from '../constants/exam';
import type {
  AnswerRecord,
  MockExamResult,
  StoredAppData,
  SubjectId,
  UserSettings,
} from '../types/exam';

const VALID_SUBJECTS: SubjectId[] = ['law', 'physics_chemistry', 'properties_extinguishing'];

/** 初期の空データ構造を生成 */
export function createEmptyAppData(): StoredAppData {
  return {
    version: STORAGE_DATA_VERSION,
    settings: { ...DEFAULT_USER_SETTINGS },
    answerRecords: [],
    mockExamResults: [],
    bookmarks: [],
  };
}

/** localStorage から学習データを読み込む */
export function loadAppData(): StoredAppData {
  if (typeof window === 'undefined') {
    return createEmptyAppData();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyAppData();
    const parsed = JSON.parse(raw) as unknown;
    const validated = validateAndNormalizeStoredData(parsed);
    return validated.ok ? validated.data : createEmptyAppData();
  } catch {
    return createEmptyAppData();
  }
}

/** localStorage へ学習データを保存する */
export function saveAppData(data: StoredAppData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ストレージ容量超過やプライベートモード制限時はアプリを落とさない
  }
}

/** 学習データを JSON 文字列として整形出力 */
export function serializeAppDataForExport(data: StoredAppData): string {
  const payload: StoredAppData = {
    ...data,
    version: STORAGE_DATA_VERSION,
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}

/** バリデーション結果型 */
export type ValidationResult =
  | { ok: true; data: StoredAppData }
  | { ok: false; error: string };

/**
 * インポートされた任意JSONを厳密に検証し、安全な StoredAppData へ正規化する
 */
export function validateAndNormalizeStoredData(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'JSONの形式が正しくありません（オブジェクト形式が必要です）。' };
  }

  const obj = input as Record<string, unknown>;

  if (typeof obj.version !== 'number') {
    return { ok: false, error: 'バックアップファイルのバージョン情報（version）が見つかりません。' };
  }

  if (!Array.isArray(obj.answerRecords)) {
    return { ok: false, error: '解答履歴（answerRecords）が配列形式ではありません。' };
  }

  if (!Array.isArray(obj.mockExamResults)) {
    return { ok: false, error: '模試履歴（mockExamResults）が配列形式ではありません。' };
  }

  if (!Array.isArray(obj.bookmarks)) {
    return { ok: false, error: 'ブックマーク（bookmarks）が配列形式ではありません。' };
  }

  // settings の検証と補完
  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Record<string, unknown>;

  const examDate =
    typeof rawSettings.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawSettings.examDate)
      ? rawSettings.examDate
      : DEFAULT_USER_SETTINGS.examDate;

  const theme: UserSettings['theme'] =
    rawSettings.theme === 'dark' || rawSettings.theme === 'light'
      ? rawSettings.theme
      : DEFAULT_USER_SETTINGS.theme;

  const soundEnabled =
    typeof rawSettings.soundEnabled === 'boolean'
      ? rawSettings.soundEnabled
      : DEFAULT_USER_SETTINGS.soundEnabled;

  const dailyGoalCount =
    typeof rawSettings.dailyGoalCount === 'number' &&
    Number.isFinite(rawSettings.dailyGoalCount) &&
    rawSettings.dailyGoalCount >= 1 &&
    rawSettings.dailyGoalCount <= 200
      ? Math.round(rawSettings.dailyGoalCount)
      : DEFAULT_USER_SETTINGS.dailyGoalCount;

  // answerRecords の検証
  const answerRecords: AnswerRecord[] = [];
  for (const item of obj.answerRecords) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: '解答履歴の中に不正なレコードが含まれています。' };
    }
    const rec = item as Record<string, unknown>;
    if (
      typeof rec.id !== 'string' ||
      typeof rec.questionId !== 'string' ||
      typeof rec.setId !== 'string' ||
      typeof rec.subCategory !== 'string' ||
      typeof rec.isCorrect !== 'boolean' ||
      typeof rec.answeredAt !== 'string' ||
      typeof rec.selectedIndex !== 'number' ||
      rec.selectedIndex < 0 ||
      rec.selectedIndex > 4 ||
      !VALID_SUBJECTS.includes(rec.subject as SubjectId)
    ) {
      return { ok: false, error: '解答履歴の必須項目が不足しているか、値が不正です。' };
    }

    const mode =
      rec.mode === 'drill' || rec.mode === 'mock' || rec.mode === 'weakness' ? rec.mode : 'drill';

    answerRecords.push({
      id: rec.id,
      questionId: rec.questionId,
      setId: rec.setId,
      subject: rec.subject as SubjectId,
      subCategory: rec.subCategory,
      selectedIndex: rec.selectedIndex as 0 | 1 | 2 | 3 | 4,
      isCorrect: rec.isCorrect,
      mode,
      answeredAt: rec.answeredAt,
    });
  }

  // mockExamResults の検証
  const mockExamResults: MockExamResult[] = [];
  for (const item of obj.mockExamResults) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: '模試履歴の中に不正なレコードが含まれています。' };
    }
    const m = item as Record<string, unknown>;
    if (
      typeof m.id !== 'string' ||
      typeof m.setId !== 'string' ||
      typeof m.setLabel !== 'string' ||
      typeof m.takenAt !== 'string' ||
      typeof m.durationSeconds !== 'number' ||
      typeof m.totalCorrect !== 'number' ||
      typeof m.totalQuestions !== 'number' ||
      typeof m.overallAccuracy !== 'number' ||
      typeof m.passed !== 'boolean' ||
      !m.subjectScores ||
      typeof m.subjectScores !== 'object' ||
      !Array.isArray(m.answers)
    ) {
      return { ok: false, error: '模試履歴のデータ構造が正しくありません。' };
    }
    mockExamResults.push(m as unknown as MockExamResult);
  }

  // bookmarks の検証
  const bookmarks = Array.from(
    new Set(obj.bookmarks.filter((b): b is string => typeof b === 'string' && b.length > 0)),
  );

  return {
    ok: true,
    data: {
      version: STORAGE_DATA_VERSION,
      settings: {
        examDate,
        theme,
        soundEnabled,
        dailyGoalCount,
      },
      answerRecords,
      mockExamResults,
      bookmarks,
    },
  };
}
