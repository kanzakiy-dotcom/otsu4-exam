import { describe, expect, it } from 'vitest';
import { parseRichTextTokens } from './RichText';

describe('RichText 特殊数字・記号の安全変換テスト', () => {
  it('化学式の下付き数字を通常ASCII数字の sub トークンへ変換する', () => {
    const tokens = parseRichTextTokens('C₂H₅OHとCO₂とH₂O');
    expect(tokens).toEqual([
      { type: 'text', value: 'C' },
      { type: 'sub', value: '2' },
      { type: 'text', value: 'H' },
      { type: 'sub', value: '5' },
      { type: 'text', value: 'OHとCO' },
      { type: 'sub', value: '2' },
      { type: 'text', value: 'とH' },
      { type: 'sub', value: '2' },
      { type: 'text', value: 'O' },
    ]);
  });

  it('指数・単位の上付き数字および連続した上付き文字を sup トークンへ変換する', () => {
    const tokens = parseRichTextTokens('1.0×10⁵ Pa・面積150m²・10⁻³');
    expect(tokens).toEqual([
      { type: 'text', value: '1.0×10' },
      { type: 'sup', value: '5' },
      { type: 'text', value: ' Pa・面積150m' },
      { type: 'sup', value: '2' },
      { type: 'text', value: '・10' },
      { type: 'sup', value: '-3' },
    ]);
  });

  it('添字T₁・T₂と大丸◯(U+25EF)を安全に正規化する', () => {
    const tokens = parseRichTextTokens('T₁=300K→T₂=400K ◯');
    expect(tokens).toEqual([
      { type: 'text', value: 'T' },
      { type: 'sub', value: '1' },
      { type: 'text', value: '=300K→T' },
      { type: 'sub', value: '2' },
      { type: 'text', value: '=400K ○' },
    ]);
  });

  it('空文字を安全に処理する', () => {
    expect(parseRichTextTokens('')).toEqual([]);
  });
});
