import { describe, expect, it } from 'vitest';
import { coerceCsvValue, csvToJson, jsonToCsv } from './csv-to-json';

describe('csv-to-json', () => {
  it('converts CSV headers and safe types while preserving leading zeros and >MAX_SAFE_INTEGER IDs', () => {
    const basic = csvToJson('name,age\nAsha,30\nRavi,25');
    expect(JSON.parse(basic.json)).toEqual([
      { name: 'Asha', age: 30 },
      { name: 'Ravi', age: 25 },
    ]);

    const noConvert = csvToJson('name,age\nAsha,30', { convertTypes: false });
    expect(JSON.parse(noConvert.json)).toEqual([{ name: 'Asha', age: '30' }]);

    const quotedAndIds = csvToJson(
      'name,score,badge,phone,bigId\n"Patel, R",40,007,09876543210,12345678901234567890'
    );
    expect(JSON.parse(quotedAndIds.json)).toEqual([
      {
        name: 'Patel, R',
        score: 40,
        badge: '007',
        phone: '09876543210',
        bigId: '12345678901234567890',
      },
    ]);

    expect(coerceCsvValue('TRUE')).toBe(true);
    expect(coerceCsvValue('false')).toBe(false);
    expect(coerceCsvValue('')).toBe('');
    expect(coerceCsvValue('-12.5')).toBe(-12.5);
  });

  it('detects semicolons in Auto mode and supports headerless arrays', () => {
    const semi = csvToJson('a;b\n1;true\n2;false', { delimiter: 'auto' });
    expect(JSON.parse(semi.json)).toEqual([
      { a: 1, b: true },
      { a: 2, b: false },
    ]);

    const noHeader = csvToJson('Asha,30\nRavi,25', { firstRowIsHeader: false });
    expect(JSON.parse(noHeader.json)).toEqual([
      ['Asha', 30],
      ['Ravi', 25],
    ]);
  });

  it('converts JSON objects, arrays, and single objects to CSV with formula guard and optional BOM', () => {
    const union = jsonToCsv('[{"a":1,"b":"x,y"},{"a":2,"c":true}]');
    expect(union.csv).toBe('a,b,c\r\n1,"x,y",\r\n2,,true');

    const formulas = jsonToCsv('[{"x":"=SUM(A1)","n":-5}]');
    expect(formulas.csv).toContain("'=SUM(A1)");
    expect(formulas.csv).toContain(',-5');
    expect(formulas.csv).not.toContain("'-5");

    const single = jsonToCsv('{"nested":{"k":1},"arr":[1,2]}');
    expect(single.rowCount).toBe(1);
    expect(single.csv).toContain('nested,arr');

    const withBom = jsonToCsv('[{"a":"नमस्ते"}]', { addBom: true });
    expect(withBom.csv.startsWith('\uFEFF')).toBe(true);
  });

  it('handles empty and invalid JSON inputs cleanly', () => {
    expect(csvToJson('   ').json).toBe('[]');
    expect(jsonToCsv('').csv).toBe('');
    expect(() => jsonToCsv('{bad')).toThrow(/Invalid JSON/);
    expect(() => jsonToCsv('"scalar"')).toThrow();
  });
});
