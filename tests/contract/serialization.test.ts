import { describe, expect, it } from 'vitest';
import { newtonsoftString, serializeEnvelope, signJson, stjString } from '../../src/legacy/serialization';
import { md5, signMatches } from '../../src/legacy/sign';
import { normalizePath } from '../../src/legacy/routes';

describe('md5 sign', () => {
  it('returns lowercase hex', () => {
    expect(md5('abc')).toMatch(/^[0-9a-f]{32}$/);
  });
  it('md5("") equals MD5 of "no2don"', async () => {
    const { createHash } = await import('node:crypto');
    expect(md5('')).toBe(createHash('md5').update('no2don').digest('hex'));
  });
  it('md5 uses UTF-8 for unicode', async () => {
    const { createHash } = await import('node:crypto');
    expect(md5('中文😀')).toBe(createHash('md5').update(Buffer.from('中文😀no2don', 'utf8')).digest('hex'));
  });
  it('signMatches is exact, case-sensitive', () => {
    const s = md5('x');
    expect(signMatches(s, s)).toBe(true);
    expect(signMatches(s.toUpperCase(), s)).toBe(false);
    expect(signMatches(null, s)).toBe(false);
    expect(signMatches('', s)).toBe(false);
  });
});

describe('Newtonsoft string escaping (signature)', () => {
  it('keeps non-ASCII, escapes controls, quote, backslash, U+0085/2028/2029', () => {
    expect(newtonsoftString('中😀')).toBe('"中😀"');
    expect(newtonsoftString('a"b\\c')).toBe('"a\\"b\\\\c"');
    expect(newtonsoftString('\u0001\n\t')).toBe('"\\u0001\\n\\t"');
    expect(newtonsoftString('\u0085\u2028\u2029')).toBe('"\\u0085\\u2028\\u2029"');
    expect(newtonsoftString('<>&\'+')).toBe('"<>&\'+"');
    expect(newtonsoftString('\u007f')).toBe('"\u007f"');
  });
  it('serializes DTO in declared order with nulls', () => {
    expect(signJson({ Id: 'i', Data: 'd', Ext1: null, Ext2: 'e', Ext3: null, Group: 'g' })).toBe(
      '{"Id":"i","Data":"d","Ext1":null,"Ext2":"e","Ext3":null,"Group":"g"}',
    );
    expect(signJson(null)).toBe('null');
    expect(signJson({ IsInCache: false, IsInStorage: true })).toBe('{"IsInCache":false,"IsInStorage":true}');
  });
});

describe('System.Text.Json default escaping (HTTP body)', () => {
  it('escapes non-ASCII and HTML-sensitive chars', () => {
    expect(stjString('中')).toBe('"\\u4E2D"');
    expect(stjString('😀')).toBe('"\\uD83D\\uDE00"');
    expect(stjString('<a&b>\'+`')).toBe('"\\u003Ca\\u0026b\\u003E\\u0027\\u002B\\u0060"');
    expect(stjString('"\\\n')).toBe('"\\"\\\\\\n"');
    expect(stjString('\u0001')).toBe('"\\u0001"');
  });
  it('envelope property order and nulls', () => {
    expect(
      serializeEnvelope({ Content: 'A', Sign: 's', Status: 'SUCCESS', Code: '200', Message: null, TimeStamp: null }),
    ).toBe('{"Content":"A","Sign":"s","Status":"SUCCESS","Code":"200","Message":null,"TimeStamp":null}');
  });
});

describe('routing helpers', () => {
  it('normalizes case and trailing slash', () => {
    expect(normalizePath('/API/Op/')).toBe('/api/op');
    expect(normalizePath('/')).toBe('/');
  });
});
