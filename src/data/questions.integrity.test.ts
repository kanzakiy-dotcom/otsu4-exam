import { describe, expect, it } from 'vitest';
import type { ExtinguisherSuitability, QuestionSourceType, SubjectId } from '../types/exam';
import { ALL_QUESTIONS, QUESTION_BY_ID, QUESTION_SETS } from './questions';
import { studyGuideData } from './studyGuide';

/** 本試験1セットあたりの科目別問題数 */
const EXPECTED_SUBJECT_COUNTS: Record<SubjectId, number> = {
  law: 15,
  physics_chemistry: 10,
  properties_extinguishing: 10,
};

const VALID_SUBJECTS: SubjectId[] = ['law', 'physics_chemistry', 'properties_extinguishing'];
const VALID_SOURCE_TYPES: QuestionSourceType[] = ['past_trend', 'official_sample', 'prediction'];
const VALID_SUITABILITY: ExtinguisherSuitability[] = ['◎', '○', '△', '×'];

/** docs/research_notes.md 準拠の標準 subCategory 一覧 */
const STANDARD_SUB_CATEGORIES: Record<SubjectId, readonly string[]> = {
  law: [
    '危険物の定義・指定数量',
    '製造所等の区分・各種手続き',
    '危険物取扱者・免状・保安講習',
    '保安体制・予防規程・定期点検',
    '製造所等の位置・構造・設備',
    '消火設備・警報設備',
    '貯蔵・取扱・運搬・移送の基準',
    '法令違反・行政命令',
  ],
  physics_chemistry: [
    '物質の三態・熱と温度',
    '気体の法則・静電気',
    '燃焼理論・引火点と燃焼範囲',
    '消火理論',
    '化学の基礎・物質の分類・酸化還元',
    '酸と塩基・金属・有機化合物',
  ],
  properties_extinguishing: [
    '危険物各類の概要・第4類共通性状',
    '特殊引火物・第1石油類',
    'アルコール類・第2石油類',
    '第3・第4石油類・動植物油類',
    '第4類の火災予防・消火方法',
  ],
};

/** 選択肢別解説の記述正誤マーカー判定 */
const TRUE_STATEMENT_MARKER_REGEX = /^【正(?:解)?(?:（[^】]*）)?】/;
const FALSE_STATEMENT_MARKER_REGEX = /^【(?:誤(?:り)?|不正解)(?:（[^】]*）)?】/;

/**
 * 「誤っている単一記述を選べ」系の設問か判定する正規表現
 * （「誤っているものの組合せはどれか」等の組合せ選択問題は選択肢自体が組合せの正誤なので除外）
 */
const ASK_INCORRECT_SINGLE_REGEX =
  /(?:誤っているもの|誤ったもの|誤りはどれ|不適当なもの|適当でないもの|適切でないもの|当てはまらないもの|該当しないもの|誤りであるもの)(?!の組合せ)/;

describe('全問題セット・メタデータ整合性監査 (QUESTION_SETS / ALL_QUESTIONS)', () => {
  it('過去10年分（2017〜2026年度）＋予想模試3回（全13セット・455問）が収録され、総問題数がセット合計と一致する', () => {
    const setIds = QUESTION_SETS.map((s) => s.setId);
    const requiredSetIds = [
      'year-2026',
      'year-2025',
      'year-2024',
      'year-2023',
      'year-2022',
      'year-2021',
      'year-2020',
      'year-2019',
      'year-2018',
      'year-2017',
      'mock-01',
      'mock-02',
      'mock-03',
    ];
    for (const id of requiredSetIds) {
      expect(setIds).toContain(id);
    }
    expect(QUESTION_SETS.length).toBe(13);
    expect(new Set(setIds).size).toBe(setIds.length);

    const expectedTotal = QUESTION_SETS.reduce((sum, s) => sum + s.questions.length, 0);
    expect(ALL_QUESTIONS.length).toBe(expectedTotal);
    expect(ALL_QUESTIONS.length).toBe(455);
    expect(Object.keys(QUESTION_BY_ID).length).toBe(455);
  });

  it('各セットが本試験構成（35問・法令15/物化10/性消10・問1〜35連番）とメタ情報に完全一致する', () => {
    const errors: string[] = [];

    for (const set of QUESTION_SETS) {
      if (!set.setId.trim()) errors.push(`空の setId が存在します`);
      if (!set.setLabel.trim()) errors.push(`[${set.setId}] setLabel が空です`);
      if (!set.shortLabel.trim()) errors.push(`[${set.setId}] shortLabel が空です`);
      if (!set.description.trim()) errors.push(`[${set.setId}] description が空です`);
      if (!VALID_SOURCE_TYPES.includes(set.sourceType)) {
        errors.push(`[${set.setId}] 不正な sourceType: ${set.sourceType}`);
      }

      if (set.questions.length !== 35) {
        errors.push(`[${set.setId}] 問題数が35問ではありません (${set.questions.length}問)`);
      }

      const subjectCounts: Record<SubjectId, number> = {
        law: 0,
        physics_chemistry: 0,
        properties_extinguishing: 0,
      };
      const numbers: number[] = [];

      for (const q of set.questions) {
        subjectCounts[q.subject] += 1;
        numbers.push(q.questionNumber);

        // セットメタ情報と各問題データの一致確認
        if (q.setId !== set.setId) {
          errors.push(`[${q.id}] setId不一致: 問題=${q.setId}, セット=${set.setId}`);
        }
        if (q.setLabel !== set.setLabel) {
          errors.push(`[${q.id}] setLabel不一致: 問題="${q.setLabel}", セット="${set.setLabel}"`);
        }
        if (q.year !== set.year) {
          errors.push(`[${q.id}] year不一致: 問題=${q.year}, セット=${set.year}`);
        }

        // 通し番号と科目の対応確認（1〜15: 法令、16〜25: 物理化学、26〜35: 性質消火）
        if (q.questionNumber >= 1 && q.questionNumber <= 15 && q.subject !== 'law') {
          errors.push(`[${q.id}] 問${q.questionNumber}は law であるべきですが ${q.subject} です`);
        }
        if (
          q.questionNumber >= 16 &&
          q.questionNumber <= 25 &&
          q.subject !== 'physics_chemistry'
        ) {
          errors.push(
            `[${q.id}] 問${q.questionNumber}は physics_chemistry であるべきですが ${q.subject} です`,
          );
        }
        if (
          q.questionNumber >= 26 &&
          q.questionNumber <= 35 &&
          q.subject !== 'properties_extinguishing'
        ) {
          errors.push(
            `[${q.id}] 問${q.questionNumber}は properties_extinguishing であるべきですが ${q.subject} です`,
          );
        }
      }

      for (const subject of VALID_SUBJECTS) {
        if (subjectCounts[subject] !== EXPECTED_SUBJECT_COUNTS[subject]) {
          errors.push(
            `[${set.setId}] ${subject} の問題数が不正: ${subjectCounts[subject]}問（期待値: ${EXPECTED_SUBJECT_COUNTS[subject]}問）`,
          );
        }
      }

      const expectedNumbers = Array.from({ length: 35 }, (_, idx) => idx + 1);
      const sortedNumbers = [...numbers].sort((a, b) => a - b);
      if (JSON.stringify(sortedNumbers) !== JSON.stringify(expectedNumbers)) {
        errors.push(`[${set.setId}] questionNumber が1〜35の連番になっていません`);
      }

      // 正解番号の偏りチェック（0〜4すべてが1回以上出現すること）
      const dist = [0, 0, 0, 0, 0];
      for (const q of set.questions) {
        if (q.correctIndex >= 0 && q.correctIndex <= 4) {
          dist[q.correctIndex] += 1;
        }
      }
      if (dist.some((c) => c === 0)) {
        errors.push(`[${set.setId}] correctIndex の分布に未使用の番号があります: ${dist.join(',')}`);
      }
    }

    expect(errors, errors.join('\n')).toEqual([]);
  });

  it('全問題で ID・問題文の重複がなく、スキーマ項目（5肢・解説・難易度・タグ・標準ジャンル）が完全である', () => {
    const seenIds = new Set<string>();
    const seenTexts = new Map<string, string>();
    const errors: string[] = [];

    for (const q of ALL_QUESTIONS) {
      if (!q.id.trim()) {
        errors.push(`空の id が存在します`);
      } else if (seenIds.has(q.id)) {
        errors.push(`ID重複: ${q.id}`);
      } else {
        seenIds.add(q.id);
      }

      const normalizedText = q.questionText.replace(/\s+/g, ' ').trim();
      if (!normalizedText) {
        errors.push(`[${q.id}] questionText が空です`);
      } else if (seenTexts.has(normalizedText)) {
        errors.push(`問題文重複: ${q.id} と ${seenTexts.get(normalizedText)}`);
      } else {
        seenTexts.set(normalizedText, q.id);
      }

      if (!VALID_SOURCE_TYPES.includes(q.sourceType)) {
        errors.push(`[${q.id}] 不正な sourceType: ${q.sourceType}`);
      }
      if (!VALID_SUBJECTS.includes(q.subject)) {
        errors.push(`[${q.id}] 不正な subject: ${q.subject}`);
      } else if (!STANDARD_SUB_CATEGORIES[q.subject].includes(q.subCategory)) {
        errors.push(`[${q.id}] 標準外の subCategory: "${q.subCategory}" (subject=${q.subject})`);
      }

      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 4) {
        errors.push(`[${q.id}] 不正な correctIndex: ${q.correctIndex}`);
      }

      if (!Array.isArray(q.choices) || q.choices.length !== 5) {
        errors.push(`[${q.id}] choices が5要素ではありません`);
      } else {
        const trimmedChoices = q.choices.map((c) => c.trim());
        if (trimmedChoices.some((c) => c.length === 0)) {
          errors.push(`[${q.id}] choices に空文字が含まれます`);
        }
        if (new Set(trimmedChoices).size !== 5) {
          errors.push(`[${q.id}] choices 内に同一文言の重複があります`);
        }
      }

      if (!Array.isArray(q.choiceExplanations) || q.choiceExplanations.length !== 5) {
        errors.push(`[${q.id}] choiceExplanations が5要素ではありません`);
      } else if (q.choiceExplanations.some((e) => e.trim().length === 0)) {
        errors.push(`[${q.id}] choiceExplanations に空文字が含まれます`);
      }

      if (!q.explanation.trim()) {
        errors.push(`[${q.id}] explanation が空です`);
      }

      if (![1, 2, 3].includes(q.difficulty)) {
        errors.push(`[${q.id}] 不正な difficulty: ${q.difficulty}`);
      }

      if (!Array.isArray(q.tags) || q.tags.length === 0 || q.tags.some((t) => !t.trim())) {
        errors.push(`[${q.id}] tags が空、または空文字を含みます`);
      }
    }

    expect(errors, errors.join('\n')).toEqual([]);
  });

  it('【超重要】全問題で設問の正誤形式・correctIndex・5選択肢すべての【正】/【誤】解説が完全に整合する', () => {
    const errors: string[] = [];

    for (const q of ALL_QUESTIONS) {
      const asksForIncorrect = ASK_INCORRECT_SINGLE_REGEX.test(q.questionText);
      const polarities = q.choiceExplanations.map((exp) => {
        const text = exp.trim();
        const isTrue = TRUE_STATEMENT_MARKER_REGEX.test(text);
        const isFalse = FALSE_STATEMENT_MARKER_REGEX.test(text);
        if (isTrue && !isFalse) return 'T';
        if (isFalse && !isTrue) return 'F';
        return 'UNKNOWN';
      });

      // 1. すべての選択肢解説が【正】または【誤】の明確なマーカーで始まっていること
      polarities.forEach((p, idx) => {
        if (p === 'UNKNOWN') {
          errors.push(
            `[${q.id}] 問${q.questionNumber} 選択肢${idx + 1}の解説に【正】/【誤】マーカーがありません: "${q.choiceExplanations[idx].slice(0, 30)}"`,
          );
        }
      });

      // 2. 設問が「誤っているものを選べ」系なら (正解肢=F, 他4肢=T)、
      //    それ以外（「正しいもの」「計算」「組合せ」「空欄補充」等）なら (正解肢=T, 他4肢=F) であること
      //    ※ただし「誤っているもの」設問でも「【正】＝本問の正解」方式で書かれている場合（1T4F）は
      //      誤って逆転していないか個別精査できるよう厳密にフラグする
      const expectedCorrectPolarity = asksForIncorrect ? 'F' : 'T';
      const expectedOtherPolarity = asksForIncorrect ? 'T' : 'F';

      polarities.forEach((p, idx) => {
        if (p === 'UNKNOWN') return;
        const expected = idx === q.correctIndex ? expectedCorrectPolarity : expectedOtherPolarity;
        if (p !== expected) {
          errors.push(
            `[${q.id}] 問${q.questionNumber} (${asksForIncorrect ? '誤り選択問' : '正解選択問'}, correctIndex=${q.correctIndex}) 選択肢${idx + 1}: 期待=${expected}, 実際=${p} | "${q.choiceExplanations[idx].slice(0, 35)}"`,
          );
        }
      });
    }

    expect(errors, errors.join('\n')).toEqual([]);
  });
});

describe('要点まとめ資料データ整合性監査 (studyGuideData)', () => {
  it('全5セクションが空でなく、各レコードの必須項目・ID一意性・型整合を満たす', () => {
    expect(studyGuideData.updatedAt.trim().length).toBeGreaterThan(0);

    // ① 第4類品名・代表物質比較表
    expect(studyGuideData.substances.length).toBeGreaterThan(0);
    const subIds = new Set<string>();
    for (const row of studyGuideData.substances) {
      expect(row.id.trim().length).toBeGreaterThan(0);
      expect(subIds.has(row.id)).toBe(false);
      subIds.add(row.id);
      expect(row.categoryName.trim().length).toBeGreaterThan(0);
      expect(row.designatedQuantity.trim().length).toBeGreaterThan(0);
      expect(row.flashPointRange.trim().length).toBeGreaterThan(0);
      expect(row.ignitionPointRange.trim().length).toBeGreaterThan(0);
      expect(row.waterSolubility.trim().length).toBeGreaterThan(0);
      expect(row.specificGravity.trim().length).toBeGreaterThan(0);
      expect(row.vaporDensity.trim().length).toBeGreaterThan(0);
      expect(row.examples.length).toBeGreaterThan(0);
      expect(row.examples.every((e) => e.trim().length > 0)).toBe(true);
      expect(row.keyPoints.trim().length).toBeGreaterThan(0);
    }

    // ② 消火設備・消火剤適合表
    expect(studyGuideData.extinguishers.length).toBeGreaterThan(0);
    const extIds = new Set<string>();
    for (const row of studyGuideData.extinguishers) {
      expect(row.id.trim().length).toBeGreaterThan(0);
      expect(extIds.has(row.id)).toBe(false);
      extIds.add(row.id);
      expect(row.name.trim().length).toBeGreaterThan(0);
      expect(row.category.trim().length).toBeGreaterThan(0);
      expect(VALID_SUITABILITY).toContain(row.class4NonWaterSoluble);
      expect(VALID_SUITABILITY).toContain(row.class4WaterSoluble);
      expect(VALID_SUITABILITY).toContain(row.electricFire);
      expect(row.mechanism.trim().length).toBeGreaterThan(0);
      expect(row.notes.trim().length).toBeGreaterThan(0);
    }

    // ③ 計算問題の解き方ガイド
    expect(studyGuideData.calculations.length).toBeGreaterThan(0);
    const calcIds = new Set<string>();
    for (const item of studyGuideData.calculations) {
      expect(item.id.trim().length).toBeGreaterThan(0);
      expect(calcIds.has(item.id)).toBe(false);
      calcIds.add(item.id);
      expect(item.title.trim().length).toBeGreaterThan(0);
      expect(VALID_SUBJECTS).toContain(item.subject);
      expect(['最頻出', '頻出', '標準']).toContain(item.frequency);
      expect(item.formula.trim().length).toBeGreaterThan(0);
      expect(item.steps.length).toBeGreaterThan(0);
      expect(item.steps.every((s) => s.trim().length > 0)).toBe(true);
      expect(item.exampleProblem.trim().length).toBeGreaterThan(0);
      expect(item.exampleSolution.length).toBeGreaterThan(0);
      expect(item.exampleSolution.every((s) => s.trim().length > 0)).toBe(true);
      expect(item.exampleAnswer.trim().length).toBeGreaterThan(0);
      expect(item.pitfalls.length).toBeGreaterThan(0);
      expect(item.pitfalls.every((p) => p.trim().length > 0)).toBe(true);
    }

    // ④ 最新法令・法改正ポイント
    expect(studyGuideData.lawTopics.length).toBeGreaterThan(0);
    const lawIds = new Set<string>();
    for (const topic of studyGuideData.lawTopics) {
      expect(topic.id.trim().length).toBeGreaterThan(0);
      expect(lawIds.has(topic.id)).toBe(false);
      lawIds.add(topic.id);
      expect(topic.title.trim().length).toBeGreaterThan(0);
      expect(topic.summary.trim().length).toBeGreaterThan(0);
      expect(topic.details.length).toBeGreaterThan(0);
      expect(topic.details.every((d) => d.trim().length > 0)).toBe(true);
      expect(topic.examTip.trim().length).toBeGreaterThan(0);
    }

    // ⑤ 語呂合わせチートシート
    expect(studyGuideData.mnemonics.length).toBeGreaterThan(0);
    const mnemIds = new Set<string>();
    for (const item of studyGuideData.mnemonics) {
      expect(item.id.trim().length).toBeGreaterThan(0);
      expect(mnemIds.has(item.id)).toBe(false);
      mnemIds.add(item.id);
      expect(item.category.trim().length).toBeGreaterThan(0);
      expect(item.target.trim().length).toBeGreaterThan(0);
      expect(item.phrase.trim().length).toBeGreaterThan(0);
      expect(item.breakdown.trim().length).toBeGreaterThan(0);
    }
  });
});
