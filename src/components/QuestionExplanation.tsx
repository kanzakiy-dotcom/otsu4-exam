import { CheckCircle2, XCircle } from 'lucide-react';
import { CHOICE_LABELS } from '../constants/exam';
import type { Question } from '../types/exam';
import { RichText } from './RichText';

interface QuestionExplanationProps {
  question: Question;
  selectedIndex: 0 | 1 | 2 | 3 | 4 | null;
}

/**
 * 全体の要点解説＋全5選択肢ごとの丁寧な正誤解説パネル
 */
export function QuestionExplanation({ question, selectedIndex }: QuestionExplanationProps) {
  const isCorrect = selectedIndex === question.correctIndex;

  return (
    <div className="explanation-panel">
      <div className="row-between" style={{ marginBottom: 10 }}>
        <div className="row" style={{ gap: 8 }}>
          {selectedIndex === null ? (
            <span className="badge badge-fail">未解答（不正解）</span>
          ) : isCorrect ? (
            <span className="badge badge-pass">
              <CheckCircle2 size={14} /> 正解！
            </span>
          ) : (
            <span className="badge badge-fail">
              <XCircle size={14} /> 不正解
            </span>
          )}
          <strong style={{ fontSize: 14 }}>
            正解は【選択肢 {CHOICE_LABELS[question.correctIndex]}】
          </strong>
        </div>
        {selectedIndex !== null && !isCorrect && (
          <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            あなたの選択：選択肢 {CHOICE_LABELS[selectedIndex]}
          </span>
        )}
      </div>

      {/* 全体の要点解説 */}
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: 10,
          padding: '12px 14px',
          marginBottom: 14,
          fontSize: 14,
          lineHeight: 1.7,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--accent)', marginBottom: 4 }}>
          全体の要点解説
        </div>
        <RichText text={question.explanation} />
      </div>

      {/* 全5選択肢の詳細解説 */}
      <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-secondary)', marginBottom: 8 }}>
        全5選択肢の詳しい解説
      </div>
      <div className="stack" style={{ gap: 8 }}>
        {question.choices.map((choiceText, idx) => {
          const isAnswer = idx === question.correctIndex;
          const isUserWrong = selectedIndex === idx && !isAnswer;
          return (
            <div
              key={idx}
              className={`choice-exp-item ${isAnswer ? 'is-correct' : ''}`}
              style={
                isUserWrong
                  ? { borderColor: 'var(--fail-border)', background: 'var(--fail-bg)' }
                  : undefined
              }
            >
              <div className="row" style={{ gap: 6, marginBottom: 4 }}>
                <strong style={{ fontSize: 13 }}>選択肢 {CHOICE_LABELS[idx]}</strong>
                {isAnswer && <span className="badge badge-pass">正解</span>}
                {isUserWrong && <span className="badge badge-fail">あなたの選択</span>}
              </div>
              <div
                style={{
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                  marginBottom: 4,
                  paddingBottom: 4,
                  borderBottom: '1px dashed var(--border-color)',
                }}
              >
                <RichText text={choiceText} />
              </div>
              <div>
                <RichText text={question.choiceExplanations[idx]} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
