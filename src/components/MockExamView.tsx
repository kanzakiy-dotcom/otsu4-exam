import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  XCircle,
} from 'lucide-react';
import {
  CHOICE_LABELS,
  MOCK_EXAM_DURATION_SECONDS,
  SUBJECT_META,
  SUBJECT_ORDER,
} from '../constants/exam';
import type { MockExamResult, Question, QuestionSetMeta } from '../types/exam';
import {
  evaluateMockExam,
  formatDuration,
  selectRandomMockQuestions,
} from '../utils/analytics';
import { playIncorrectSound, playPassFanfare } from '../utils/sound';
import { QuestionExplanation } from './QuestionExplanation';
import { RichText } from './RichText';

interface MockExamViewProps {
  questions: Question[];
  questionSets: QuestionSetMeta[];
  bookmarks: string[];
  soundEnabled: boolean;
  onToggleBookmark: (questionId: string) => void;
  onCompleteMockExam: (result: MockExamResult, examQuestions: Question[]) => void;
}

type MockPhase = 'setup' | 'running' | 'result';

/**
 * 本番模擬試験モード
 * 35問・120分カウントダウンタイマー・見直しフラグ・問題パレット・科目別60%合否判定・全問復習
 */
export function MockExamView({
  questions,
  questionSets,
  bookmarks,
  soundEnabled,
  onToggleBookmark,
  onCompleteMockExam,
}: MockExamViewProps) {
  const [phase, setPhase] = useState<MockPhase>('setup');
  const [selectedSetId, setSelectedSetId] = useState<string>(questionSets[0]?.setId ?? 'random-35');

  // 受験中ステート
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [examTitle, setExamTitle] = useState<string>('');
  const [examSetId, setExamSetId] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selections, setSelections] = useState<Record<string, 0 | 1 | 2 | 3 | 4>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [remainingSeconds, setRemainingSeconds] = useState<number>(MOCK_EXAM_DURATION_SECONDS);
  const [showSubmitModal, setShowSubmitModal] = useState<boolean>(false);

  // 結果・復習ステート
  const [result, setResult] = useState<MockExamResult | null>(null);
  const [reviewOnlyWrong, setReviewOnlyWrong] = useState<boolean>(false);
  const [expandedReviewIds, setExpandedReviewIds] = useState<Set<string>>(new Set());

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  // 120分カウントダウンタイマー
  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // タイムアップ時は自動採点
  useEffect(() => {
    if (phase === 'running' && remainingSeconds === 0 && examQuestions.length > 0) {
      finalizeExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, remainingSeconds]);

  const startMockExam = () => {
    let picked: Question[] = [];
    let label = '';
    let setId = selectedSetId;

    if (selectedSetId === 'random-35') {
      picked = selectRandomMockQuestions(questions);
      label = 'ランダム実力模試（35問構成）';
      setId = 'random-35';
    } else {
      const targetSet = questionSets.find((s) => s.setId === selectedSetId);
      if (!targetSet) return;
      picked = [...targetSet.questions].sort((a, b) => a.questionNumber - b.questionNumber);
      label = targetSet.setLabel;
      setId = targetSet.setId;
    }

    if (picked.length === 0) return;

    setExamQuestions(picked);
    setExamTitle(label);
    setExamSetId(setId);
    setCurrentIndex(0);
    setSelections({});
    setFlaggedIds(new Set());
    setRemainingSeconds(MOCK_EXAM_DURATION_SECONDS);
    setShowSubmitModal(false);
    setResult(null);
    setReviewOnlyWrong(false);
    setExpandedReviewIds(new Set());
    setPhase('running');
  };

  const finalizeExam = () => {
    const elapsed = Math.max(1, MOCK_EXAM_DURATION_SECONDS - remainingSeconds);
    const evaluated = evaluateMockExam({
      questions: examQuestions,
      selections,
      durationSeconds: elapsed,
      setId: examSetId,
      setLabel: examTitle,
    });

    if (evaluated.passed) {
      playPassFanfare(soundEnabled);
    } else {
      playIncorrectSound(soundEnabled);
    }

    setResult(evaluated);
    setShowSubmitModal(false);
    setPhase('result');
    onCompleteMockExam(evaluated, examQuestions);
  };

  const toggleFlag = (qId: string) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const toggleReviewExpand = (qId: string) => {
    setExpandedReviewIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  // ============================================================
  // 1. 模試選択画面
  // ============================================================
  if (phase === 'setup') {
    return (
      <div className="stack">
        <div className="page-header">
          <div>
            <h1 className="page-title">本番模擬試験</h1>
            <p className="page-subtitle">
              本試験と同じ5肢択一・制限時間120分で実戦演習。3科目それぞれ60%以上で合格判定します。
            </p>
          </div>
        </div>

        {/* 合格基準アナウンス */}
        <section
          className="card"
          style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent-border)' }}
        >
          <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
            <AlertTriangle size={20} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 13.5 }}>
              <strong>乙4試験の合否判定ルール（足切りに注意）</strong>
              <div style={{ marginTop: 4, color: 'var(--text-secondary)' }}>
                法令（15問）・物理化学（10問）・性質消火（10問）の<strong>全3科目すべてで60%以上</strong>が必要です。総合正答率が高くても、1科目でも60%未満の場合は不合格となります。
              </div>
            </div>
          </div>
        </section>

        {/* 模試セット選択 */}
        <section className="card stack">
          <h2 className="card-title" style={{ margin: 0 }}>
            受験する模試セットを選択
          </h2>

          <div className="stack" style={{ gap: 10 }}>
            {questionSets.map((set) => {
              const isSelected = selectedSetId === set.setId;
              return (
                <button
                  key={set.setId}
                  type="button"
                  className={`choice-btn ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedSetId(set.setId)}
                >
                  <div style={{ flex: 1 }}>
                    <div className="row-between">
                      <strong style={{ fontSize: 15 }}>{set.setLabel}</strong>
                      <span className="badge badge-accent tabular-nums">
                        全 {set.questions.length} 問
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {set.description}
                    </div>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              className={`choice-btn ${selectedSetId === 'random-35' ? 'selected' : ''}`}
              onClick={() => setSelectedSetId('random-35')}
            >
              <div style={{ flex: 1 }}>
                <div className="row-between">
                  <strong style={{ fontSize: 15 }} className="row">
                    <Shuffle size={16} style={{ color: 'var(--accent)' }} />
                    <span>ランダム実力模試（全問題から35問構成）</span>
                  </strong>
                  <span className="badge">法令15・物化10・性消10</span>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                  全年度・予想問題プールから本番と同じ科目比率でランダム出題します。
                </div>
              </div>
            </button>
          </div>

          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-primary" onClick={startMockExam}>
              <Play size={16} /> 120分タイマーで試験を開始する
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================
  // 2. 受験中画面
  // ============================================================
  if (phase === 'running') {
    const q = examQuestions[currentIndex];
    const answeredCount = Object.keys(selections).length;
    const unansweredCount = examQuestions.length - answeredCount;
    const isFlagged = flaggedIds.has(q.id);
    const isUrgent = remainingSeconds <= 600;
    const subjectBadgeClass =
      q.subject === 'law' ? 'badge-law' : q.subject === 'physics_chemistry' ? 'badge-pc' : 'badge-pe';

    return (
      <div className="stack">
        {/* 試験ヘッダーバー */}
        <div className="card row-between" style={{ padding: '12px 16px' }}>
          <div>
            <strong style={{ fontSize: 15 }}>{examTitle}</strong>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              解答済 {answeredCount} / {examQuestions.length} 問（見直しフラグ {flaggedIds.size}）
            </div>
          </div>

          <div className="row" style={{ gap: 10 }}>
            <div
              className={`badge tabular-nums ${isUrgent ? 'badge-fail' : 'badge-accent'}`}
              style={{ fontSize: 15, padding: '6px 12px' }}
            >
              <Clock size={15} />
              <span>残り {formatDuration(remainingSeconds)}</span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowSubmitModal(true)}
            >
              <Send size={14} /> 採点して提出
            </button>
          </div>
        </div>

        {/* 問題カード */}
        <article className="question-box">
          <div className="row-between">
            <div className="row" style={{ gap: 6 }}>
              <span className="badge badge-accent tabular-nums">
                問 {currentIndex + 1} / {examQuestions.length}
              </span>
              <span className={`badge ${subjectBadgeClass}`}>
                {SUBJECT_META[q.subject].shortName}
              </span>
              <span className="badge">{q.subCategory}</span>
            </div>

            <button
              type="button"
              className={`btn btn-sm ${isFlagged ? 'btn-primary' : ''}`}
              onClick={() => toggleFlag(q.id)}
            >
              <Flag size={14} fill={isFlagged ? 'currentColor' : 'none'} />
              <span>{isFlagged ? '見直し中' : '見直しフラグ'}</span>
            </button>
          </div>

          <div className="question-text">
            <RichText text={q.questionText} />
          </div>

          <div className="choice-list">
            {q.choices.map((choice, idx) => {
              const choiceIdx = idx as 0 | 1 | 2 | 3 | 4;
              const isSelected = selections[q.id] === choiceIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`choice-btn ${isSelected ? 'selected' : ''}`}
                  onClick={() =>
                    setSelections((prev) => ({
                      ...prev,
                      [q.id]: choiceIdx,
                    }))
                  }
                >
                  <span className="choice-num">{CHOICE_LABELS[idx]}</span>
                  <span>
                    <RichText text={choice} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="row-between" style={{ marginTop: 20 }}>
            <button
              type="button"
              className="btn"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            >
              前の問題
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={currentIndex + 1 >= examQuestions.length}
              onClick={() =>
                setCurrentIndex((prev) => Math.min(examQuestions.length - 1, prev + 1))
              }
            >
              次の問題
            </button>
          </div>
        </article>

        {/* 問題番号パレット */}
        <section className="card">
          <div className="row-between" style={{ marginBottom: 10 }}>
            <strong style={{ fontSize: 14 }}>問題番号パレット（タップで移動）</strong>
            <div className="row" style={{ fontSize: 11.5, color: 'var(--text-muted)', gap: 10 }}>
              <span>● 黄ドット＝見直しフラグ</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setPhase('setup')}
              >
                試験を中断
              </button>
            </div>
          </div>
          <div className="palette-grid">
            {examQuestions.map((item, idx) => {
              const answered = selections[item.id] !== undefined;
              const current = idx === currentIndex;
              const flagged = flaggedIds.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`palette-cell tabular-nums ${current ? 'current' : answered ? 'answered' : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                  title={`問${idx + 1} (${SUBJECT_META[item.subject].shortName})`}
                >
                  {idx + 1}
                  {flagged && <span className="palette-flag-dot" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* 提出確認モーダル */}
        {showSubmitModal && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <div className="modal-card stack">
              <h3 style={{ margin: 0 }}>模擬試験を提出して採点しますか？</h3>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
                解答済み：{answeredCount} / {examQuestions.length} 問
                {unansweredCount > 0 && (
                  <strong style={{ display: 'block', color: 'var(--fail-color)', marginTop: 6 }}>
                    ※ 未解答が {unansweredCount} 問あります（未解答は不正解となります）。
                  </strong>
                )}
                {flaggedIds.size > 0 && (
                  <span style={{ display: 'block', marginTop: 4 }}>
                    見直しフラグ付きの問題が {flaggedIds.size} 問あります。
                  </span>
                )}
              </p>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowSubmitModal(false)}
                >
                  試験に戻る
                </button>
                <button type="button" className="btn btn-primary" onClick={finalizeExam}>
                  採点結果を見る
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================
  // 3. 採点結果・全問復習画面
  // ============================================================
  if (!result) return null;

  const failedSubjects = SUBJECT_ORDER.filter((s) => !result.subjectScores[s].passed);
  const reviewItems = examQuestions
    .map((q, idx) => {
      const detail = result.answers.find((a) => a.questionId === q.id);
      return {
        q,
        index: idx,
        selectedIndex: detail?.selectedIndex ?? null,
        isCorrect: detail?.isCorrect ?? false,
      };
    })
    .filter((item) => (!reviewOnlyWrong ? true : !item.isCorrect));

  return (
    <div className="stack">
      {/* 合否判定バナー */}
      <section
        className="card"
        style={{
          borderWidth: 2,
          borderColor: result.passed ? 'var(--pass-color)' : 'var(--fail-color)',
          background: result.passed ? 'var(--pass-bg)' : 'var(--fail-bg)',
        }}
      >
        <div className="row-between">
          <div className="row" style={{ gap: 14 }}>
            {result.passed ? (
              <Award size={44} style={{ color: 'var(--pass-color)', flexShrink: 0 }} />
            ) : (
              <XCircle size={44} style={{ color: 'var(--fail-color)', flexShrink: 0 }} />
            )}
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.85 }}>{result.setLabel}</div>
              <h2
                style={{
                  margin: '2px 0 4px',
                  fontSize: 24,
                  color: result.passed ? 'var(--pass-color)' : 'var(--fail-color)',
                }}
              >
                {result.passed ? '合格基準クリア！' : '不合格（基準未達科目あり）'}
              </h2>
              <div style={{ fontSize: 13.5 }}>
                総合 {result.totalCorrect} / {result.totalQuestions} 問正解（{result.overallAccuracy}%）
                ・ 所要時間 {formatDuration(result.durationSeconds)}
              </div>
            </div>
          </div>

          <button type="button" className="btn" onClick={() => setPhase('setup')}>
            <RotateCcw size={15} /> 別の模試を受ける
          </button>
        </div>

        {!result.passed && failedSubjects.length > 0 && (
          <div
            style={{
              marginTop: 14,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'var(--bg-surface)',
              border: '1px solid var(--fail-border)',
              fontSize: 13.5,
              color: 'var(--fail-color)',
              fontWeight: 700,
            }}
          >
            60%未満の科目：
            {failedSubjects
              .map((s) => `${SUBJECT_META[s].shortName}（${result.subjectScores[s].accuracy}%）`)
              .join('、')}
            — 乙4は1科目でも60%未満だと不合格となるため、下記復習リストで重点補強しましょう。
          </div>
        )}
      </section>

      {/* 3科目別スコア詳細 */}
      <section className="grid-3">
        {SUBJECT_ORDER.map((s) => {
          const score = result.subjectScores[s];
          const meta = SUBJECT_META[s];
          return (
            <div key={s} className="card">
              <div className="row-between" style={{ marginBottom: 6 }}>
                <strong>{meta.shortName}</strong>
                <span className={`badge ${score.passed ? 'badge-pass' : 'badge-fail'}`}>
                  {score.passed ? '60%以上 合格' : '60%未満 不合格'}
                </span>
              </div>
              <div className="row-between" style={{ alignItems: 'baseline', marginBottom: 14 }}>
                <span className="tabular-nums" style={{ fontSize: 26, fontWeight: 900 }}>
                  {score.accuracy}%
                </span>
                <span className="tabular-nums" style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                  {score.correctCount} / {score.totalCount} 問正解
                </span>
              </div>
              <div className="meter-track">
                <span className="meter-pass-tag">60%</span>
                <div className="meter-pass-line" />
                <div
                  className="meter-fill"
                  style={{
                    width: `${Math.min(100, score.accuracy)}%`,
                    background: score.passed ? 'var(--pass-color)' : 'var(--fail-color)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* 全問復習セクション */}
      <section className="card stack">
        <div className="row-between">
          <h3 className="card-title" style={{ margin: 0 }}>
            解答と全選択肢の復習（{reviewItems.length}問）
          </h3>
          <div className="row" style={{ gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${!reviewOnlyWrong ? 'btn-primary' : ''}`}
              onClick={() => setReviewOnlyWrong(false)}
            >
              すべて表示
            </button>
            <button
              type="button"
              className={`btn btn-sm ${reviewOnlyWrong ? 'btn-primary' : ''}`}
              onClick={() => setReviewOnlyWrong(true)}
            >
              不正解のみ表示
            </button>
          </div>
        </div>

        <div className="stack" style={{ gap: 10 }}>
          {reviewItems.map(({ q, index, selectedIndex, isCorrect }) => {
            const expanded = expandedReviewIds.has(q.id);
            const isBookmarked = bookmarkSet.has(q.id);
            return (
              <div
                key={q.id}
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: 12,
                  padding: '12px 14px',
                  background: 'var(--bg-page)',
                }}
              >
                <div
                  className="row-between"
                  style={{ cursor: 'pointer' }}
                  onClick={() => toggleReviewExpand(q.id)}
                >
                  <div className="row" style={{ gap: 8, flex: 1 }}>
                    {isCorrect ? (
                      <CheckCircle2 size={18} style={{ color: 'var(--pass-color)', flexShrink: 0 }} />
                    ) : (
                      <XCircle size={18} style={{ color: 'var(--fail-color)', flexShrink: 0 }} />
                    )}
                    <strong className="tabular-nums" style={{ fontSize: 13.5 }}>
                      問{index + 1}
                    </strong>
                    <span className="badge">{SUBJECT_META[q.subject].shortName}</span>
                    <span style={{ fontSize: 13.5, flex: 1 }}>
                      <RichText
                        text={
                          q.questionText.length > 56
                            ? `${q.questionText.slice(0, 56)}…`
                            : q.questionText
                        }
                      />
                    </span>
                  </div>

                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBookmark(q.id);
                      }}
                      title="ブックマーク切替"
                    >
                      <Bookmark
                        size={15}
                        color={isBookmarked ? 'var(--accent)' : 'currentColor'}
                        fill={isBookmarked ? 'var(--accent)' : 'none'}
                      />
                    </button>
                    {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </div>

                {expanded && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 8 }}>
                      <RichText text={q.questionText} />
                    </div>
                    <QuestionExplanation question={q} selectedIndex={selectedIndex} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
