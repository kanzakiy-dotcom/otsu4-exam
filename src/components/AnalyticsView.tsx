import { useMemo, useState } from 'react';
import { ArrowUpDown, BarChart3, CalendarDays, TrendingUp } from 'lucide-react';
import { SUBJECT_META, SUBJECT_ORDER } from '../constants/exam';
import type {
  AnswerRecord,
  MockExamResult,
  Question,
  QuestionSetMeta,
  SubjectId,
} from '../types/exam';
import {
  calculateSetStats,
  calculateSubCategoryStats,
  calculateSubjectStats,
  formatDuration,
} from '../utils/analytics';

interface AnalyticsViewProps {
  questions: Question[];
  questionSets: QuestionSetMeta[];
  answerRecords: AnswerRecord[];
  mockExamResults: MockExamResult[];
}

type AnalyticsTab = 'genre' | 'sets';
type SortKey = 'weakness' | 'subject' | 'attempts';

/**
 * 集計・分析画面
 * ジャンル別集計（3科目＋細分類ジャンル・60%ライン比較・弱点順ソート）と
 * 年代別・セット別集計（進捗率・正答率・軽量SVG模試スコア履歴グラフ）を提供
 */
export function AnalyticsView({
  questions,
  questionSets,
  answerRecords,
  mockExamResults,
}: AnalyticsViewProps) {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('genre');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('weakness');

  const subjectStats = useMemo(
    () => calculateSubjectStats(questions, answerRecords),
    [questions, answerRecords],
  );
  const subCategoryStats = useMemo(
    () => calculateSubCategoryStats(questions, answerRecords),
    [questions, answerRecords],
  );
  const setStats = useMemo(
    () => calculateSetStats(questionSets, answerRecords, mockExamResults),
    [questionSets, answerRecords, mockExamResults],
  );

  const filteredSubStats = useMemo(() => {
    const base =
      subjectFilter === 'all'
        ? subCategoryStats
        : subCategoryStats.filter((s) => s.subject === subjectFilter);

    return [...base].sort((a, b) => {
      if (sortBy === 'weakness') {
        // 演習済みかつ正答率が低いものを最優先、未演習はその次
        const aUnattempted = a.attemptedUniqueQuestions === 0;
        const bUnattempted = b.attemptedUniqueQuestions === 0;
        if (aUnattempted !== bUnattempted) return aUnattempted ? 1 : -1;
        if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
        return b.totalQuestions - a.totalQuestions;
      }
      if (sortBy === 'attempts') {
        return b.totalAttempts - a.totalAttempts;
      }
      // subject順
      const orderDiff = SUBJECT_ORDER.indexOf(a.subject) - SUBJECT_ORDER.indexOf(b.subject);
      if (orderDiff !== 0) return orderDiff;
      return a.subCategory.localeCompare(b.subCategory, 'ja');
    });
  }, [subCategoryStats, subjectFilter, sortBy]);

  // SVGグラフ用：古い順に最大12回分の模試履歴
  const chartMocks = useMemo(
    () => [...mockExamResults].reverse().slice(-12),
    [mockExamResults],
  );

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">成績・弱点分析</h1>
          <p className="page-subtitle">
            合格ライン60%を基準に、細分類ジャンル別の苦手分野や年度別・模試スコアの伸びを可視化します。
          </p>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'genre' ? 'active' : ''}`}
          onClick={() => setActiveTab('genre')}
        >
          <BarChart3 size={16} /> ジャンル別集計
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'sets' ? 'active' : ''}`}
          onClick={() => setActiveTab('sets')}
        >
          <CalendarDays size={16} /> 年代別・セット別集計
        </button>
      </div>

      {activeTab === 'genre' ? (
        <div className="stack">
          {/* 3科目サマリー */}
          <section className="grid-3">
            {SUBJECT_ORDER.map((s) => {
              const st = subjectStats[s];
              const meta = SUBJECT_META[s];
              return (
                <div key={s} className="card">
                  <div className="row-between" style={{ marginBottom: 4 }}>
                    <strong>{meta.shortName}</strong>
                    <span
                      className={`badge ${
                        st.attemptedUniqueQuestions === 0
                          ? ''
                          : st.meetsPassLine
                            ? 'badge-pass'
                            : 'badge-fail'
                      }`}
                    >
                      {st.attemptedUniqueQuestions === 0
                        ? '未演習'
                        : st.meetsPassLine
                          ? '合格圏'
                          : '60%未満'}
                    </span>
                  </div>
                  <div className="row-between" style={{ alignItems: 'baseline', marginBottom: 14 }}>
                    <span className="tabular-nums" style={{ fontSize: 26, fontWeight: 900 }}>
                      {st.attemptedUniqueQuestions > 0 ? `${st.latestAccuracy}%` : '--'}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      累計 {st.correctAttempts}/{st.totalAttempts}回正解
                    </span>
                  </div>
                  <div className="meter-track">
                    <span className="meter-pass-tag">60%</span>
                    <div className="meter-pass-line" />
                    <div
                      className="meter-fill"
                      style={{
                        width: `${Math.min(100, st.latestAccuracy)}%`,
                        background:
                          st.attemptedUniqueQuestions === 0
                            ? 'var(--border-strong)'
                            : st.meetsPassLine
                              ? 'var(--pass-color)'
                              : 'var(--fail-color)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </section>

          {/* 細分類ジャンル別バー */}
          <section className="card stack">
            <div className="row-between">
              <h2 className="card-title" style={{ margin: 0 }}>
                細分類ジャンル別 正答率（60%合格ライン比較）
              </h2>
              <div className="row" style={{ gap: 8 }}>
                <select
                  className="select"
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value as SubjectId | 'all')}
                >
                  <option value="all">全3科目</option>
                  {SUBJECT_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {SUBJECT_META[s].shortName}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    setSortBy((prev) =>
                      prev === 'weakness' ? 'subject' : prev === 'subject' ? 'attempts' : 'weakness',
                    )
                  }
                >
                  <ArrowUpDown size={14} />
                  <span>
                    並び順：
                    {sortBy === 'weakness'
                      ? '弱点順'
                      : sortBy === 'subject'
                        ? '科目順'
                        : '回答数順'}
                  </span>
                </button>
              </div>
            </div>

            <div className="stack" style={{ gap: 12 }}>
              {filteredSubStats.map((item) => {
                const isUnattempted = item.attemptedUniqueQuestions === 0;
                const fillColor = isUnattempted
                  ? 'var(--border-strong)'
                  : item.meetsPassLine
                    ? 'var(--pass-color)'
                    : 'var(--fail-color)';
                const badgeClass =
                  item.subject === 'law'
                    ? 'badge-law'
                    : item.subject === 'physics_chemistry'
                      ? 'badge-pc'
                      : 'badge-pe';

                return (
                  <div
                    key={`${item.subject}-${item.subCategory}`}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 12,
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-page)',
                    }}
                  >
                    <div className="row-between" style={{ marginBottom: 8 }}>
                      <div className="row" style={{ gap: 8 }}>
                        <span className={`badge ${badgeClass}`}>
                          {SUBJECT_META[item.subject].shortName}
                        </span>
                        <strong style={{ fontSize: 14 }}>{item.subCategory}</strong>
                      </div>
                      <div className="row" style={{ gap: 10 }}>
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          演習 {item.attemptedUniqueQuestions}/{item.totalQuestions}問（延べ
                          {item.totalAttempts}回）
                        </span>
                        <strong
                          className="tabular-nums"
                          style={{
                            fontSize: 15,
                            color: isUnattempted ? 'var(--text-muted)' : fillColor,
                            minWidth: 48,
                            textAlign: 'right',
                          }}
                        >
                          {isUnattempted ? '未演習' : `${item.accuracy}%`}
                        </strong>
                      </div>
                    </div>

                    <div className="meter-track" style={{ margin: '12px 0 2px', height: 10 }}>
                      <span className="meter-pass-tag">60%</span>
                      <div className="meter-pass-line" />
                      <div
                        className="meter-fill"
                        style={{
                          width: `${Math.min(100, item.accuracy)}%`,
                          background: fillColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <div className="stack">
          {/* 年代別・セット別カード */}
          <section className="card stack">
            <h2 className="card-title" style={{ margin: 0 }}>
              年度別・予想模試セット別 進捗＆正答率
            </h2>
            <div className="grid-3">
              {setStats.map((st) => (
                <div
                  key={st.setId}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 12,
                    padding: 16,
                    background: 'var(--bg-page)',
                  }}
                >
                  <div className="row-between" style={{ marginBottom: 6 }}>
                    <strong style={{ fontSize: 15 }}>{st.setLabel}</strong>
                    <span className="badge">
                      {st.sourceType === 'prediction' ? '予想' : `${st.year}年`}
                    </span>
                  </div>

                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 10 }}>
                    進捗：{st.attemptedUniqueQuestions} / {st.totalQuestions}問（{st.progressPercent}%）
                  </div>

                  <div className="meter-track" style={{ height: 8, margin: '0 0 12px' }}>
                    <div
                      className="meter-fill"
                      style={{
                        width: `${Math.min(100, st.progressPercent)}%`,
                        background: 'var(--accent)',
                      }}
                    />
                  </div>

                  <div className="row-between" style={{ fontSize: 13 }}>
                    <span>最新正答率</span>
                    <strong
                      className="tabular-nums"
                      style={{
                        color:
                          st.attemptedUniqueQuestions === 0
                            ? 'var(--text-muted)'
                            : st.latestAccuracy >= 60
                              ? 'var(--pass-color)'
                              : 'var(--fail-color)',
                      }}
                    >
                      {st.attemptedUniqueQuestions > 0 ? `${st.latestAccuracy}%` : '--'}
                    </strong>
                  </div>

                  <div className="row-between" style={{ fontSize: 13, marginTop: 4 }}>
                    <span>模試受験 / 合格</span>
                    <strong className="tabular-nums">
                      {st.mockAttempts}回 / {st.passedMockCount}回合格
                    </strong>
                  </div>

                  {st.bestMockAccuracy !== null && (
                    <div className="row-between" style={{ fontSize: 13, marginTop: 4 }}>
                      <span>模試ベストスコア</span>
                      <strong className="tabular-nums" style={{ color: 'var(--accent)' }}>
                        {st.bestMockAccuracy}%
                      </strong>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 軽量SVG 模試スコア推移グラフ */}
          <section className="card stack">
            <h2 className="card-title" style={{ margin: 0 }}>
              <TrendingUp size={18} style={{ color: 'var(--accent)' }} />
              <span>本番模試スコア推移グラフ</span>
            </h2>

            {chartMocks.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 12px' }}>
                まだ本番模擬試験の受験履歴がありません。模試を1回以上完了すると推移グラフが表示されます。
              </div>
            ) : (
              <>
                <MockScoreSvgChart results={chartMocks} />

                <div className="table-scroll">
                  <table className="data-table data-table-compact" style={{ minWidth: 460 }}>
                    <thead>
                      <tr>
                        <th className="sticky-col">受験日時</th>
                        <th>模試セット</th>
                        <th>法令</th>
                        <th>物化</th>
                        <th>性消</th>
                        <th>総合</th>
                        <th>時間</th>
                        <th>合否</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mockExamResults.map((m) => (
                        <tr key={m.id}>
                          <td className="tabular-nums sticky-col">
                            {new Date(m.takenAt).toLocaleDateString('ja-JP')}
                          </td>
                          <td>{m.setLabel}</td>
                          <td
                            className="tabular-nums"
                            style={{
                              color: m.subjectScores.law.passed
                                ? 'var(--pass-color)'
                                : 'var(--fail-color)',
                              fontWeight: 700,
                            }}
                          >
                            {m.subjectScores.law.accuracy}%
                          </td>
                          <td
                            className="tabular-nums"
                            style={{
                              color: m.subjectScores.physics_chemistry.passed
                                ? 'var(--pass-color)'
                                : 'var(--fail-color)',
                              fontWeight: 700,
                            }}
                          >
                            {m.subjectScores.physics_chemistry.accuracy}%
                          </td>
                          <td
                            className="tabular-nums"
                            style={{
                              color: m.subjectScores.properties_extinguishing.passed
                                ? 'var(--pass-color)'
                                : 'var(--fail-color)',
                              fontWeight: 700,
                            }}
                          >
                            {m.subjectScores.properties_extinguishing.accuracy}%
                          </td>
                          <td className="tabular-nums" style={{ fontWeight: 800 }}>
                            {m.overallAccuracy}% ({m.totalCorrect}/{m.totalQuestions})
                          </td>
                          <td className="tabular-nums">{formatDuration(m.durationSeconds)}</td>
                          <td>
                            <span className={`badge ${m.passed ? 'badge-pass' : 'badge-fail'}`}>
                              {m.passed ? '合格' : '不合格'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

/** 外部ライブラリ不要の軽量SVG折れ線チャート（60%合格ライン付き） */
function MockScoreSvgChart({ results }: { results: MockExamResult[] }) {
  const width = 680;
  const height = 230;
  const padL = 42;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const getX = (idx: number) =>
    results.length <= 1 ? padL + plotW / 2 : padL + (idx / (results.length - 1)) * plotW;
  const getY = (val: number) => padT + ((100 - Math.max(0, Math.min(100, val))) / 100) * plotH;

  const makePath = (values: number[]) =>
    values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`).join(' ');

  const overallPath = makePath(results.map((r) => r.overallAccuracy));
  const lawPath = makePath(results.map((r) => r.subjectScores.law.accuracy));
  const pcPath = makePath(results.map((r) => r.subjectScores.physics_chemistry.accuracy));
  const pePath = makePath(results.map((r) => r.subjectScores.properties_extinguishing.accuracy));

  const y60 = getY(60);

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', maxWidth: 740, height: 'auto', display: 'block' }}
        role="img"
        aria-label="模試スコアの推移グラフ"
      >
        {/* 横グリッド */}
        {[0, 20, 40, 60, 80, 100].map((v) => {
          const y = getY(v);
          return (
            <g key={v}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={v === 60 ? 'var(--fail-color)' : 'var(--border-color)'}
                strokeWidth={v === 60 ? 1.5 : 1}
                strokeDasharray={v === 60 ? '5 4' : undefined}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill={v === 60 ? 'var(--fail-color)' : 'var(--text-muted)'}
                fontWeight={v === 60 ? 700 : 400}
              >
                {v}%
              </text>
            </g>
          );
        })}

        <text x={width - padR - 4} y={y60 - 5} textAnchor="end" fontSize="10" fill="var(--fail-color)" fontWeight="700">
          合格ライン 60%
        </text>

        {/* 各科目ライン */}
        <path d={lawPath} fill="none" stroke="var(--law-color)" strokeWidth="1.8" opacity="0.75" />
        <path d={pcPath} fill="none" stroke="var(--pc-color)" strokeWidth="1.8" opacity="0.75" />
        <path d={pePath} fill="none" stroke="var(--pe-color)" strokeWidth="1.8" opacity="0.75" />

        {/* 総合ライン */}
        <path d={overallPath} fill="none" stroke="var(--accent)" strokeWidth="3" />

        {/* ポイントとX軸ラベル */}
        {results.map((r, i) => {
          const cx = getX(i);
          const cy = getY(r.overallAccuracy);
          return (
            <g key={r.id}>
              <circle
                cx={cx}
                cy={cy}
                r="5"
                fill={r.passed ? 'var(--pass-color)' : 'var(--fail-color)'}
                stroke="var(--bg-surface)"
                strokeWidth="2"
              />
              <text x={cx} y={height - 10} textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">
                第{i + 1}回
              </text>
            </g>
          );
        })}
      </svg>

      <div className="row" style={{ gap: 14, fontSize: 12, marginTop: 8 }}>
        <span style={{ color: 'var(--accent)', fontWeight: 700 }}>━ 総合</span>
        <span style={{ color: 'var(--law-color)' }}>━ 法令</span>
        <span style={{ color: 'var(--pc-color)' }}>━ 物理・化学</span>
        <span style={{ color: 'var(--pe-color)' }}>━ 性質・消火</span>
      </div>
    </div>
  );
}
