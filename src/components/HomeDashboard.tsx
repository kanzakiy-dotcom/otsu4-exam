import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  RotateCcw,
  Target,
  Zap,
} from 'lucide-react';
import { SUBJECT_META, SUBJECT_ORDER } from '../constants/exam';
import type { AnswerRecord, AppView, MockExamResult, Question, UserSettings } from '../types/exam';
import {
  buildActivityHeatmap,
  calculateDaysUntilExam,
  calculateStreak,
  calculateSubjectStats,
  getWeakQuestions,
} from '../utils/analytics';

interface HomeDashboardProps {
  questions: Question[];
  answerRecords: AnswerRecord[];
  mockExamResults: MockExamResult[];
  bookmarks: string[];
  settings: UserSettings;
  onNavigate: (view: AppView) => void;
}

/**
 * ホーム画面（ダッシュボード）
 * 試験日カウントダウン、連続学習ストリーク、直近12週間ヒートマップ、3科目60%達成メーター、クイック開始
 */
export function HomeDashboard({
  questions,
  answerRecords,
  mockExamResults,
  bookmarks,
  settings,
  onNavigate,
}: HomeDashboardProps) {
  const daysLeft = calculateDaysUntilExam(settings.examDate);
  const streak = calculateStreak(answerRecords);
  const heatmap = buildActivityHeatmap(answerRecords, 12);
  const subjectStats = calculateSubjectStats(questions, answerRecords);
  const weakQuestions = getWeakQuestions(questions, answerRecords);

  const allSubjectsPassing = SUBJECT_ORDER.every((s) => subjectStats[s].meetsPassLine);
  const totalUniqueAttempted = SUBJECT_ORDER.reduce(
    (sum, s) => sum + subjectStats[s].attemptedUniqueQuestions,
    0,
  );
  const goalRatio = Math.min(100, Math.round((streak.todayCount / settings.dailyGoalCount) * 100));
  const latestMock = mockExamResults[0] ?? null;

  return (
    <div className="stack">
      {/* ヒーロー：試験日カウントダウン＆ストリーク */}
      <section className="hero-banner">
        <div>
          <div className="row" style={{ gap: 6, marginBottom: 6, opacity: 0.92, fontSize: 13 }}>
            <Calendar size={15} />
            <span>目標試験日：{settings.examDate}</span>
          </div>
          <div className="hero-countdown">
            <span style={{ fontSize: 15, fontWeight: 700 }}>本番まで</span>
            <span className="hero-days-num tabular-nums">
              {daysLeft >= 0 ? daysLeft : 0}
            </span>
            <span style={{ fontSize: 17, fontWeight: 800 }}>
              {daysLeft > 0 ? '日' : daysLeft === 0 ? '日（本日！）' : '日（経過）'}
            </span>
          </div>
          <p style={{ margin: '8px 0 0', fontSize: 13.5, opacity: 0.9 }}>
            3科目すべて60%以上で合格。毎日のコツコツ演習で確実に突破しましょう。
          </p>
        </div>

        <div className="hero-meta-boxes">
          <div className="hero-stat-pill">
            <div className="hero-stat-label">連続学習ストリーク</div>
            <div className="hero-stat-value tabular-nums">
              <Flame size={18} style={{ verticalAlign: '-3px', marginRight: 4 }} />
              {streak.currentStreak}日
            </div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>最長 {streak.longestStreak}日</div>
          </div>

          <div className="hero-stat-pill">
            <div className="hero-stat-label">本日の演習</div>
            <div className="hero-stat-value tabular-nums">
              {streak.todayCount} / {settings.dailyGoalCount}問
            </div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>目標達成率 {goalRatio}%</div>
          </div>

          <div className="hero-stat-pill">
            <div className="hero-stat-label">収録問題カバー</div>
            <div className="hero-stat-value tabular-nums">
              {totalUniqueAttempted} / {questions.length}
            </div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>
              累計解答 {answerRecords.length}回
            </div>
          </div>
        </div>
      </section>

      {/* クイック開始ボタン 4種 */}
      <section>
        <div className="grid-4">
          <button type="button" className="quick-card" onClick={() => onNavigate('drill')}>
            <div className="quick-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              <Zap size={20} />
            </div>
            <strong style={{ fontSize: 15 }}>スキマ1問1答</strong>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              科目・ジャンル・タグ別に即時解説付きで演習
            </span>
          </button>

          <button type="button" className="quick-card" onClick={() => onNavigate('mock')}>
            <div className="quick-icon" style={{ background: 'var(--law-soft)', color: 'var(--law-color)' }}>
              <ClipboardCheck size={20} />
            </div>
            <strong style={{ fontSize: 15 }}>本番模擬試験</strong>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              35問・120分タイマー＆科目別60%合否判定
            </span>
          </button>

          <button type="button" className="quick-card" onClick={() => onNavigate('weakness')}>
            <div className="quick-icon" style={{ background: 'var(--fail-bg)', color: 'var(--fail-color)' }}>
              <RotateCcw size={20} />
            </div>
            <div className="row-between" style={{ width: '100%' }}>
              <strong style={{ fontSize: 15 }}>弱点リベンジ</strong>
              <span className="badge badge-fail tabular-nums">
                苦手 {weakQuestions.length} / ★{bookmarks.length}
              </span>
            </div>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              間違えた問題とブックマークを集中攻略
            </span>
          </button>

          <button type="button" className="quick-card" onClick={() => onNavigate('guide')}>
            <div className="quick-icon" style={{ background: 'var(--pc-soft)', color: 'var(--pc-color)' }}>
              <BookOpen size={20} />
            </div>
            <strong style={{ fontSize: 15 }}>要点暗記資料</strong>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              赤シート隠し表・消火剤・計算手順・語呂合わせ
            </span>
          </button>
        </div>
      </section>

      {/* 3科目 合格ライン60%達成メーター */}
      <section className="card">
        <div className="row-between" style={{ marginBottom: 14 }}>
          <h2 className="card-title" style={{ margin: 0 }}>
            <Target size={19} style={{ color: 'var(--accent)' }} />
            <span>3科目別 合格ライン（60%）達成状況</span>
          </h2>
          {allSubjectsPassing ? (
            <span className="badge badge-pass">
              <CheckCircle2 size={14} /> 全3科目 合格圏内！
            </span>
          ) : (
            <span className="badge">全3科目で60%以上が合格条件</span>
          )}
        </div>

        <div className="grid-3">
          {SUBJECT_ORDER.map((subjectId) => {
            const meta = SUBJECT_META[subjectId];
            const stat = subjectStats[subjectId];
            const barColor =
              stat.attemptedUniqueQuestions === 0
                ? 'var(--border-strong)'
                : stat.meetsPassLine
                  ? 'var(--pass-color)'
                  : 'var(--fail-color)';

            return (
              <div
                key={subjectId}
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '15px',
                  background: 'var(--bg-page)',
                }}
              >
                <div className="row-between" style={{ marginBottom: 6 }}>
                  <strong style={{ fontSize: 14.5 }}>{meta.shortName}</strong>
                  <span
                    className={`badge ${
                      stat.attemptedUniqueQuestions === 0
                        ? ''
                        : stat.meetsPassLine
                          ? 'badge-pass'
                          : 'badge-fail'
                    }`}
                  >
                    {stat.attemptedUniqueQuestions === 0
                      ? '未演習'
                      : stat.meetsPassLine
                        ? '60%達成'
                        : '要強化'}
                  </span>
                </div>

                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
                  本番 {meta.examQuestionCount}問中 {meta.passQuestionCount}問以上で合格
                </div>

                <div className="meter-track">
                  <span className="meter-pass-tag">60%</span>
                  <div className="meter-pass-line" />
                  <div
                    className="meter-fill"
                    style={{
                      width: `${Math.min(100, stat.latestAccuracy)}%`,
                      background: barColor,
                    }}
                  />
                </div>

                <div className="row-between" style={{ fontSize: 12.5, marginTop: 8 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    演習済 {stat.attemptedUniqueQuestions}/{stat.totalQuestions}問
                  </span>
                  <strong className="tabular-nums" style={{ fontSize: 16, color: barColor }}>
                    {stat.attemptedUniqueQuestions > 0 ? `${stat.latestAccuracy}%` : '--'}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 下段：直近12週間ヒートマップ ＋ 最新模試サマリー */}
      <div className="grid-2">
        <section className="card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h2 className="card-title" style={{ margin: 0 }}>
              <Calendar size={18} style={{ color: 'var(--accent)' }} />
              <span>学習カレンダー（直近12週間）</span>
            </h2>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              学習日数 {streak.activeDaysCount}日
            </span>
          </div>

          <div className="heatmap-wrap">
            <div className="heatmap-grid" role="img" aria-label="直近12週間の日別学習量ヒートマップ">
              <div className="heatmap-weekdays">
                <span>日</span>
                <span></span>
                <span>火</span>
                <span></span>
                <span>木</span>
                <span></span>
                <span>土</span>
              </div>
              {heatmap.map((week, wIdx) => (
                <div key={wIdx} className="heatmap-col">
                  {week.map((day) => (
                    <div
                      key={day.dateKey}
                      className={`heatmap-cell ${day.level > 0 ? `l${day.level}` : ''} ${
                        day.isToday ? 'today' : ''
                      }`}
                      title={`${day.label}（${day.dateKey}）：${day.count}問演習`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div
            className="row"
            style={{ justifyContent: 'flex-end', fontSize: 11, color: 'var(--text-muted)', marginTop: 10, gap: 5 }}
          >
            <span>少</span>
            <span className="heatmap-cell" />
            <span className="heatmap-cell l1" />
            <span className="heatmap-cell l2" />
            <span className="heatmap-cell l3" />
            <span className="heatmap-cell l4" />
            <span>多</span>
          </div>
        </section>

        <section className="card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h2 className="card-title" style={{ margin: 0 }}>
              <Award size={18} style={{ color: 'var(--accent)' }} />
              <span>直近の本番模試結果</span>
            </h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onNavigate('analytics')}
            >
              詳細分析へ
            </button>
          </div>

          {latestMock ? (
            <div className="stack" style={{ gap: 12 }}>
              <div className="row-between">
                <div>
                  <strong>{latestMock.setLabel}</strong>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {new Date(latestMock.takenAt).toLocaleString('ja-JP')}
                  </div>
                </div>
                <span className={`badge ${latestMock.passed ? 'badge-pass' : 'badge-fail'}`}>
                  {latestMock.passed ? '合格基準達成' : '不合格（60%未満科目あり）'}
                </span>
              </div>

              <div className="grid-3" style={{ gap: 8 }}>
                {SUBJECT_ORDER.map((s) => {
                  const sc = latestMock.subjectScores[s];
                  return (
                    <div
                      key={s}
                      style={{
                        background: 'var(--bg-subtle)',
                        borderRadius: 10,
                        padding: '8px 10px',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        {SUBJECT_META[s].shortName}
                      </div>
                      <strong
                        className="tabular-nums"
                        style={{
                          fontSize: 16,
                          color: sc.passed ? 'var(--pass-color)' : 'var(--fail-color)',
                        }}
                      >
                        {sc.accuracy}%
                      </strong>
                      <div className="tabular-nums" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {sc.correctCount}/{sc.totalCount}問
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '18px 10px' }}>
              <p style={{ margin: '0 0 12px', fontSize: 13.5 }}>
                まだ模擬試験の記録がありません。35問の本番形式で現在の実力を測ってみましょう。
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('mock')}>
                本番模擬試験に挑戦する
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
