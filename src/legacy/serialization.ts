import type { Content, Envelope, ResponseDataExist, ResponseDataInfo } from './contracts';

const hex4 = (c: number): string => c.toString(16).padStart(4, '0');

/** System.Text.Json default encoder (JavaScriptEncoder.Default) string escaping, used for HTTP bodies. */
export function stjString(s: string): string {
  let out = '"';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    switch (c) {
      case 0x22: out += '\\"'; break;
      case 0x5c: out += '\\\\'; break;
      case 0x08: out += '\\b'; break;
      case 0x09: out += '\\t'; break;
      case 0x0a: out += '\\n'; break;
      case 0x0c: out += '\\f'; break;
      case 0x0d: out += '\\r'; break;
      default:
        if (c < 0x20 || c >= 0x7f || c === 0x26 || c === 0x27 || c === 0x2b || c === 0x3c || c === 0x3e || c === 0x60) {
          out += '\\u' + hex4(c).toUpperCase();
        } else {
          out += s[i];
        }
    }
  }
  return out + '"';
}

/** Newtonsoft.Json default (StringEscapeHandling.Default) string escaping, used for signing. */
export function newtonsoftString(s: string): string {
  let out = '"';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    switch (c) {
      case 0x22: out += '\\"'; break;
      case 0x5c: out += '\\\\'; break;
      case 0x08: out += '\\b'; break;
      case 0x09: out += '\\t'; break;
      case 0x0a: out += '\\n'; break;
      case 0x0c: out += '\\f'; break;
      case 0x0d: out += '\\r'; break;
      default:
        if (c < 0x20 || c === 0x85 || c === 0x2028 || c === 0x2029) {
          out += '\\u' + hex4(c);
        } else {
          out += s[i];
        }
    }
  }
  return out + '"';
}

type StrFn = (s: string) => string;

function value(v: string | boolean | null, str: StrFn): string {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return str(v);
}

function content(c: Content, str: StrFn): string {
  if (c === null || typeof c === 'string' || typeof c === 'boolean') return value(c, str);
  if ('IsInCache' in c) {
    const e: ResponseDataExist = c;
    return `{"IsInCache":${e.IsInCache},"IsInStorage":${e.IsInStorage}}`;
  }
  const d: ResponseDataInfo = c;
  return (
    '{"Id":' + value(d.Id, str) +
    ',"Data":' + value(d.Data, str) +
    ',"Ext1":' + value(d.Ext1, str) +
    ',"Ext2":' + value(d.Ext2, str) +
    ',"Ext3":' + value(d.Ext3, str) +
    ',"Group":' + value(d.Group, str) + '}'
  );
}

/** Newtonsoft.Json.SerializeObject(x) equivalent for Content values, for response signatures. */
export const signJson = (c: Content): string => content(c, newtonsoftString);

/** HTTP body serialization (System.Text.Json, PropertyNamingPolicy = null, derived-first property order). */
export function serializeEnvelope(e: Envelope): string {
  return (
    '{"Content":' + content(e.Content, stjString) +
    ',"Sign":' + value(e.Sign, stjString) +
    ',"Status":' + value(e.Status, stjString) +
    ',"Code":' + value(e.Code, stjString) +
    ',"Message":' + value(e.Message, stjString) +
    ',"TimeStamp":' + value(e.TimeStamp, stjString) + '}'
  );
}
