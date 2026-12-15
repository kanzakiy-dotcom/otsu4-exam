import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Filter,
  Play,
  RotateCcw,
  Shuffle,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHOICE_LABELS, SUBJECT_META, SUBJECT_ORDER } from '../constants/exam';
import type { AnswerRecord, Question, QuestionSetMeta, SubjectId } from '../types/exam';
import {
  buildQuestionPerformanceMap,
  calcPercent,
  getWeakQuestions,
  shuffleArray,
} from '../utils/analytics';
import { playCorrectSound, playIncorrectSound } from '../utils/sound';
import { QuestionExplanation } from './QuestionExplanation';
import { RichText } from './RichText';

interface DrillViewProps {
  questions: Question[];
  questionSets: QuestionSetMeta[];
  answerRecords: AnswerRecord[];
  bookmarks: string[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onToggleBookmark: (questionId: string) => void;
  onRecordAnswer: (question: Question, selectedIndex: 0 | 1 | 2 | 3 | 4, mode: 'drill' | 'weakness') => void;
}

type StatusFilter = 'all' | 'unanswered' | 'weak' | 'bookmarked';

/**
 * スキマ1問1答モード
 * セット・科目・細分類ジャンル・タグ・状態フィルタで絞り込み、即時正誤判定＋全5選択肢解説を表示
 */
export function DrillView({
  questions,
  questionSets,
  answerRecords,
  bookmarks,
  soundEnabled,
  onToggleSound,
  onToggleBookmark,
  onRecordAnswer,
}: DrillViewProps) {
  const [setIdFilter, setSetIdFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [subCategoryFilter, setSubCategoryFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [shuffleOrder, setShuffleOrder] = useState<boolean>(false);

  // アクティブ演習セッションの状態
  const [sessionQuestions, setSessionQuestions] = useState<Question[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<0 | 1 | 2 | 3 | 4 | null>(null);
  const [sessionStats, setSessionStats] = useState<{ correct: number; total: number }>({
    correct: 0,
    total: 0,
  });
  const [sessionFinished, setSessionFinished] = useState<boolean>(false);

  const perfMap = useMemo(() => buildQuestionPerformanceMap(answerRecords), [answerRecords]);
  const weakIdSet = useMemo(
    () => new Set(getWeakQuestions(questions, answerRecords).map((q) => q.id)),
    [questions, answerRecords],
  );
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  // 選択中の科目に応じた細分類ジャンル候補
  const availableSubCategories = useMemo(() => {
    const pool =
      subjectFilter === 'all' ? questions : questions.filter((q) => q.subject === subjectFilter);
    return Array.from(new Set(pool.map((q) => q.subCategory))).sort((a, b) =>
      a.localeCompare(b, 'ja'),
    );
  }, [questions, subjectFilter]);

  // 全タグ候補（出現数順）
  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of questions) {
      for (const tag of q.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'))
      .map(([tag]) => tag);
  }, [questions]);

  // フィルタ適用済み問題リスト
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (setIdFilter !== 'all' && q.setId !== setIdFilter) return false;
      if (subjectFilter !== 'all' && q.subject !== subjectFilter) return false;
      if (subCategoryFilter !== 'all' && q.subCategory !== subCategoryFilter) return false;
      if (tagFilter !== 'all' && !q.tags.includes(tagFilter)) return false;
      if (statusFilter === 'unanswered' && perfMap[q.id]) return false;
      if (statusFilter === 'weak' && !weakIdSet.has(q.id)) return false;
      if (statusFilter === 'bookmarked' && !bookmarkSet.has(q.id)) return false;
      return true;
    });
  }, [
    questions,
    setIdFilter,
    subjectFilter,
    subCategoryFilter,
    tagFilter,
    statusFilter,
    perfMap,
    weakIdSet,
    bookmarkSet,
  ]);

  const startSession = () => {
    if (filteredQuestions.length === 0) return;
    const list = shuffleOrder ? shuffleArray(filteredQuestions) : [...filteredQuestions];
    setSessionQuestions(list);
    setCurrentIndex(0);
    setSelectedIndex(null);
    setSessionStats({ correct: 0, total: 0 });
    setSessionFinished(false);
  };

  const handleSelectChoice = (idx: 0 | 1 | 2 | 3 | 4) => {
    if (!sessionQuestions || selectedIndex !== null) return;
    const currentQ = sessionQuestions[currentIndex];
    const isCorrect = idx === currentQ.correctIndex;
    setSelectedIndex(idx);
    setSessionStats((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
    if (isCorrect) {
      playCorrectSound(soundEnabled);
    } else {
      playIncorrectSound(soundEnabled);
    }
    onRecordAnswer(currentQ, idx, 'drill');
  };

  const handleNext = () => {
    if (!sessionQuestions) return;
    if (currentIndex + 1 >= sessionQuestions.length) {
      setSessionFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedIndex(null);
    }
  };

  const resetFilters = () => {
    setSetIdFilter('all');
    setSubjectFilter('all');
    setSubCategoryFilter('all');
    setTagFilter('all');
    setStatusFilter('all');
  };

  // セッション終了画面
  if (sessionQuestions && sessionFinished) {
    const accuracy = calcPercent(sessionStats.correct, sessionStats.total);
    return (
      <div className="stack">
        <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
          <CheckCircle2 size={46} style={{ color: 'var(--pass-color)', marginBottom: 10 }} />
          <h2 style={{ margin: '0 0 6px' }}>1問1答セッション完了！</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)' }}>
            おつかれさまでした。学習履歴と正答率グラフに自動反映されています。
          </p>

          <div
            className="row"
            style={{ justifyContent: 'center', gap: 24, marginBottom: 24 }}
          >
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>正答数</div>
              <strong className="tabular-nums" style={{ fontSize: 28 }}>
                {sessionStats.correct} / {sessionStats.total}
              </strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>今回の正答率</div>
              <strong
                className="tabular-nums"
                style={{
                  fontSize: 28,
                  color: accuracy >= 60 ? 'var(--pass-color)' : 'var(--fail-color)',
                }}
              >
                {accuracy}%
              </strong>
            </div>
          </div>

          <div className="row" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={startSession}>
              <RotateCcw size={16} /> 同じ条件でもう一度
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setSessionQuestions(null);
                setSessionFinished(false);
              }}
            >
              条件選択へ戻る
            </button>
          </div>
        </div>
      </div>
    );
  }

  // アクティブ演習画面
  if (sessionQuestions) {
    const q = sessionQuestions[currentIndex];
    const isBookmarked = bookmarkSet.has(q.id);
    const subjectBadgeClass =
      q.subject === 'law' ? 'badge-law' : q.subject === 'physics_chemistry' ? 'badge-pc' : 'badge-pe';
    const progressPercent = Math.round(((currentIndex + (selectedIndex !== null ? 1 : 0)) / sessionQuestions.length) * 100);

    return (
      <div className="stack">
        {/* 上部コントロールバー */}
        <div className="row-between">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setSessionQuestions(null);
              setSelectedIndex(null);
            }}
          >
            <ArrowLeft size={15} /> 条件選択へ戻る
          </button>

          <div className="row" style={{ gap: 8 }}>
            <span className="badge tabular-nums">
              {currentIndex + 1} / {sessionQuestions.length} 問目
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleSound}
              title={soundEnabled ? '効果音ON' : '効果音OFF'}
              aria-label="効果音切替"
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
        </div>

        {/* 進捗バー */}
        <div className="meter-track" style={{ margin: 0, height: 8 }}>
          <div
            className="meter-fill"
            style={{ width: `${progressPercent}%`, background: 'var(--accent)' }}
          />
        </div>

        {/* 問題カード */}
        <article className="question-box">
          <div className="row-between">
            <div className="row" style={{ gap: 6 }}>
              <span className={`badge ${subjectBadgeClass}`}>{SUBJECT_META[q.subject].shortName}</span>
              <span className="badge">{q.subCategory}</span>
              <span className="badge">{q.setLabel}</span>
              <span className="badge">
                難易度：{'★'.repeat(q.difficulty)}
                {'☆'.repeat(3 - q.difficulty)}
              </span>
            </div>

            <button
              type="button"
              className={`btn btn-sm ${isBookmarked ? 'btn-primary' : ''}`}
              onClick={() => onToggleBookmark(q.id)}
              aria-pressed={isBookmarked}
            >
              <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? 'ブックマーク済' : 'ブックマーク'}</span>
            </button>
          </div>

          <div className="question-text">
            Q{currentIndex + 1}. <RichText text={q.questionText} />
          </div>

          <div className="choice-list">
            {q.choices.map((choice, idx) => {
              const choiceIdx = idx as 0 | 1 | 2 | 3 | 4;
              let stateClass = '';
              if (selectedIndex !== null) {
                if (choiceIdx === q.correctIndex) {
                  stateClass = 'correct';
                } else if (choiceIdx === selectedIndex) {
                  stateClass = 'wrong';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  className={`choice-btn ${stateClass}`}
                  disabled={selectedIndex !== null}
                  onClick={() => handleSelectChoice(choiceIdx)}
                >
                  <span className="choice-num">{CHOICE_LABELS[idx]}</span>
                  <span>
                    <RichText text={choice} />
                  </span>
                </button>
              );
            })}
          </div>

          {q.tags.length > 0 && (
            <div className="row" style={{ marginTop: 14, gap: 6 }}>
              {q.tags.map((tag) => (
                <span key={tag} className="badge" style={{ fontSize: 11 }}>
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {selectedIndex !== null && (
            <>
              <QuestionExplanation question={q} selectedIndex={selectedIndex} />
              <div className="row" style={{ justifyContent: 'flex-end', marginTop: 18 }}>
                <button type="button" className="btn btn-primary" onClick={handleNext}>
                  <span>
                    {currentIndex + 1 >= sessionQuestions.length
                      ? '結果サマリーを見る'
                      : '次の問題へ'}
                  </span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}
        </article>
      </div>
    );
  }

  // 条件選択画面
  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">スキマ1問1答</h1>
          <p className="page-subtitle">
            1問ごとに即時正誤判定と全5選択肢の詳しい解説を確認しながらテンポ良く学習できます。
          </p>
        </div>
        <button type="button" className="btn btn-sm" onClick={resetFilters}>
          <RotateCcw size={14} /> フィルタをリセット
        </button>
      </div>

      <section className="card stack">
        <h2 className="card-title" style={{ margin: 0 }}>
          <Filter size={18} style={{ color: 'var(--accent)' }} />
          <span>出題条件を選ぶ</span>
        </h2>

        <div className="grid-2">
          <label className="stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>問題セット（年度・模試）</span>
            <select
              className="select"
              value={setIdFilter}
              onChange={(e) => setSetIdFilter(e.target.value)}
            >
              <option value="all">すべてのセット（計 {questions.length}問）</option>
              {questionSets.map((set) => (
                <option key={set.setId} value={set.setId}>
                  {set.setLabel}（{set.questions.length}問）
                </option>
              ))}
            </select>
          </label>

          <label className="stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>科目</span>
            <select
              className="select"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value as SubjectId | 'all');
                setSubCategoryFilter('all');
              }}
            >
              <option value="all">全3科目</option>
              {SUBJECT_ORDER.map((s) => (
                <option key={s} value={s}>
                  {SUBJECT_META[s].name}
                </option>
              ))}
            </select>
          </label>

          <label className="stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>細分類ジャンル</span>
            <select
              className="select"
              value={subCategoryFilter}
              onChange={(e) => setSubCategoryFilter(e.target.value)}
            >
              <option value="all">すべてのジャンル</option>
              {availableSubCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>学習状態フィルタ</span>
            <select
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="all">すべて</option>
              <option value="unanswered">未回答の問題のみ</option>
              <option value="weak">苦手問題のみ（直近不正解・正答率60%未満）</option>
              <option value="bookmarked">ブックマーク済みのみ</option>
            </select>
          </label>
        </div>

        {/* タグ選択チップ */}
        <div>
          <div
            className="row"
            style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, gap: 6 }}
          >
            <Tag size={14} style={{ color: 'var(--accent)' }} />
            <span>タグで絞り込み</span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${tagFilter === 'all' ? 'btn-primary' : ''}`}
              onClick={() => setTagFilter('all')}
            >
              指定なし
            </button>
            {availableTags.slice(0, 14).map((tag) => (
              <button
                key={tag}
                type="button"
                className={`btn btn-sm ${tagFilter === tag ? 'btn-primary' : ''}`}
                onClick={() => setTagFilter(tag === tagFilter ? 'all' : tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>

        {/* シャッフル切替と開始ボタン */}
        <div
          className="row-between"
          style={{
            paddingTop: 14,
            borderTop: '1px solid var(--border-color)',
          }}
        >
          <label className="row" style={{ cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={shuffleOrder}
              onChange={(e) => setShuffleOrder(e.target.checked)}
            />
            <Shuffle size={15} />
            <span>出題順をシャッフルする</span>
          </label>

          <div className="row">
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              該当問題：<strong className="tabular-nums" style={{ fontSize: 18, color: 'var(--accent)' }}>{filteredQuestions.length}</strong> 問
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={filteredQuestions.length === 0}
              onClick={startSession}
            >
              <Play size={16} /> 演習をスタート
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
