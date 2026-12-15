import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  Eye,
  EyeOff,
  Flame,
  LayoutGrid,
  Scale,
  Search,
  Sparkles,
  Table2,
} from 'lucide-react';
import { SUBJECT_META } from '../constants/exam';
import type { ExtinguisherSuitability, StudyGuideData } from '../types/exam';
import { RichText } from './RichText';

interface StudyGuideViewProps {
  guide: StudyGuideData;
}

type GuideTab = 'substances' | 'extinguishers' | 'calculations' | 'laws';
type TableDisplayMode = 'card' | 'table';

/**
 * 要点まとめ資料画面（これ一つで暗記できる資料集）
 * ①第4類品名・性状比較（スマホ最適化カード／コンパクト一覧表切替＋赤シート暗記モード）
 * ②消火設備・消火剤適合（スマホ最適化カード／コンパクト一覧表切替＋赤シート暗記モード）
 * ③計算問題の解き方ガイド
 * ④最新法令ポイント＆語呂合わせチートシート
 */
export function StudyGuideView({ guide }: StudyGuideViewProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('substances');
  const [redSheetMode, setRedSheetMode] = useState<boolean>(false);
  const [revealedCells, setRevealedCells] = useState<Set<string>>(new Set());
  const [openSolutions, setOpenSolutions] = useState<Set<string>>(new Set());
  const [searchText, setSearchText] = useState<string>('');
  // スマホ幅（Galaxy S23 Ultra等）では横スクロール不要のカード表示を初期選択、PCでは一覧表を初期選択
  const [displayMode, setDisplayMode] = useState<TableDisplayMode>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 768 ? 'card' : 'table',
  );

  const toggleRevealCell = (cellKey: string) => {
    if (!redSheetMode) return;
    setRevealedCells((prev) => {
      const next = new Set(prev);
      if (next.has(cellKey)) next.delete(cellKey);
      else next.add(cellKey);
      return next;
    });
  };

  const toggleRedSheet = () => {
    setRedSheetMode((prev) => {
      const next = !prev;
      if (next) {
        // 赤シートON時はいったんすべて隠す
        setRevealedCells(new Set());
      }
      return next;
    });
  };

  const toggleSolution = (calcId: string) => {
    setOpenSolutions((prev) => {
      const next = new Set(prev);
      if (next.has(calcId)) next.delete(calcId);
      else next.add(calcId);
      return next;
    });
  };

  const query = searchText.trim().toLowerCase();

  const filteredLawTopics = useMemo(() => {
    if (!query) return guide.lawTopics;
    return guide.lawTopics.filter(
      (t) =>
        t.title.toLowerCase().includes(query) ||
        t.summary.toLowerCase().includes(query) ||
        t.details.some((d) => d.toLowerCase().includes(query)),
    );
  }, [guide.lawTopics, query]);

  const filteredMnemonics = useMemo(() => {
    if (!query) return guide.mnemonics;
    return guide.mnemonics.filter(
      (m) =>
        m.category.toLowerCase().includes(query) ||
        m.target.toLowerCase().includes(query) ||
        m.phrase.toLowerCase().includes(query) ||
        m.breakdown.toLowerCase().includes(query),
    );
  }, [guide.mnemonics, query]);

  /** 赤シート対象セルのレンダリングヘルパー（文字列は自動でRichText変換） */
  const renderMaskCell = (cellKey: string, content: React.ReactNode) => {
    const rendered = typeof content === 'string' ? <RichText text={content} /> : content;
    if (!redSheetMode) {
      return <span>{rendered}</span>;
    }
    const isRevealed = revealedCells.has(cellKey);
    return (
      <span
        role="button"
        tabIndex={0}
        className={`red-sheet-cell ${isRevealed ? 'revealed' : 'masked'}`}
        onClick={() => toggleRevealCell(cellKey)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleRevealCell(cellKey);
          }
        }}
        title={isRevealed ? 'タップで再度隠す' : 'タップして答えを表示'}
      >
        {rendered}
      </span>
    );
  };

  /** タブ①②共通：表示形式切替バー（スマホカード／コンパクト表） */
  const renderDisplayModeToggle = () => (
    <div className="row-between guide-toolbar">
      <div className="guide-mode-switch" role="group" aria-label="表示形式の切替">
        <button
          type="button"
          className={`guide-mode-btn ${displayMode === 'card' ? 'active' : ''}`}
          onClick={() => setDisplayMode('card')}
        >
          <LayoutGrid size={14} />
          <span>スマホカード</span>
        </button>
        <button
          type="button"
          className={`guide-mode-btn ${displayMode === 'table' ? 'active' : ''}`}
          onClick={() => setDisplayMode('table')}
        >
          <Table2 size={14} />
          <span>コンパクト表</span>
        </button>
      </div>
      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
        {displayMode === 'card'
          ? '横スクロール不要で1件ずつ暗記できます'
          : '左端を固定したコンパクト表で横比較できます'}
      </span>
    </div>
  );

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">要点暗記資料</h1>
          <p className="page-subtitle">
            第4類の指定数量・性状・消火剤・計算手順・最新法令・語呂合わせを1か所に凝縮しました。
          </p>
        </div>

        {/* 赤シート暗記モードトグル */}
        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${redSheetMode ? 'btn-primary' : ''}`}
            onClick={toggleRedSheet}
            style={
              redSheetMode
                ? { background: 'var(--red-sheet-bg)', borderColor: 'var(--red-sheet-bg)' }
                : undefined
            }
          >
            {redSheetMode ? <EyeOff size={15} /> : <Eye size={15} />}
            <span>赤シート暗記モード：{redSheetMode ? 'ON' : 'OFF'}</span>
          </button>

          {redSheetMode && revealedCells.size > 0 && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setRevealedCells(new Set())}
            >
              すべて再び隠す
            </button>
          )}
        </div>
      </div>

      {redSheetMode && (
        <div
          className="card"
          style={{
            padding: '10px 14px',
            background: 'var(--fail-bg)',
            borderColor: 'var(--fail-border)',
            fontSize: 13,
            color: 'var(--fail-color)',
            fontWeight: 700,
          }}
        >
          赤シート暗記モードON中：赤く隠れた箇所をタップすると個別に答えが表示されます！
        </div>
      )}

      {/* 4タブ切り替え */}
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'substances' ? 'active' : ''}`}
          onClick={() => setActiveTab('substances')}
        >
          <Flame size={15} /> ①第4類 比較
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'extinguishers' ? 'active' : ''}`}
          onClick={() => setActiveTab('extinguishers')}
        >
          <BookOpen size={15} /> ②消火設備
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'calculations' ? 'active' : ''}`}
          onClick={() => setActiveTab('calculations')}
        >
          <Calculator size={15} /> ③計算ガイド
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'laws' ? 'active' : ''}`}
          onClick={() => setActiveTab('laws')}
        >
          <Scale size={15} /> ④法令＆語呂
        </button>
      </div>

      {/* ① 第4類品名・性状比較 */}
      {activeTab === 'substances' && (
        <section className="stack" style={{ gap: 12 }}>
          {renderDisplayModeToggle()}

          {displayMode === 'card' ? (
            <div className="guide-mobile-list">
              {guide.substances.map((row) => (
                <article key={row.id} className="guide-mobile-card">
                  <div className="guide-mobile-card-head">
                    <h3 className="guide-mobile-card-title">
                      <RichText text={row.categoryName} />
                    </h3>
                    <span className="guide-qty-pill">
                      <span className="guide-qty-label">指定数量</span>
                      <strong>{renderMaskCell(`${row.id}-qty`, row.designatedQuantity)}</strong>
                    </span>
                  </div>

                  <div className="guide-spec-grid">
                    <div className="guide-spec-item">
                      <span className="guide-spec-label">引火点基準</span>
                      <div className="guide-spec-value">
                        {renderMaskCell(`${row.id}-fp`, row.flashPointRange)}
                      </div>
                    </div>
                    <div className="guide-spec-item">
                      <span className="guide-spec-label">発火点目安</span>
                      <div className="guide-spec-value">
                        {renderMaskCell(`${row.id}-ip`, row.ignitionPointRange)}
                      </div>
                    </div>
                    <div className="guide-spec-item">
                      <span className="guide-spec-label">水溶性</span>
                      <div className="guide-spec-value">
                        {renderMaskCell(`${row.id}-ws`, row.waterSolubility)}
                      </div>
                    </div>
                    <div className="guide-spec-item">
                      <span className="guide-spec-label">液比重 ／ 蒸気比重</span>
                      <div className="guide-spec-value">
                        <span>{renderMaskCell(`${row.id}-sg`, row.specificGravity)}</span>
                        <span className="guide-spec-sub">
                          {' '}
                          ／ 蒸気 <RichText text={row.vaporDensity} />
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="guide-mobile-section">
                    <span className="guide-spec-label">代表物質</span>
                    <div style={{ marginTop: 4 }}>
                      {renderMaskCell(
                        `${row.id}-ex`,
                        <div className="row" style={{ gap: 4 }}>
                          {row.examples.map((ex) => (
                            <span key={ex} className="badge" style={{ fontSize: 11 }}>
                              <RichText text={ex} />
                            </span>
                          ))}
                        </div>,
                      )}
                    </div>
                  </div>

                  <div className="guide-mobile-note">
                    <span className="guide-spec-label">暗記ポイント</span>
                    <div style={{ marginTop: 2 }}>
                      {renderMaskCell(`${row.id}-kp`, row.keyPoints)}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table data-table-compact guide-table-substances">
                <thead>
                  <tr>
                    <th className="sticky-col">品名区分</th>
                    <th>指定数量</th>
                    <th>引火点</th>
                    <th>発火点</th>
                    <th>水溶性・比重</th>
                    <th>代表物質</th>
                    <th>暗記ポイント</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.substances.map((row) => (
                    <tr key={row.id}>
                      <td className="sticky-col" style={{ fontWeight: 800 }}>
                        <RichText text={row.categoryName} />
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 800 }}>
                        {renderMaskCell(`${row.id}-qty`, row.designatedQuantity)}
                      </td>
                      <td>{renderMaskCell(`${row.id}-fp`, row.flashPointRange)}</td>
                      <td>{renderMaskCell(`${row.id}-ip`, row.ignitionPointRange)}</td>
                      <td>
                        <div>{renderMaskCell(`${row.id}-ws`, row.waterSolubility)}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3 }}>
                          液：{renderMaskCell(`${row.id}-sg`, row.specificGravity)}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          蒸気：<RichText text={row.vaporDensity} />
                        </div>
                      </td>
                      <td>
                        {renderMaskCell(
                          `${row.id}-ex`,
                          <div className="row" style={{ gap: 3 }}>
                            {row.examples.map((ex) => (
                              <span key={ex} className="badge" style={{ fontSize: 10.5, padding: '2px 6px' }}>
                                <RichText text={ex} />
                              </span>
                            ))}
                          </div>,
                        )}
                      </td>
                      <td style={{ lineHeight: 1.55 }}>
                        {renderMaskCell(`${row.id}-kp`, row.keyPoints)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ② 消火設備・消火剤適合 */}
      {activeTab === 'extinguishers' && (
        <section className="stack" style={{ gap: 12 }}>
          {renderDisplayModeToggle()}

          {displayMode === 'card' ? (
            <div className="guide-mobile-list">
              {guide.extinguishers.map((row) => (
                <article key={row.id} className="guide-mobile-card">
                  <div className="guide-mobile-card-head">
                    <h3 className="guide-mobile-card-title">
                      <RichText text={row.name} />
                    </h3>
                    <span className="badge">{row.category}</span>
                  </div>

                  <div className="guide-suit-grid">
                    <div className="guide-suit-cell">
                      <span className="guide-spec-label">第4類 非水溶性</span>
                      <div>
                        {renderMaskCell(
                          `${row.id}-nw`,
                          <SuitabilityBadge value={row.class4NonWaterSoluble} />,
                        )}
                      </div>
                    </div>
                    <div className="guide-suit-cell">
                      <span className="guide-spec-label">第4類 水溶性</span>
                      <div>
                        {renderMaskCell(
                          `${row.id}-w`,
                          <SuitabilityBadge value={row.class4WaterSoluble} />,
                        )}
                      </div>
                    </div>
                    <div className="guide-suit-cell">
                      <span className="guide-spec-label">電気火災</span>
                      <div>
                        {renderMaskCell(
                          `${row.id}-e`,
                          <SuitabilityBadge value={row.electricFire} />,
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="guide-mobile-section">
                    <span className="guide-spec-label">主な消火作用</span>
                    <div className="guide-spec-value" style={{ marginTop: 2 }}>
                      {renderMaskCell(`${row.id}-mech`, row.mechanism)}
                    </div>
                  </div>

                  <div className="guide-mobile-note">
                    <span className="guide-spec-label">ひっかけ注意・補足</span>
                    <div style={{ marginTop: 2 }}>
                      <RichText text={row.notes} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table data-table-compact guide-table-extinguishers">
                <thead>
                  <tr>
                    <th className="sticky-col">消火設備・消火剤</th>
                    <th>種別</th>
                    <th style={{ textAlign: 'center' }}>非水溶</th>
                    <th style={{ textAlign: 'center' }}>水溶性</th>
                    <th style={{ textAlign: 'center' }}>電気</th>
                    <th>主な消火作用</th>
                    <th>ひっかけ注意・補足</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.extinguishers.map((row) => (
                    <tr key={row.id}>
                      <td className="sticky-col" style={{ fontWeight: 800 }}>
                        <RichText text={row.name} />
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{row.category}</td>
                      <td style={{ textAlign: 'center' }}>
                        {renderMaskCell(
                          `${row.id}-nw`,
                          <SuitabilityBadge value={row.class4NonWaterSoluble} />,
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {renderMaskCell(
                          `${row.id}-w`,
                          <SuitabilityBadge value={row.class4WaterSoluble} />,
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {renderMaskCell(`${row.id}-e`, <SuitabilityBadge value={row.electricFire} />)}
                      </td>
                      <td>{renderMaskCell(`${row.id}-mech`, row.mechanism)}</td>
                      <td>
                        <RichText text={row.notes} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="row" style={{ gap: 10, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span>
              <strong>◎</strong>：極めて有効
            </span>
            <span>
              <strong>○</strong>：適応あり
            </span>
            <span>
              <strong>△</strong>：条件付き（耐アルコール泡・霧状限定など）
            </span>
            <span>
              <strong>×</strong>：不適・危険（火災拡大・感電など）
            </span>
          </div>
        </section>
      )}

      {/* ③ 計算問題の解き方ガイド */}
      {activeTab === 'calculations' && (
        <section className="stack">
          {guide.calculations.map((calc) => {
            const isOpen = openSolutions.has(calc.id);
            return (
              <article key={calc.id} className="card stack" style={{ gap: 14 }}>
                <div className="row-between">
                  <div className="row" style={{ gap: 8 }}>
                    <span className="badge badge-accent">{calc.frequency}</span>
                    <span className="badge">{SUBJECT_META[calc.subject].shortName}</span>
                    <h2 style={{ margin: 0, fontSize: 16.5 }}>
                      <RichText text={calc.title} />
                    </h2>
                  </div>
                </div>

                {/* 公式ボックス */}
                <div
                  style={{
                    background: 'var(--accent-soft)',
                    border: '1px solid var(--accent-border)',
                    borderRadius: 10,
                    padding: '12px 14px',
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--accent)' }}>
                    必須公式
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 15, marginTop: 4 }}>
                    {renderMaskCell(`${calc.id}-formula`, calc.formula)}
                  </div>
                  {calc.formulaNote && (
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                      <RichText text={calc.formulaNote} />
                    </div>
                  )}
                </div>

                {/* 解き方ステップ */}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 6 }}>解き方の手順</div>
                  <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, lineHeight: 1.7 }}>
                    {calc.steps.map((step, i) => (
                      <li key={i}>
                        <RichText text={step} />
                      </li>
                    ))}
                  </ol>
                </div>

                {/* 例題＆開閉式解説 */}
                <div
                  style={{
                    background: 'var(--bg-subtle)',
                    borderRadius: 10,
                    padding: '13px 15px',
                  }}
                >
                  <div className="row-between" style={{ marginBottom: 6 }}>
                    <strong style={{ fontSize: 13.5 }}>例題チャレンジ</strong>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => toggleSolution(calc.id)}
                    >
                      {isOpen ? '途中式と答えを隠す' : '途中式と答えを見る'}
                    </button>
                  </div>
                  <p style={{ margin: 0, fontSize: 14 }}>
                    <RichText text={calc.exampleProblem} />
                  </p>

                  {isOpen && (
                    <div
                      style={{
                        marginTop: 12,
                        paddingTop: 10,
                        borderTop: '1px dashed var(--border-strong)',
                      }}
                    >
                      <ul style={{ margin: '0 0 8px', paddingLeft: 18, fontSize: 13.5 }}>
                        {calc.exampleSolution.map((line, i) => (
                          <li key={i}>
                            <RichText text={line} />
                          </li>
                        ))}
                      </ul>
                      <div style={{ fontWeight: 900, color: 'var(--pass-color)', fontSize: 15 }}>
                        答え：<RichText text={calc.exampleAnswer} />
                      </div>
                    </div>
                  )}
                </div>

                {/* ひっかけ注意点 */}
                {calc.pitfalls.length > 0 && (
                  <div className="row" style={{ alignItems: 'flex-start', gap: 8, fontSize: 13 }}>
                    <AlertCircle
                      size={16}
                      style={{ color: 'var(--warn-color)', flexShrink: 0, marginTop: 3 }}
                    />
                    <div>
                      <strong style={{ color: 'var(--warn-color)' }}>よくあるミス・注意点：</strong>
                      <RichText text={calc.pitfalls.join(' ／ ')} />
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* ④ 最新法令ポイント＆語呂合わせチートシート */}
      {activeTab === 'laws' && (
        <section className="stack">
          {/* キーワード検索 */}
          <div className="row" style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="search"
              className="input"
              style={{ width: '100%', paddingLeft: 36 }}
              placeholder="キーワードで法令・語呂合わせを検索（例：指定数量、保安距離、特殊引火物、改正）"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>

          {/* 最新法令・頻出ポイント */}
          <div className="stack" style={{ gap: 12 }}>
            <h2 className="card-title" style={{ margin: 0 }}>
              <Scale size={18} style={{ color: 'var(--accent)' }} />
              <span>最新法令・超頻出ポイント（{filteredLawTopics.length}件）</span>
            </h2>

            <div className="grid-2">
              {filteredLawTopics.map((topic) => (
                <article key={topic.id} className="card stack" style={{ gap: 10 }}>
                  <div className="row-between">
                    <strong style={{ fontSize: 15 }}>
                      <RichText text={topic.title} />
                    </strong>
                    {topic.badge && <span className="badge badge-accent">{topic.badge}</span>}
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>
                    <RichText text={topic.summary} />
                  </p>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.65 }}>
                    {topic.details.map((d, idx) => (
                      <li key={idx}>{renderMaskCell(`${topic.id}-d-${idx}`, d)}</li>
                    ))}
                  </ul>
                  <div
                    style={{
                      fontSize: 12.5,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--bg-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <strong>試験での狙われどころ：</strong>
                    <RichText text={topic.examTip} />
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* 語呂合わせチートシート */}
          <div className="stack" style={{ gap: 12 }}>
            <h2 className="card-title" style={{ margin: 0 }}>
              <Sparkles size={18} style={{ color: 'var(--accent)' }} />
              <span>試験直前 語呂合わせチートシート（{filteredMnemonics.length}件）</span>
            </h2>

            <div className="grid-2">
              {filteredMnemonics.map((item) => (
                <article key={item.id} className="card stack" style={{ gap: 8 }}>
                  <div className="row-between">
                    <span className="badge badge-pe">{item.category}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      <RichText text={item.target} />
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 16,
                      fontWeight: 900,
                      color: 'var(--accent)',
                      lineHeight: 1.5,
                    }}
                  >
                    {renderMaskCell(`${item.id}-phrase`, item.phrase)}
                  </div>
                  <div style={{ fontSize: 13 }}>
                    {renderMaskCell(`${item.id}-break`, item.breakdown)}
                  </div>
                  {item.note && (
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      ※ <RichText text={item.note} />
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function SuitabilityBadge({ value }: { value: ExtinguisherSuitability }) {
  const cls =
    value === '◎'
      ? 'suit-double'
      : value === '○'
        ? 'suit-ok'
        : value === '△'
          ? 'suit-tri'
          : 'suit-ng';
  return <span className={`suit-badge ${cls}`}>{value}</span>;
}
