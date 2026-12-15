import { Fragment } from 'react';

/** 下付きUnicode特殊文字 → 通常ASCII文字の変換表 */
const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '₊': '+',
  '₋': '-',
  '₍': '(',
  '₎': ')',
};

/** 上付きUnicode特殊文字 → 通常ASCII文字の変換表 */
const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
  '⁽': '(',
  '⁾': ')',
};

export interface RichTextToken {
  type: 'text' | 'sub' | 'sup';
  value: string;
}

/**
 * Android/Galaxy等のフォントで文字化けしやすいUnicode上付き・下付き数字および特殊記号を、
 * 通常の半角数字＋HTML <sub>/<sup> 用トークンへ安全に分解する。
 */
export function parseRichTextTokens(input: string): RichTextToken[] {
  if (!input) return [];

  // 環境によって表示が崩れやすい大丸(U+25EF)を標準の白丸(U+25CB)へ統一
  const normalized = input.replace(/\u25EF/g, '○');
  const tokens: RichTextToken[] = [];

  for (const ch of normalized) {
    let type: RichTextToken['type'] = 'text';
    let value = ch;

    if (SUBSCRIPT_MAP[ch] !== undefined) {
      type = 'sub';
      value = SUBSCRIPT_MAP[ch];
    } else if (SUPERSCRIPT_MAP[ch] !== undefined) {
      type = 'sup';
      value = SUPERSCRIPT_MAP[ch];
    }

    const last = tokens[tokens.length - 1];
    if (last && last.type === type) {
      last.value += value;
    } else {
      tokens.push({ type, value });
    }
  }

  return tokens;
}

interface RichTextProps {
  text: string;
}

/**
 * 化学式（CO2, C2H5OH）・指数（1.0×10^5 Pa）・添字（T1, V2）・単位（m^2）などを
 * どのスマホ／PC端末でも文字化けせずに綺麗に表示するコンポーネント。
 */
export function RichText({ text }: RichTextProps) {
  const tokens = parseRichTextTokens(text);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.type === 'sub') {
          return (
            <sub key={idx} className="rt-sub">
              {token.value}
            </sub>
          );
        }
        if (token.type === 'sup') {
          return (
            <sup key={idx} className="rt-sup">
              {token.value}
            </sup>
          );
        }
        return <Fragment key={idx}>{token.value}</Fragment>;
      })}
    </>
  );
}
