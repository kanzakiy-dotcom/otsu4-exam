import { describe, expect, it } from 'vitest';
import type { AnswerRecord, Question, QuestionSetMeta } from '../types/exam';
import {
  buildActivityHeatmap,
  calculateDaysUntilExam,
  calculateSetStats,
  calculateStreak,
  calculateSubCategoryStats,
  calculateSubjectStats,
  evaluateMockExam,
  formatDuration,
  getWeakQuestions,
  selectRandomMockQuestions,
} from './analytics';
import { validateAndNormalizeStoredData } from './storage';

/** テスト用のダミー問題配列（法令15問・物理化学10問・性質消火10問＝計35問）を生成 */
function createFullMockQuestions(setId = 'year-2026'): Question[] {
  const list: Question[] = [];
  let num = 1;
  const specs: Array<{ subject: Question['subject']; count: number; subPrefix: string }> = [
    { subject: 'law', count: 15, subPrefix: '法令ジャンル' },
    { subject: 'physics_chemistry', count: 10, subPrefix: '物化ジャンル' },
    { subject: 'properties_extinguishing', count: 10, subPrefix: '性消ジャンル' },
  ];

  for (const spec of specs) {
    for (let i = 1; i <= spec.count; i += 1) {
      list.push({
        id: `${setId}-${spec.subject}-${i}`,
        setId,
        setLabel: `${setId} 模試`,
        year: 2026,
        sourceType: 'past_trend',
        subject: spec.subject,
        subCategory: `${spec.subPrefix}${(i % 2) + 1}`,
        questionNumber: num,
        questionText: `テスト問題 ${num}`,
        choices: ['選択肢1', '選択肢2', '選択肢3', '選択肢4', '選択肢5'],
        correctIndex: 0,
        explanation: 'テスト解説',
        choiceExplanations: ['正解', '誤り', '誤り', '誤り', '誤り'],
        difficulty: 2,
        tags: ['頻出'],
      });
      num += 1;
    }
  }
  return list;
}

describe('乙4模擬試験 合否判定ロジック (evaluateMockExam)', () => {
  it('全3科目すべて60%ちょうど（法令9/15、物化6/10、性消6/10）で合格となる', () => {
    const questions = createFullMockQuestions();
    const selections: Record<string, 0 | 1 | 2 | 3 | 4> = {};

    const quotas = { law: 9, physics_chemistry: 6, properties_extinguishing: 6 };
    const counts = { law: 0, physics_chemistry: 0, properties_extinguishing: 0 };

    for (const q of questions) {
      if (counts[q.subject] < quotas[q.subject]) {
        selections[q.id] = q.correctIndex; // 正解
        counts[q.subject] += 1;
      } else {
        selections[q.id] = 1; // 不正解
      }
    }

    const result = evaluateMockExam({
      questions,
      selections,
      durationSeconds: 3600,
      setId: 'year-2026',
      setLabel: '2026年度模試',
    });

    expect(result.passed).toBe(true);
    expect(result.totalCorrect).toBe(21);
    expect(result.overallAccuracy).toBe(60);
    expect(result.subjectScores.law.passed).toBe(true);
    expect(result.subjectScores.law.accuracy).toBe(60);
    expect(result.subjectScores.physics_chemistry.passed).toBe(true);
    expect(result.subjectScores.physics_chemistry.accuracy).toBe(60);
    expect(result.subjectScores.properties_extinguishing.passed).toBe(true);
    expect(result.subjectScores.properties_extinguishing.accuracy).toBe(60);
  });

  it('総合正答率が高くても、1科目でも60%未満（例：物化5/10＝50%）なら不合格となる', () => {
    const questions = createFullMockQuestions();
    const selections: Record<string, 0 | 1 | 2 | 3 | 4> = {};

    // 法令15/15 (100%), 物化5/10 (50%), 性消10/10 (100%) -> 合計30/35 (85.7%) だが不合格！
    let pcCorrect = 0;
    for (const q of questions) {
      if (q.subject === 'physics_chemistry') {
        if (pcCorrect < 5) {
          selections[q.id] = q.correctIndex;
          pcCorrect += 1;
        } else {
          selections[q.id] = 2;
        }
      } else {
        selections[q.id] = q.correctIndex;
      }
    }

    const result = evaluateMockExam({
      questions,
      selections,
      durationSeconds: 2400,
      setId: 'year-2026',
      setLabel: '2026年度模試',
    });

    expect(result.totalCorrect).toBe(30);
    expect(result.overallAccuracy).toBe(85.7);
    expect(result.subjectScores.law.passed).toBe(true);
    expect(result.subjectScores.properties_extinguishing.passed).toBe(true);
    expect(result.subjectScores.physics_chemistry.accuracy).toBe(50);
    expect(result.subjectScores.physics_chemistry.passed).toBe(false);
    expect(result.passed).toBe(false);
  });

  it('法令が8/15 (53.3%) の場合は他が満点でも不合格となる', () => {
    const questions = createFullMockQuestions();
    const selections: Record<string, 0 | 1 | 2 | 3 | 4> = {};

    let lawCorrect = 0;
    for (const q of questions) {
      if (q.subject === 'law') {
        if (lawCorrect < 8) {
          selections[q.id] = q.correctIndex;
          lawCorrect += 1;
        } else {
          selections[q.id] = 3;
        }
      } else {
        selections[q.id] = q.correctIndex;
      }
    }

    const result = evaluateMockExam({
      questions,
      selections,
      durationSeconds: 1800,
      setId: 'year-2026',
      setLabel: '2026年度模試',
    });

    expect(result.subjectScores.law.correctCount).toBe(8);
    expect(result.subjectScores.law.accuracy).toBe(53.3);
    expect(result.subjectScores.law.passed).toBe(false);
    expect(result.passed).toBe(false);
  });

  it('未解答の問題は不正解として扱われ selectedIndex は null になる', () => {
    const questions = createFullMockQuestions();
    const result = evaluateMockExam({
      questions,
      selections: {},
      durationSeconds: 100,
      setId: 'year-2026',
      setLabel: '2026年度模試',
    });

    expect(result.passed).toBe(false);
    expect(result.totalCorrect).toBe(0);
    expect(result.answers.every((a) => a.selectedIndex === null && !a.isCorrect)).toBe(true);
  });
});

describe('ランダム35問抽出 (selectRandomMockQuestions)', () => {
  it('複数セットから法令15・物理化学10・性質消火10の計35問を重複なく抽出する', () => {
    const pool = [...createFullMockQuestions('year-2026'), ...createFullMockQuestions('year-2025')];
    const picked = selectRandomMockQuestions(pool, () => 0.42);

    expect(picked).toHaveLength(35);
    expect(picked.filter((q) => q.subject === 'law')).toHaveLength(15);
    expect(picked.filter((q) => q.subject === 'physics_chemistry')).toHaveLength(10);
    expect(picked.filter((q) => q.subject === 'properties_extinguishing')).toHaveLength(10);
    expect(new Set(picked.map((q) => q.id)).size).toBe(35);
  });
});

describe('集計・弱点抽出・ストリーク・カレンダー計算', () => {
  const questions = createFullMockQuestions('year-2026');

  const records: AnswerRecord[] = [
    // 問題1: 不正解 → 正解（最新正解だが累計50% < 60% なので弱点に残る）
    {
      id: 'r1',
      questionId: questions[0].id,
      setId: 'year-2026',
      subject: 'law',
      subCategory: questions[0].subCategory,
      selectedIndex: 1,
      isCorrect: false,
      mode: 'drill',
      answeredAt: '2026-12-12T10:00:00.000Z',
    },
    {
      id: 'r2',
      questionId: questions[0].id,
      setId: 'year-2026',
      subject: 'law',
      subCategory: questions[0].subCategory,
      selectedIndex: 0,
      isCorrect: true,
      mode: 'drill',
      answeredAt: '2026-12-13T10:00:00.000Z',
    },
    // 問題2: 正解 → 正解（100%なので弱点ではない）
    {
      id: 'r3',
      questionId: questions[1].id,
      setId: 'year-2026',
      subject: 'law',
      subCategory: questions[1].subCategory,
      selectedIndex: 0,
      isCorrect: true,
      mode: 'drill',
      answeredAt: '2026-12-14T08:00:00.000Z',
    },
    // 問題16 (物化): 2回正解のあと直近不正解（累計66.7%だが直近不正解なので弱点になる）
    {
      id: 'r4',
      questionId: questions[15].id,
      setId: 'year-2026',
      subject: 'physics_chemistry',
      subCategory: questions[15].subCategory,
      selectedIndex: 0,
      isCorrect: true,
      mode: 'drill',
      answeredAt: '2026-12-12T12:00:00.000Z',
    },
    {
      id: 'r5',
      questionId: questions[15].id,
      setId: 'year-2026',
      subject: 'physics_chemistry',
      subCategory: questions[15].subCategory,
      selectedIndex: 0,
      isCorrect: true,
      mode: 'drill',
      answeredAt: '2026-12-13T12:00:00.000Z',
    },
    {
      id: 'r6',
      questionId: questions[15].id,
      setId: 'year-2026',
      subject: 'physics_chemistry',
      subCategory: questions[15].subCategory,
      selectedIndex: 2,
      isCorrect: false,
      mode: 'drill',
      answeredAt: '2026-12-14T09:00:00.000Z',
    },
  ];

  it('科目別集計が最新正答率と60%達成フラグを正しく計算する', () => {
    const stats = calculateSubjectStats(questions, records);
    expect(stats.law.attemptedUniqueQuestions).toBe(2);
    expect(stats.law.latestAccuracy).toBe(100);
    expect(stats.law.meetsPassLine).toBe(true);

    expect(stats.physics_chemistry.attemptedUniqueQuestions).toBe(1);
    expect(stats.physics_chemistry.latestAccuracy).toBe(0);
    expect(stats.physics_chemistry.meetsPassLine).toBe(false);

    expect(stats.properties_extinguishing.attemptedUniqueQuestions).toBe(0);
    expect(stats.properties_extinguishing.meetsPassLine).toBe(false);
  });

  it('細分類ジャンル別集計が正しくグルーピングされる', () => {
    const subStats = calculateSubCategoryStats(questions, records);
    expect(subStats.length).toBeGreaterThanOrEqual(6);
    const target = subStats.find(
      (s) => s.subject === 'law' && s.subCategory === questions[0].subCategory,
    );
    expect(target?.attemptedUniqueQuestions).toBe(1);
    expect(target?.accuracy).toBe(100);
  });

  it('弱点抽出が「直近不正解」または「累計正答率60%未満」を正確に拾う', () => {
    const weak = getWeakQuestions(questions, records);
    const weakIds = weak.map((q) => q.id);
    expect(weakIds).toContain(questions[0].id); // 累計50%
    expect(weakIds).toContain(questions[15].id); // 直近不正解
    expect(weakIds).not.toContain(questions[1].id); // 正解のみ
  });

  it('セット別集計が進捗率と模試成績を正しく算出する', () => {
    const sets: QuestionSetMeta[] = [
      {
        setId: 'year-2026',
        setLabel: '2026年度模試',
        shortLabel: '2026年度',
        year: 2026,
        sourceType: 'past_trend',
        description: 'テスト',
        questions,
      },
    ];
    const mockResult = evaluateMockExam({
      questions,
      selections: Object.fromEntries(questions.map((q) => [q.id, q.correctIndex])),
      durationSeconds: 1200,
      setId: 'year-2026',
      setLabel: '2026年度模試',
    });

    const setStats = calculateSetStats(sets, records, [mockResult]);
    expect(setStats).toHaveLength(1);
    expect(setStats[0].attemptedUniqueQuestions).toBe(3);
    expect(setStats[0].mockAttempts).toBe(1);
    expect(setStats[0].bestMockAccuracy).toBe(100);
    expect(setStats[0].passedMockCount).toBe(1);
  });

  it('連続学習ストリーク・試験日カウントダウン・ヒートマップが正しく動作する', () => {
    const baseDate = new Date(2026, 11, 14, 15, 0, 0); // 2026-12-14
    const streak = calculateStreak(records, baseDate);
    expect(streak.currentStreak).toBe(3);
    expect(streak.longestStreak).toBe(3);
    expect(streak.todayCount).toBe(2);

    const daysLeft = calculateDaysUntilExam('2027-02-20', baseDate);
    expect(daysLeft).toBe(68);

    const heatmap = buildActivityHeatmap(records, 12, baseDate);
    expect(heatmap).toHaveLength(12);
    expect(heatmap[0]).toHaveLength(7);

    expect(formatDuration(7200)).toBe('2:00:00');
    expect(formatDuration(125)).toBe('02:05');
  });
});

describe('JSONインポート バリデーション (validateAndNormalizeStoredData)', () => {
  it('正しいバックアップJSONを受理し、不正なJSONを拒否する', () => {
    const valid = validateAndNormalizeStoredData({
      version: 1,
      settings: { examDate: '2027-02-20', theme: 'dark', soundEnabled: false, dailyGoalCount: 20 },
      answerRecords: [],
      mockExamResults: [],
      bookmarks: ['2026-law-01', '2026-law-01'],
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.bookmarks).toEqual(['2026-law-01']);
      expect(valid.data.settings.theme).toBe('dark');
    }

    const invalid = validateAndNormalizeStoredData({ foo: 'bar' });
    expect(invalid.ok).toBe(false);
  });
});
