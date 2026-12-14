import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  Eye,
  EyeOff,
  Flame,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';
import { SUBJECT_META } from '../constants/exam';
import type { ExtinguisherSuitability, StudyGuideData } from '../types/exam';

interface StudyGuideViewProps {
  guide: StudyGuideData;
}

type GuideTab = 'substances' | 'extinguishers' | 'calculations' | 'laws';

/**
 * 要点まとめ資料画面（これ一つで暗記できる資料集）
 * ①第4類品名・性状比較表（赤シート風・暗記隠しモードON/OFF＆個別クリック表示）
 * ②消火設備・消火剤適合表
 * ③計算問題の解き方ガイド
 * ④最新法令ポイント＆語呂合わせチートシート
 */
export function StudyGuideView({ guide }: StudyGuideViewProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('substances');
  const [redSheetMode, setRedSheetMode] = useState<boolean>(false);
  const [revealedCells, setRevealedCells] = useState<Set<string>>(new Set());
  const [openSolutions, setOpenSolutions] = useState<Set<string>>(new Set());
  const [searchText, setSearchText] = useState<string>('');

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

  /** 赤シート対象セルのレンダリングヘルパー */
  const renderMaskCell = (cellKey: string, content: React.ReactNode) => {
    if (!redSheetMode) {
      return <span>{content}</span>;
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
        {content}
      </span>
    );
  };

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
          赤シート暗記モードON中：赤く隠れた箇所をクリック／タップすると個別に答えが表示されます！
        </div>
      )}

      {/* 4タブ切り替え */}
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'substances' ? 'active' : ''}`}
          onClick={() => setActiveTab('substances')}
        >
          <Flame size={15} /> ①第4類 品名・性状比較表
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'extinguishers' ? 'active' : ''}`}
          onClick={() => setActiveTab('extinguishers')}
        >
          <BookOpen size={15} /> ②消火設備・消火剤適合表
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'calculations' ? 'active' : ''}`}
          onClick={() => setActiveTab('calculations')}
        >
          <Calculator size={15} /> ③計算問題の解き方
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'laws' ? 'active' : ''}`}
          onClick={() => setActiveTab('laws')}
        >
          <Scale size={15} /> ④最新法令＆語呂合わせ
        </button>
      </div>

      {/* ① 第4類品名・性状比較表 */}
      {activeTab === 'substances' && (
        <section className="stack">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>品名区分</th>
                  <th>指定数量</th>
                  <th>引火点基準</th>
                  <th>発火点目安</th>
                  <th>水溶性・比重</th>
                  <th>代表物質</th>
                  <th>試験の暗記ポイント</th>
                </tr>
              </thead>
              <tbody>
                {guide.substances.map((row) => (
                  <tr key={row.id}>
                    <td style={{ fontWeight: 800, whiteSpace: 'nowrap' }}>{row.categoryName}</td>
                    <td style={{ whiteSpace: 'nowrap', fontWeight: 800 }}>
                      {renderMaskCell(`${row.id}-qty`, row.designatedQuantity)}
                    </td>
                    <td>{renderMaskCell(`${row.id}-fp`, row.flashPointRange)}</td>
                    <td>{renderMaskCell(`${row.id}-ip`, row.ignitionPointRange)}</td>
                    <td>
                      <div>{renderMaskCell(`${row.id}-ws`, row.waterSolubility)}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                        液比重：{renderMaskCell(`${row.id}-sg`, row.specificGravity)}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        蒸気比重：{row.vaporDensity}
                      </div>
                    </td>
                    <td>
                      {renderMaskCell(
                        `${row.id}-ex`,
                        <div className="row" style={{ gap: 4 }}>
                          {row.examples.map((ex) => (
                            <span key={ex} className="badge" style={{ fontSize: 11.5 }}>
                              {ex}
                            </span>
                          ))}
                        </div>,
                      )}
                    </td>
                    <td style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                      {renderMaskCell(`${row.id}-kp`, row.keyPoints)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            ※ スマホでは表を左右にスクロールして全項目を確認できます。暗記テストには右上の「赤シート暗記モード」をご活用ください。
          </div>
        </section>
      )}

      {/* ② 消火設備・消火剤適合表 */}
      {activeTab === 'extinguishers' && (
        <section className="stack">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>消火設備・消火剤</th>
                  <th>種別</th>
                  <th style={{ textAlign: 'center' }}>第4類（非水溶性）</th>
                  <th style={{ textAlign: 'center' }}>第4類（水溶性）</th>
                  <th style={{ textAlign: 'center' }}>電気火災</th>
                  <th>主な消火作用</th>
                  <th>ひっかけ注意・補足</th>
                </tr>
              </thead>
              <tbody>
                {guide.extinguishers.map((row) => (
                  <tr key={row.id}>
                    <td style={{ fontWeight: 800 }}>{row.name}</td>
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
                    <td style={{ fontSize: 12.5 }}>{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="row" style={{ gap: 12, fontSize: 12.5, color: 'var(--text-secondary)' }}>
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
                    <h2 style={{ margin: 0, fontSize: 17 }}>{calc.title}</h2>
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
                      {calc.formulaNote}
                    </div>
                  )}
                </div>

                {/* 解き方ステップ */}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 6 }}>解き方の手順</div>
                  <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, lineHeight: 1.7 }}>
                    {calc.steps.map((step, i) => (
                      <li key={i}>{step}</li>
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
                  <p style={{ margin: 0, fontSize: 14 }}>{calc.exampleProblem}</p>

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
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                      <div style={{ fontWeight: 900, color: 'var(--pass-color)', fontSize: 15 }}>
                        答え：{calc.exampleAnswer}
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
                      {calc.pitfalls.join(' ／ ')}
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
                    <strong style={{ fontSize: 15 }}>{topic.title}</strong>
                    {topic.badge && <span className="badge badge-accent">{topic.badge}</span>}
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>{topic.summary}</p>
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
                    {topic.examTip}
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
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.target}</span>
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
                      ※ {item.note}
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
