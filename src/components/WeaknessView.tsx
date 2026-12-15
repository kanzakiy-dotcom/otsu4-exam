import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { CHOICE_LABELS, SUBJECT_META, SUBJECT_ORDER } from '../constants/exam';
import type { AnswerRecord, Question, SubjectId } from '../types/exam';
import {
  buildQuestionPerformanceMap,
  calcPercent,
  getWeakQuestions,
} from '../utils/analytics';
import { playCorrectSound, playIncorrectSound } from '../utils/sound';
import { QuestionExplanation } from './QuestionExplanation';
import { RichText } from './RichText';

interface WeaknessViewProps {
  questions: Question[];
  answerRecords: AnswerRecord[];
  bookmarks: string[];
  soundEnabled: boolean;
  onToggleBookmark: (questionId: string) => void;
  onRecordAnswer: (question: Question, selectedIndex: 0 | 1 | 2 | 3 | 4, mode: 'weakness') => void;
}

type WeaknessTab = 'weak' | 'bookmarked' | 'combined';

/**
 * 弱点リベンジモード
 * 直近不正解または累計正答率60%未満の問題、およびブックマーク問題を集中演習
 */
export function WeaknessView({
  questions,
  answerRecords,
  bookmarks,
  soundEnabled,
  onToggleBookmark,
  onRecordAnswer,
}: WeaknessViewProps) {
  const [activeTab, setActiveTab] = useState<WeaknessTab>('weak');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');

  // 集中演習セッション状態
  const [sessionList, setSessionList] = useState<Question[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<0 | 1 | 2 | 3 | 4 | null>(null);
  const [sessionScore, setSessionScore] = useState({ correct: 0, total: 0 });
  const [finished, setFinished] = useState(false);

  const perfMap = useMemo(() => buildQuestionPerformanceMap(answerRecords), [answerRecords]);
  const weakQuestions = useMemo(
    () => getWeakQuestions(questions, answerRecords),
    [questions, answerRecords],
  );
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const bookmarkedQuestions = useMemo(
    () => questions.filter((q) => bookmarkSet.has(q.id)),
    [questions, bookmarkSet],
  );

  const combinedQuestions = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of weakQuestions) map.set(q.id, q);
    for (const q of bookmarkedQuestions) map.set(q.id, q);
    return Array.from(map.values());
  }, [weakQuestions, bookmarkedQuestions]);

  const targetQuestions = useMemo(() => {
    const base =
      activeTab === 'weak'
        ? weakQuestions
        : activeTab === 'bookmarked'
          ? bookmarkedQuestions
          : combinedQuestions;
    return subjectFilter === 'all' ? base : base.filter((q) => q.subject === subjectFilter);
  }, [activeTab, weakQuestions, bookmarkedQuestions, combinedQuestions, subjectFilter]);

  const startRevenge = (list: Question[]) => {
    if (list.length === 0) return;
    setSessionList(list);
    setCurrentIndex(0);
    setSelectedIndex(null);
    setSessionScore({ correct: 0, total: 0 });
    setFinished(false);
  };

  const handleSelect = (idx: 0 | 1 | 2 | 3 | 4) => {
    if (!sessionList || selectedIndex !== null) return;
    const q = sessionList[currentIndex];
    const isCorrect = idx === q.correctIndex;
    setSelectedIndex(idx);
    setSessionScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
    if (isCorrect) playCorrectSound(soundEnabled);
    else playIncorrectSound(soundEnabled);
    onRecordAnswer(q, idx, 'weakness');
  };

  // セッション完了画面
  if (sessionList && finished) {
    const accuracy = calcPercent(sessionScore.correct, sessionScore.total);
    return (
      <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
        <Sparkles size={44} style={{ color: 'var(--accent)', marginBottom: 10 }} />
        <h2 style={{ margin: '0 0 8px' }}>弱点リベンジ完了！</h2>
        <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)' }}>
          {sessionScore.correct} / {sessionScore.total} 問正解（正答率 {accuracy}%）
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setSessionList(null);
              setFinished(false);
            }}
          >
            弱点一覧に戻る
          </button>
        </div>
      </div>
    );
  }

  // 演習中画面
  if (sessionList) {
    const q = sessionList[currentIndex];
    const isBookmarked = bookmarkSet.has(q.id);
    const perf = perfMap[q.id];

    return (
      <div className="stack">
        <div className="row-between">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setSessionList(null);
              setSelectedIndex(null);
            }}
          >
            <ArrowLeft size={15} /> 一覧に戻る
          </button>
          <span className="badge badge-fail tabular-nums">
            リベンジ {currentIndex + 1} / {sessionList.length} 問
          </span>
        </div>

        <article className="question-box">
          <div className="row-between">
            <div className="row" style={{ gap: 6 }}>
              <span className="badge">{SUBJECT_META[q.subject].shortName}</span>
              <span className="badge">{q.subCategory}</span>
              {perf && (
                <span className="badge badge-fail tabular-nums">
                  これまでの正答率 {perf.accuracy}%（{perf.correctCount}/{perf.attempts}）
                </span>
              )}
            </div>
            <button
              type="button"
              className={`btn btn-sm ${isBookmarked ? 'btn-primary' : ''}`}
              onClick={() => onToggleBookmark(q.id)}
            >
              <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? '解除' : '保存'}</span>
            </button>
          </div>

          <div className="question-text">
            <RichText text={q.questionText} />
          </div>

          <div className="choice-list">
            {q.choices.map((choice, idx) => {
              const choiceIdx = idx as 0 | 1 | 2 | 3 | 4;
              let cls = '';
              if (selectedIndex !== null) {
                if (choiceIdx === q.correctIndex) cls = 'correct';
                else if (choiceIdx === selectedIndex) cls = 'wrong';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  className={`choice-btn ${cls}`}
                  disabled={selectedIndex !== null}
                  onClick={() => handleSelect(choiceIdx)}
                >
                  <span className="choice-num">{CHOICE_LABELS[idx]}</span>
                  <span>
                    <RichText text={choice} />
                  </span>
                </button>
              );
            })}
          </div>

          {selectedIndex !== null && (
            <>
              <QuestionExplanation question={q} selectedIndex={selectedIndex} />
              <div className="row" style={{ justifyContent: 'flex-end', marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (currentIndex + 1 >= sessionList.length) {
                      setFinished(true);
                    } else {
                      setCurrentIndex((prev) => prev + 1);
                      setSelectedIndex(null);
                    }
                  }}
                >
                  <span>
                    {currentIndex + 1 >= sessionList.length ? '結果をみる' : '次の弱点問題へ'}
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

  // 一覧・開始画面
  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">弱点リベンジ</h1>
          <p className="page-subtitle">
            直近で間違えた問題・正答率60%未満の苦手問題とブックマーク問題を集中克服します。
          </p>
        </div>
      </div>

      <div className="row-between">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'weak' ? 'active' : ''}`}
            onClick={() => setActiveTab('weak')}
          >
            <RotateCcw size={15} /> 苦手問題（{weakQuestions.length}）
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'bookmarked' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookmarked')}
          >
            <Bookmark size={15} /> ブックマーク（{bookmarkedQuestions.length}）
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'combined' ? 'active' : ''}`}
            onClick={() => setActiveTab('combined')}
          >
            すべてまとめて（{combinedQuestions.length}）
          </button>
        </div>

        <select
          className="select"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value as SubjectId | 'all')}
        >
          <option value="all">全3科目</option>
          {SUBJECT_ORDER.map((s) => (
            <option key={s} value={s}>
              {SUBJECT_META[s].shortName}のみ
            </option>
          ))}
        </select>
      </div>

      {targetQuestions.length === 0 ? (
        <div className="card empty-state">
          <CheckCircle2 size={42} style={{ color: 'var(--pass-color)', marginBottom: 10 }} />
          <h3 style={{ margin: '0 0 6px', color: 'var(--text-primary)' }}>
            該当する問題はありません
          </h3>
          <p style={{ margin: 0, fontSize: 13.5 }}>
            {activeTab === 'weak'
              ? '現在、苦手判定の問題はゼロです！1問1答や本番模試で新しい問題に挑戦しましょう。'
              : 'ブックマークされた問題はまだありません。演習画面のブックマークボタンで保存できます。'}
          </p>
        </div>
      ) : (
        <section className="card stack">
          <div className="row-between">
            <strong>対象問題：{targetQuestions.length} 問</strong>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => startRevenge(targetQuestions)}
            >
              <Play size={16} /> この {targetQuestions.length} 問を集中リベンジ
            </button>
          </div>

          <div className="stack" style={{ gap: 8 }}>
            {targetQuestions.map((q) => {
              const perf = perfMap[q.id];
              const isBookmarked = bookmarkSet.has(q.id);
              return (
                <div
                  key={q.id}
                  className="row-between"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-page)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row" style={{ gap: 6, marginBottom: 4 }}>
                      <span className="badge">{SUBJECT_META[q.subject].shortName}</span>
                      <span className="badge">{q.subCategory}</span>
                      {perf ? (
                        <span className="badge badge-fail tabular-nums">
                          正答率 {perf.accuracy}%（{perf.correctCount}/{perf.attempts}）
                        </span>
                      ) : (
                        <span className="badge">未解答</span>
                      )}
                    </div>
                    <div style={{ fontSize: 13.5 }}>
                      <RichText
                        text={
                          q.questionText.length > 72
                            ? `${q.questionText.slice(0, 72)}…`
                            : q.questionText
                        }
                      />
                    </div>
                  </div>

                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onToggleBookmark(q.id)}
                      title="ブックマーク切替"
                    >
                      <Bookmark
                        size={15}
                        color={isBookmarked ? 'var(--accent)' : 'currentColor'}
                        fill={isBookmarked ? 'var(--accent)' : 'none'}
                      />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => startRevenge([q])}
                    >
                      解く
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
