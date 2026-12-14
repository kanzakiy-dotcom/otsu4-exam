import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  Globe,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StoredAppData, UserSettings } from '../types/exam';
import { playCorrectSound, playIncorrectSound } from '../utils/sound';
import {
  serializeAppDataForExport,
  validateAndNormalizeStoredData,
} from '../utils/storage';

interface SettingsViewProps {
  appData: StoredAppData;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onImportData: (data: StoredAppData) => void;
  onResetHistory: () => void;
}

/**
 * 設定・データ管理画面
 * 試験日・ダークモード・効果音・JSONエクスポート/インポート・初期化確認モーダル・スマホ＆静的公開ガイド
 */
export function SettingsView({
  appData,
  onUpdateSettings,
  onImportData,
  onResetHistory,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [showResetModal, setShowResetModal] = useState<boolean>(false);

  const { settings } = appData;

  const handleExportJson = () => {
    const json = serializeAppDataForExport(appData);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `otsu4-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'success',
      text: `バックアップファイル（otsu4-backup-${dateStamp}.json）をダウンロードしました。`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = validateAndNormalizeStoredData(parsed);
      if (!result.ok) {
        setStatusMessage({ type: 'error', text: `インポート失敗：${result.error}` });
      } else {
        onImportData(result.data);
        setStatusMessage({
          type: 'success',
          text: `学習データを復元しました（解答履歴 ${result.data.answerRecords.length}件・模試 ${result.data.mockExamResults.length}回・ブックマーク ${result.data.bookmarks.length}件）。`,
        });
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'インポート失敗：JSONファイルの読み取りに失敗しました。正しいバックアップファイルか確認してください。',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">設定・データ管理</h1>
          <p className="page-subtitle">
            試験日や外観のカスタマイズ、PC⇔スマホ間の学習履歴移行、スマホでの利用手順を確認できます。
          </p>
        </div>
      </div>

      {/* 基本設定 */}
      <section className="card stack">
        <h2 className="card-title" style={{ margin: 0 }}>
          学習・表示設定
        </h2>

        <div className="grid-2">
          <label className="stack" style={{ gap: 6 }}>
            <span className="row" style={{ fontSize: 13.5, fontWeight: 700, gap: 6 }}>
              <Calendar size={15} style={{ color: 'var(--accent)' }} />
              <span>本番試験日</span>
            </span>
            <input
              type="date"
              className="input"
              value={settings.examDate}
              onChange={(e) => {
                if (e.target.value) onUpdateSettings({ examDate: e.target.value });
              }}
            />
          </label>

          <label className="stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 13.5, fontWeight: 700 }}>1日の目標演習数（問）</span>
            <input
              type="number"
              min={5}
              max={100}
              className="input"
              value={settings.dailyGoalCount}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 1 && v <= 200) {
                  onUpdateSettings({ dailyGoalCount: Math.round(v) });
                }
              }}
            />
          </label>
        </div>

        <div
          className="row-between"
          style={{ paddingTop: 12, borderTop: '1px solid var(--border-color)' }}
        >
          <div>
            <strong>カラーテーマ</strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              夜間の勉強には目に優しいダークモードがおすすめです。
            </div>
          </div>
          <div className="row">
            <button
              type="button"
              className={`btn btn-sm ${settings.theme === 'light' ? 'btn-primary' : ''}`}
              onClick={() => onUpdateSettings({ theme: 'light' })}
            >
              <Sun size={14} /> ライト
            </button>
            <button
              type="button"
              className={`btn btn-sm ${settings.theme === 'dark' ? 'btn-primary' : ''}`}
              onClick={() => onUpdateSettings({ theme: 'dark' })}
            >
              <Moon size={14} /> ダーク
            </button>
          </div>
        </div>

        <div
          className="row-between"
          style={{ paddingTop: 12, borderTop: '1px solid var(--border-color)' }}
        >
          <div>
            <strong>正解・不正解の効果音（Web Audio API）</strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              通勤・通学中など音を出せない環境ではOFFにできます。
            </div>
          </div>
          <div className="row">
            <button
              type="button"
              className={`btn btn-sm ${settings.soundEnabled ? 'btn-primary' : ''}`}
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            >
              {settings.soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{settings.soundEnabled ? '効果音 ON' : '効果音 OFF'}</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => playCorrectSound(true)}
            >
              正解音テスト
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => playIncorrectSound(true)}
            >
              不正解音テスト
            </button>
          </div>
        </div>
      </section>

      {/* バックアップ・移行・初期化 */}
      <section className="card stack">
        <h2 className="card-title" style={{ margin: 0 }}>
          学習履歴のバックアップ・PC⇔スマホ移行
        </h2>
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          現在の記録：解答履歴 <strong>{appData.answerRecords.length}</strong>件 ／ 模擬試験{' '}
          <strong>{appData.mockExamResults.length}</strong>回 ／ ブックマーク{' '}
          <strong>{appData.bookmarks.length}</strong>件（ブラウザ内に自動保存）
        </p>

        {statusMessage && (
          <div
            className="row"
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              background: statusMessage.type === 'success' ? 'var(--pass-bg)' : 'var(--fail-bg)',
              color: statusMessage.type === 'success' ? 'var(--pass-color)' : 'var(--fail-color)',
              border: `1px solid ${
                statusMessage.type === 'success' ? 'var(--pass-border)' : 'var(--fail-border)'
              }`,
              fontSize: 13.5,
              fontWeight: 700,
            }}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 size={16} />
            ) : (
              <AlertTriangle size={16} />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="row">
          <button type="button" className="btn btn-primary" onClick={handleExportJson}>
            <Download size={16} /> JSONでエクスポート
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} /> JSONからインポート
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <button
            type="button"
            className="btn btn-danger"
            style={{ marginLeft: 'auto' }}
            onClick={() => setShowResetModal(true)}
          >
            <Trash2 size={16} /> 学習履歴を初期化
          </button>
        </div>
      </section>

      {/* スマホ接続＆エックスサーバー公開ガイド */}
      <div className="grid-2">
        <section className="card stack">
          <h2 className="card-title" style={{ margin: 0 }}>
            <Smartphone size={18} style={{ color: 'var(--accent)' }} />
            <span>スマホから自宅PCの開発サーバーを開く手順</span>
          </h2>
          <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.75 }}>
            <li>PCとスマートフォンを同じWi-Fiネットワークに接続します。</li>
            <li>PCのターミナルで下記コマンドを実行して起動します。</li>
          </ol>
          <div className="code-block">cd d:\GRAVITY\otsu4-exam{'\n'}npm run dev:host</div>
          <ol start={3} style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.75 }}>
            <li>
              表示される <code>Network: http://192.168.x.x:5173/</code> のURLをスマホのブラウザで開きます。
            </li>
            <li>
              Safariの「共有 → ホーム画面に追加」またはChromeの「アプリをインストール」で、スマホアプリのように全画面で快適に学習できます。
            </li>
          </ol>
        </section>

        <section className="card stack">
          <h2 className="card-title" style={{ margin: 0 }}>
            <Globe size={18} style={{ color: 'var(--accent)' }} />
            <span>エックスサーバー等への静的公開ガイド</span>
          </h2>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
            本アプリは相対パス設定（<code>base: &apos;./&apos;</code>）済みのため、サーバーの任意サブディレクトリ（例：<code>https://example.com/otsu4/</code>）にそのまま配置できます。
          </p>
          <div className="code-block">npm run build</div>
          <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.75 }}>
            <li>
              上記コマンドで生成される <code>dist/</code> フォルダの中身をすべてFTP／ファイルマネージャでアップロードします。
            </li>
            <li>
              <strong>個人利用の保護</strong>：エックスサーバーの「アクセス制限（Basic認証）」機能で該当フォルダにID・パスワードを設定すると、外出先のスマホからもHTTPS通信で安全に自分専用として使えます。
            </li>
          </ol>
        </section>
      </div>

      {/* 利用上の注意・プライバシーポリシー（公開時向け） */}
      <section className="card stack">
        <h2 className="card-title" style={{ margin: 0 }}>
          <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
          <span>利用上の注意（免責事項）・プライバシーポリシー</span>
        </h2>
        <div className="stack" style={{ gap: 10, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
          <p style={{ margin: 0 }}>
            <strong>【利用規約・免責事項】</strong>
            本アプリは乙種第4類危険物取扱者試験の学習補助を目的としたオリジナル問題・要点まとめを収録しています。消防法や政令等の改正により最新の試験基準と異なる場合があるため、最終的な法令・試験要項は必ず一般財団法人 消防試験研究センターおよび関係官庁の公式発表をご確認ください。本アプリの利用により生じたいかなる損害についても運営者は責任を負いかねます。
          </p>
          <p style={{ margin: 0 }}>
            <strong>【プライバシーポリシー・データの取り扱い】</strong>
            本アプリは外部データベースや解析トラッカーを使用せず、解答履歴・模擬試験結果・ブックマーク・設定値はすべてご利用端末のブラウザ内（<code>localStorage</code>）のみに保存されます。個人データや学習記録が外部サーバーへ送信されることはありません。
          </p>
        </div>
      </section>

      {/* 履歴初期化 確認モーダル */}
      {showResetModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card stack">
            <div className="row" style={{ gap: 10 }}>
              <AlertTriangle size={24} style={{ color: 'var(--fail-color)' }} />
              <h3 style={{ margin: 0 }}>学習履歴をすべて初期化しますか？</h3>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              これまでの解答履歴・模擬試験の結果・ブックマークがすべて消去されます。この操作は元に戻せません。必要であれば事前に「JSONでエクスポート」を行ってください。
            </p>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setShowResetModal(false)}>
                キャンセル
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  onResetHistory();
                  setShowResetModal(false);
                  setStatusMessage({
                    type: 'success',
                    text: '学習履歴を初期化しました。',
                  });
                }}
              >
                初期化する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
