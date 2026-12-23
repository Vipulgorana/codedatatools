/**
 * Lightweight CSP-safe CodeMirror stream syntax tokenizers for XML and SQL using the
 * already-installed `@codemirror/language` StreamLanguage API (ADR-040; 0 new dependencies).
 */
import { json } from '@codemirror/lang-json';
import { StreamLanguage } from '@codemirror/language';
import type { Extension } from '@codemirror/state';

export type EditorLanguage = 'json' | 'xml' | 'sql' | 'tsql' | 'html' | 'css' | 'yaml' | 'plain';

interface XmlState {
  inComment: boolean;
  inCdata: boolean;
  inTag: boolean;
  quote: '"' | "'" | null;
}

const xmlStream = StreamLanguage.define<XmlState>({
  startState: () => ({ inComment: false, inCdata: false, inTag: false, quote: null }),
  token(stream, state) {
    if (state.inComment) {
      while (!stream.eol()) {
        if (stream.match('-->')) {
          state.inComment = false;
          return 'comment';
        }
        stream.next();
      }
      return 'comment';
    }
    if (state.inCdata) {
      while (!stream.eol()) {
        if (stream.match(']]>')) {
          state.inCdata = false;
          return 'atom';
        }
        stream.next();
      }
      return 'atom';
    }
    if (state.inTag) {
      if (state.quote) {
        while (!stream.eol()) {
          if (stream.next() === state.quote) {
            state.quote = null;
            return 'string';
          }
        }
        return 'string';
      }
      if (stream.eatSpace()) return null;
      if (stream.match('/>') || stream.match('?>') || stream.eat('>')) {
        state.inTag = false;
        return 'punctuation';
      }
      const ch = stream.peek();
      if (ch === '"' || ch === "'") {
        state.quote = stream.next() as '"' | "'";
        return 'string';
      }
      if (stream.eat('=')) return 'punctuation';
      if (stream.match(/^[^\s=/>"']+/)) return 'attributeName';
      stream.next();
      return null;
    }

    if (stream.match('<!--')) {
      state.inComment = true;
      return 'comment';
    }
    if (stream.match('<![CDATA[')) {
      state.inCdata = true;
      return 'atom';
    }
    if (stream.match(/^<\?[^\s?>]*/)) {
      state.inTag = true;
      return 'processingInstruction';
    }
    if (stream.match(/^<\/?[A-Za-z_:][A-Za-z0-9._:-]*/)) {
      state.inTag = true;
      return 'tagName';
    }
    if (stream.match(/^&[A-Za-z0-9#x]+;/)) return 'atom';
    if (stream.eatSpace()) return null;
    if (!stream.match(/^[^<&\s]+/)) stream.next();
    return null;
  },
});

const SQL_KEYWORDS = new Set([
  'ADD',
  'ALL',
  'ALTER',
  'AND',
  'AS',
  'ASC',
  'BETWEEN',
  'BY',
  'CASE',
  'CAST',
  'CHECK',
  'COALESCE',
  'COLLATE',
  'COLUMN',
  'COMMIT',
  'CONFLICT',
  'CONSTRAINT',
  'CREATE',
  'CROSS',
  'CURRENT_DATE',
  'CURRENT_TIMESTAMP',
  'DEFAULT',
  'DELETE',
  'DESC',
  'DISTINCT',
  'DO',
  'DROP',
  'ELSE',
  'END',
  'EXCEPT',
  'EXISTS',
  'EXPLAIN',
  'FETCH',
  'FOR',
  'FOREIGN',
  'FROM',
  'FULL',
  'FUNCTION',
  'GROUP',
  'HAVING',
  'IF',
  'ILIKE',
  'IN',
  'INDEX',
  'INNER',
  'INSERT',
  'INTERSECT',
  'INTO',
  'IS',
  'JOIN',
  'KEY',
  'LEFT',
  'LIKE',
  'LIMIT',
  'LOCK',
  'NATURAL',
  'NOT',
  'NULLIF',
  'OFFSET',
  'ON',
  'OR',
  'ORDER',
  'OUTER',
  'OVER',
  'PARTITION',
  'PRIMARY',
  'RECURSIVE',
  'REFERENCES',
  'REPLACE',
  'RETURNING',
  'RIGHT',
  'ROLLBACK',
  'SELECT',
  'SET',
  'SHOW',
  'START',
  'TABLE',
  'THEN',
  'TRANSACTION',
  'TRUNCATE',
  'UNION',
  'UNIQUE',
  'UPDATE',
  'USING',
  'VALUES',
  'VIEW',
  'WHEN',
  'WHERE',
  'WINDOW',
  'WITH',
]);

/** Common SQL Server words that are not in the shared list. */
const TSQL_KEYWORDS = new Set([
  'APPLY',
  'BEGIN',
  'CATCH',
  'DECLARE',
  'EXEC',
  'EXECUTE',
  'MERGE',
  'OPTION',
  'OUTPUT',
  'PRINT',
  'PROC',
  'PROCEDURE',
  'RETURN',
  'THROW',
  'TOP',
  'TRAN',
  'TRY',
  'WHILE',
]);

const SQL_ATOMS = new Set(['NULL', 'TRUE', 'FALSE', 'UNKNOWN']);

interface SqlState {
  inBlockComment: number;
  dollarTag: string | null;
}

const sqlLanguage = (tsql: boolean) =>
  StreamLanguage.define<SqlState>({
    startState: () => ({ inBlockComment: 0, dollarTag: null }),
    token(stream, state) {
      if (state.inBlockComment > 0) {
        while (!stream.eol()) {
          if (stream.match('/*')) {
            state.inBlockComment++;
          } else if (stream.match('*/')) {
            state.inBlockComment--;
            if (state.inBlockComment === 0) return 'comment';
          } else {
            stream.next();
          }
        }
        return 'comment';
      }
      if (state.dollarTag !== null) {
        while (!stream.eol()) {
          if (stream.match(state.dollarTag)) {
            state.dollarTag = null;
            return 'string';
          }
          stream.next();
        }
        return 'string';
      }
      if (stream.eatSpace()) return null;
      if (tsql) {
        if (stream.sol() && stream.match(/^GO(?=\s*(?:\d+\s*)?(?:$|;|--|\/\*))/i)) return 'keyword';
        if (stream.match(/^\[(?:[^\]]|\]\])*\]?/)) return 'propertyName';
        if (stream.match(/^#[\w#@$]+/)) return null;
      }
      if (stream.match('--') || (!tsql && stream.eat('#'))) {
        stream.skipToEnd();
        return 'comment';
      }
      if (stream.match('/*')) {
        state.inBlockComment = 1;
        while (!stream.eol()) {
          if (stream.match('/*')) {
            state.inBlockComment++;
          } else if (stream.match('*/')) {
            state.inBlockComment--;
            if (state.inBlockComment === 0) return 'comment';
          } else {
            stream.next();
          }
        }
        return 'comment';
      }
      const dollarMatch = !tsql && stream.match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/);
      if (dollarMatch && Array.isArray(dollarMatch)) {
        state.dollarTag = dollarMatch[0] ?? '$$';
        return 'string';
      }
      const ch = stream.peek();
      if (ch === "'" || ch === '"' || ch === '`') {
        const q = stream.next();
        while (!stream.eol()) {
          const cur = stream.next();
          if (!tsql && cur === '\\' && (q === "'" || q === '"')) {
            stream.next();
          } else if (cur === q) {
            if (stream.peek() === q) stream.next();
            else break;
          }
        }
        return q === "'" ? 'string' : 'propertyName';
      }
      if (stream.match(/^\$\d+|^:[A-Za-z_][A-Za-z0-9_]*|^@@?[A-Za-z_][A-Za-z0-9_]*|^\?/)) {
        return 'atom';
      }
      if (stream.match(/^0[xX][0-9a-fA-F]+|^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/)) {
        return 'number';
      }
      const word = stream.match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (word && Array.isArray(word)) {
        const upper = (word[0] ?? '').toUpperCase();
        if (SQL_ATOMS.has(upper)) return 'atom';
        if (SQL_KEYWORDS.has(upper) || (tsql && TSQL_KEYWORDS.has(upper))) return 'keyword';
        return null;
      }
      if (stream.match(/^[(),;.=<>!+\-*/|:]+/)) return 'punctuation';
      stream.next();
      return null;
    },
  });

const sqlStream = sqlLanguage(false);
const tsqlStream = sqlLanguage(true);

interface CssState {
  inComment: boolean;
  quote: '"' | "'" | null;
}

const cssStream = StreamLanguage.define<CssState>({
  startState: () => ({ inComment: false, quote: null }),
  token(stream, state) {
    if (state.inComment) {
      while (!stream.eol()) {
        if (stream.match('*/')) {
          state.inComment = false;
          return 'comment';
        }
        stream.next();
      }
      return 'comment';
    }
    if (stream.eatSpace()) return null;
    if (stream.match('/*')) {
      state.inComment = true;
      while (!stream.eol()) {
        if (stream.match('*/')) {
          state.inComment = false;
          return 'comment';
        }
        stream.next();
      }
      return 'comment';
    }
    if (state.quote) {
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '\\') stream.next();
        else if (ch === state.quote) {
          state.quote = null;
          return 'string';
        }
      }
      return 'string';
    }
    const ch = stream.peek();
    if (ch === '"' || ch === "'") {
      state.quote = stream.next() as '"' | "'";
      while (!stream.eol()) {
        const c = stream.next();
        if (c === '\\') stream.next();
        else if (c === state.quote) {
          state.quote = null;
          return 'string';
        }
      }
      return 'string';
    }
    if (stream.match(/^--[A-Za-z0-9_-]+/)) return 'propertyName';
    if (stream.match(/^@[A-Za-z-]+/)) return 'keyword';
    if (
      stream.match(/^#[0-9a-fA-F]{3,8}\b/) ||
      stream.match(/^-?\d+(?:\.\d+)?(?:%|px|rem|em|vh|vw|vmin|vmax|deg|rad|turn|s|ms|fr)?/)
    ) {
      return 'number';
    }
    if (stream.match(/^[A-Za-z-]+(?=\s*:)/)) return 'propertyName';
    if (stream.match(/^[.#]?[A-Za-z_][A-Za-z0-9_-]*/)) return 'tagName';
    if (stream.match(/^[{}():;,>+~*=/]/)) return 'punctuation';
    stream.next();
    return null;
  },
});

const yamlStream = StreamLanguage.define<{ inString: '"' | "'" | null }>({
  startState: () => ({ inString: null }),
  token(stream, state) {
    if (state.inString) {
      while (!stream.eol()) {
        const ch = stream.next();
        if (state.inString === '"' && ch === '\\') stream.next();
        else if (ch === state.inString) {
          state.inString = null;
          return 'string';
        }
      }
      return 'string';
    }
    if (stream.sol()) {
      if (stream.match(/^---(?=\s|$)/) || stream.match(/^\.\.\.(?=\s|$)/)) return 'meta';
    }
    if (stream.eatSpace()) return null;
    if (stream.peek() === '#') {
      stream.skipToEnd();
      return 'comment';
    }
    const ch = stream.peek();
    if (ch === '"' || ch === "'") {
      state.inString = stream.next() as '"' | "'";
      while (!stream.eol()) {
        const c = stream.next();
        if (state.inString === '"' && c === '\\') stream.next();
        else if (c === state.inString) {
          state.inString = null;
          return 'string';
        }
      }
      return 'string';
    }
    if (stream.match(/^[&*][^\s[\]{},:]+/)) return 'atom';
    if (stream.match(/^!(?:![A-Za-z0-9_-]+|[A-Za-z0-9:_-]*)/)) return 'keyword';
    if (stream.match(/^[A-Za-z0-9_.-]+(?=\s*:(?:\s|$))/)) return 'propertyName';
    if (
      stream.match(
        /^[-+]?(?:0x[0-9a-fA-F]+|0o[0-7]+|[0-9]+(?:\.[0-9]+)?(?:[eE][-+]?[0-9]+)?)(?=\s|$|[,\]{}])/,
      )
    ) {
      return 'number';
    }
    if (stream.match(/^(?:true|True|TRUE|false|False|FALSE|null|Null|NULL|~)(?=\s|$|[,\]{}])/)) {
      return 'atom';
    }
    if (stream.match(/^[-[\]}{:,|>&*]/)) return 'punctuation';
    stream.next();
    return null;
  },
});

export function getLanguageExtension(language: EditorLanguage): Extension {
  if (language === 'json') return json();
  if (language === 'xml' || language === 'html') return xmlStream;
  if (language === 'css') return cssStream;
  if (language === 'sql') return sqlStream;
  if (language === 'tsql') return tsqlStream;
  if (language === 'yaml') return yamlStream;
  return [];
}
