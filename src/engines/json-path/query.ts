/** JSONPath as defined by RFC 9535: parser, type rules and evaluation on a lossless JSON tree. */
import type { JsonAstNode } from '../json-shared/ast';

export class JsonPathError extends Error {
  /** `at` counts from 0 in the expression. */
  constructor(
    message: string,
    readonly at: number,
  ) {
    super(message);
  }
}

type Selector =
  | { kind: 'name'; name: string }
  | { kind: 'index'; index: number }
  | { kind: 'wildcard' }
  | { kind: 'slice'; start: number | null; end: number | null; step: number }
  | { kind: 'filter'; test: Logical };
interface Segment {
  descend: boolean;
  /** Blanks inside the brackets, which the grammar does not allow in a compared path. */
  spaced?: boolean;
  selectors: Selector[];
}
export interface Query {
  root: '$' | '@';
  segments: Segment[];
}
type Primitive = string | number | boolean | null;
type FunctionName = 'length' | 'count' | 'match' | 'search' | 'value';
interface Call {
  kind: 'call';
  name: FunctionName;
  args: (Value | { kind: 'query'; query: Query })[];
}
type Value = { kind: 'literal'; value: Primitive } | { kind: 'singular'; query: Query } | Call;
type Logical =
  | { kind: 'or' | 'and'; parts: Logical[] }
  | { kind: 'not'; of: Logical }
  | { kind: 'exists'; query: Query }
  | { kind: 'compare'; op: string; left: Value; right: Value }
  | Call;

const MAX_INDEX = Number.MAX_SAFE_INTEGER;
/** Parentheses and nested filters beyond this depth would exhaust the call stack. */
const MAX_DEPTH = 100;
const FUNCTIONS: Record<
  FunctionName,
  { args: ('value' | 'nodes')[]; result: 'value' | 'logical' }
> = {
  length: { args: ['value'], result: 'value' },
  count: { args: ['nodes'], result: 'value' },
  value: { args: ['nodes'], result: 'value' },
  match: { args: ['value', 'value'], result: 'logical' },
  search: { args: ['value', 'value'], result: 'logical' },
};
const NAME_FIRST = /[A-Za-z_\u0080-\uffff]/;
const isSingular = (query: Query) =>
  query.segments.every(
    (s) =>
      !s.descend && s.selectors.length === 1 && /^(?:name|index)$/.test(s.selectors[0]?.kind ?? ''),
  );

class Parser {
  private i = 0;
  private depth = 0;
  constructor(private readonly text: string) {}

  parse(): Query {
    if (this.text === '') throw new JsonPathError('Enter an expression that starts with $.', 0);
    if (this.text.charAt(0) !== '$')
      throw new JsonPathError(
        'A JSONPath expression starts with $, which stands for the whole document.',
        0,
      );
    const query = this.query();
    if (this.i < this.text.length)
      throw this.fail(
        /\s/.test(this.peek()) ? 'Remove the space at the end.' : `Unexpected "${this.peek()}".`,
      );
    return query;
  }

  private fail(message: string, at = this.i) {
    return new JsonPathError(message, at);
  }
  private peek() {
    return this.text.charAt(this.i);
  }
  private blank() {
    while (/[ \t\n\r]/.test(this.peek())) this.i++;
  }
  private take(token: string): boolean {
    if (!this.text.startsWith(token, this.i)) return false;
    this.i += token.length;
    return true;
  }
  private expect(token: string, message: string) {
    if (!this.take(token)) throw this.fail(message);
  }
  private nested<T>(read: () => T): T {
    if (++this.depth > MAX_DEPTH) throw this.fail('The expression is nested too deeply.');
    const result = read();
    this.depth--;
    return result;
  }

  private query(): Query {
    const root = this.take('$') ? '$' : '@';
    if (root === '@') this.expect('@', 'Expected $ or @.');
    const segments: Segment[] = [];
    for (;;) {
      const before = this.i;
      this.blank();
      if (this.take('..')) {
        if (this.peek() === '[') segments.push({ descend: true, selectors: this.brackets() });
        else segments.push({ descend: true, selectors: [this.dotted()] });
      } else if (this.take('.')) segments.push({ descend: false, selectors: [this.dotted()] });
      else if (this.peek() === '[') {
        const from = this.i;
        const selectors = this.brackets();
        const spaced = /^\[\s|\s\]$/.test(this.text.slice(from, this.i));
        segments.push({ descend: false, selectors, spaced });
      } else {
        this.i = before;
        return { root, segments };
      }
    }
  }

  private dotted(): Selector {
    if (this.take('*')) return { kind: 'wildcard' };
    const start = this.i;
    while (this.i < this.text.length) {
      const ch = this.peek();
      if (!NAME_FIRST.test(ch) && !(this.i > start && /\d/.test(ch))) break;
      this.i++;
    }
    if (this.i === start)
      throw this.fail(
        /[-\d]/.test(this.peek())
          ? "After a dot, a name starts with a letter or _. Use brackets for others: [0] or ['0']."
          : 'Expected a name or * after the dot.',
      );
    if (this.peek() === '-')
      throw this.fail(
        `A name with a hyphen needs brackets and quotes: ['${this.text.slice(start).split(/[^\w-]/)[0]}'].`,
      );
    return { kind: 'name', name: this.text.slice(start, this.i) };
  }

  private brackets(): Selector[] {
    const open = this.i;
    this.expect('[', 'Expected [.');
    const selectors: Selector[] = [];
    do {
      this.blank();
      selectors.push(this.selector());
      this.blank();
    } while (this.take(','));
    if (!this.take(']'))
      throw this.i >= this.text.length
        ? this.fail('This bracket is never closed.', open)
        : this.fail(`Expected , or ] instead of "${this.peek()}".`);
    return selectors;
  }

  private selector(): Selector {
    const ch = this.peek();
    if (this.take('*')) return { kind: 'wildcard' };
    if (ch === '"' || ch === "'") return { kind: 'name', name: this.string() };
    if (this.take('?')) {
      this.blank();
      return { kind: 'filter', test: this.nested(() => this.or()) };
    }
    if (!/[-\d:]/.test(ch))
      throw this.fail(
        ch === ']' || ch === ''
          ? 'Expected a name in quotes, a number, * or ? inside the brackets.'
          : 'A name in brackets needs quotes, and a filter starts with ?.',
      );
    const start = ch === ':' ? null : this.integer();
    const before = this.i;
    this.blank();
    if (!this.take(':')) {
      this.i = before;
      return { kind: 'index', index: start ?? 0 };
    }
    this.blank();
    const end = /[-\d]/.test(this.peek()) ? this.integer() : null;
    this.blank();
    let step: number | null = null;
    if (this.take(':')) {
      this.blank();
      if (/[-\d]/.test(this.peek())) step = this.integer();
    }
    return { kind: 'slice', start, end, step: step ?? 1 };
  }

  private integer(): number {
    const match = /^-?(?:0|[1-9]\d*)/.exec(this.text.slice(this.i));
    const raw = match?.[0] ?? '';
    const value = Number(raw);
    if (!raw || raw === '-0' || /^\d/.test(this.text.charAt(this.i + raw.length)))
      throw this.fail('Expected a whole number without leading zeros.');
    if (Math.abs(value) > MAX_INDEX) throw this.fail('This number is too large for a position.');
    this.i += raw.length;
    return value;
  }

  private string(): string {
    const open = this.i;
    const quote = this.text.charAt(this.i++);
    let result = '';
    for (;;) {
      if (this.i >= this.text.length) throw this.fail('This quote is never closed.', open);
      const ch = this.text.charAt(this.i++);
      if (ch === quote) return result;
      if (ch < ' ')
        throw this.fail('Write control characters with a backslash, such as \\n.', this.i - 1);
      if (ch !== '\\') {
        result += ch;
        continue;
      }
      const escape = this.text.charAt(this.i++);
      const simple: Record<string, string> = {
        b: '\b',
        f: '\f',
        n: '\n',
        r: '\r',
        t: '\t',
        '/': '/',
        '\\': '\\',
      };
      const plain = escape === quote ? quote : simple[escape];
      if (plain !== undefined) {
        result += plain;
        continue;
      }
      const unit = () => {
        const hex = /^[\da-fA-F]{4}/.exec(this.text.slice(this.i))?.[0];
        if (escape !== 'u' || !hex) throw this.fail('This escape is not allowed.', this.i - 2);
        this.i += 4;
        return Number.parseInt(hex, 16);
      };
      const first = unit();
      if (first >= 0xdc00 && first < 0xe000)
        throw this.fail('This is half of a character pair.', this.i - 6);
      if (first < 0xd800 || first >= 0xdc00) {
        result += String.fromCharCode(first);
        continue;
      }
      const at = this.i;
      if (!this.take('\\u')) throw this.fail('This is half of a character pair.', at - 6);
      const second = unit();
      if (second < 0xdc00 || second >= 0xe000)
        throw this.fail('This is half of a character pair.', at - 6);
      result += String.fromCharCode(first, second);
    }
  }

  private or(): Logical {
    const parts = [this.and()];
    for (this.blank(); this.take('||'); this.blank()) {
      this.blank();
      parts.push(this.and());
    }
    return parts.length === 1 && parts[0] ? parts[0] : { kind: 'or', parts };
  }

  private and(): Logical {
    const parts = [this.basic()];
    for (;;) {
      const before = this.i;
      this.blank();
      if (!this.take('&&')) {
        this.i = before;
        break;
      }
      this.blank();
      parts.push(this.basic());
    }
    return parts.length === 1 && parts[0] ? parts[0] : { kind: 'and', parts };
  }

  private basic(): Logical {
    const start = this.i;
    if (this.take('!')) {
      this.blank();
      const at = this.i;
      if (this.peek() === '!')
        throw this.fail('Two exclamation marks cancel each other. Remove both.');
      const of = this.basic();
      if (of.kind === 'compare' && this.text.charAt(at) !== '(')
        throw this.fail('Put the comparison after ! in parentheses.', at);
      return { kind: 'not', of };
    }
    if (this.take('(')) {
      this.blank();
      const inside = this.nested(() => this.or());
      this.blank();
      if (!this.take(')')) throw this.fail('This parenthesis is never closed.', start);
      const after = this.i;
      this.blank();
      if (/^[=!<>]/.test(this.peek()))
        throw this.fail('Only single values can be compared, not a condition.');
      this.i = after;
      return inside;
    }
    const left = this.operand();
    const before = this.i;
    this.blank();
    const op = /^(?:==|!=|<=|>=|<|>)/.exec(this.text.slice(this.i, this.i + 2))?.[0];
    if (!op) {
      if (this.peek() === '=') throw this.fail('Compare with two equal signs: ==.');
      this.i = before;
      if (left.kind === 'query') return { kind: 'exists', query: left.query };
      if (left.kind === 'call' && FUNCTIONS[left.name].result === 'logical') return left;
      throw this.fail(
        left.kind === 'call'
          ? `${left.name}() gives a value, so compare it with something, as in ${left.name}(@.a) > 2.`
          : 'Compare this value with something, as in @.price < 10.',
        start,
      );
    }
    this.i += op.length;
    this.blank();
    const rightAt = this.i;
    const right = this.operand();
    return {
      kind: 'compare',
      op,
      left: this.comparable(left, start),
      right: this.comparable(right, rightAt),
    };
  }

  private comparable(value: Value | { kind: 'query'; query: Query }, at: number): Value {
    if (value.kind === 'query') {
      if (value.query.segments.some((s) => s.spaced))
        throw this.fail('Remove the spaces inside the brackets of this path.', at);
      if (isSingular(value.query)) return { kind: 'singular', query: value.query };
      throw this.fail(
        'This can match several values, and only one can be compared. Avoid *, .., slices and filters here.',
        at,
      );
    }
    if (value.kind === 'call' && FUNCTIONS[value.name].result === 'logical')
      throw this.fail(`${value.name}() is already true or false and cannot be compared.`, at);
    return value;
  }

  private operand(): Value | { kind: 'query'; query: Query } {
    const at = this.i;
    const ch = this.peek();
    if (ch === '@' || ch === '$') return { kind: 'query', query: this.nested(() => this.query()) };
    if (ch === '"' || ch === "'") return { kind: 'literal', value: this.string() };
    const number = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(
      this.text.slice(this.i),
    )?.[0];
    if (number) {
      this.i += number.length;
      if (/[\d.]/.test(this.peek())) throw this.fail('This is not a valid number.', at);
      return { kind: 'literal', value: Number(number) };
    }
    const word = /^[A-Za-z_]\w*/.exec(this.text.slice(this.i))?.[0] ?? '';
    this.i += word.length;
    if (word && this.peek() === '(') return this.nested(() => this.call(word, at));
    if (word === 'true' || word === 'false') return { kind: 'literal', value: word === 'true' };
    if (word === 'null') return { kind: 'literal', value: null };
    throw this.fail(
      word
        ? `Unknown word "${word}". Text needs quotes, and a field of the current item starts with @, as in @.${word}.`
        : 'Expected a value, @ or a function.',
      at,
    );
  }

  private call(word: string, at: number): Call {
    if (!Object.hasOwn(FUNCTIONS, word))
      throw this.fail(
        `There is no function ${word}(). RFC 9535 has length, count, match, search and value.`,
        at,
      );
    const name = word as FunctionName;
    const { args: wanted } = FUNCTIONS[name];
    this.i++;
    const args: Call['args'] = [];
    this.blank();
    if (this.peek() !== ')')
      do {
        this.blank();
        const start = this.i;
        const arg = this.operand();
        this.blank();
        if (!/[,)]/.test(this.peek())) throw this.fail('Expected , or ) here.');
        if (wanted[args.length] === 'nodes') {
          if (arg.kind !== 'query')
            throw this.fail(`${name}() takes a path that starts with @ or $.`, start);
          args.push(arg);
        } else args.push(wanted[args.length] ? this.comparable(arg, start) : arg);
      } while (this.take(','));
    this.expect(')', 'Expected ) at the end of the function.');
    if (args.length !== wanted.length)
      throw this.fail(
        `${name}() takes ${wanted.length === 1 ? 'one argument' : 'two arguments'}.`,
        at,
      );
    return { kind: 'call', name, args };
  }
}

export const parseQuery = (text: string): Query => new Parser(text).parse();

// ---- evaluation ---------------------------------------------------------------------------------

export interface Match {
  node: JsonAstNode;
  parent: Match | null;
  /** Name or position in the parent. */
  step: string | number | null;
}

/** Normalized path (RFC 9535, section 2.7): one spelling for each place in the document. */
export function normalizedPath(match: Match): string {
  const steps: string[] = [];
  for (let m: Match | null = match; m?.parent; m = m.parent)
    steps.push(typeof m.step === 'number' ? `[${m.step}]` : `['${escapeName(m.step ?? '')}']`);
  return `$${steps.reverse().join('')}`;
}
const NAMED: Record<string, string> = {
  '\b': '\\b',
  '\f': '\\f',
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t',
  "'": "\\'",
  '\\': '\\\\',
};
const escapeName = (name: string) =>
  name.replace(
    // eslint-disable-next-line no-control-regex
    /[\0-\x1f'\\]/g,
    (c) => NAMED[c] ?? `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );

/** Where a singular query finds nothing. Unlike null, it equals only another nothing. */
const NOTHING = { kind: 'nothing' } as const;
type Result = JsonAstNode | Primitive | typeof NOTHING;
const isNode = (value: Result): value is JsonAstNode =>
  typeof value === 'object' && value !== null && value !== NOTHING;
/** A JSON string, number, true, false or null as a plain value; arrays and objects stay nodes. */
const plain = (value: Result): Result =>
  !isNode(value)
    ? value
    : value.kind === 'number'
      ? Number(value.raw)
      : value.kind === 'null'
        ? null
        : value.kind === 'string' || value.kind === 'boolean'
          ? value.value
          : value;

/** The last one counts when a name repeats, as in JavaScript and most parsers. */
const lastMembers = (node: Extract<JsonAstNode, { kind: 'object' }>) =>
  new Map(node.members.map((m) => [m.key, m.value]));

function equal(a: Result, b: Result): boolean {
  const [x, y] = [plain(a), plain(b)];
  if (!isNode(x) || !isNode(y)) return x === y;
  if (x.kind === 'array' && y.kind === 'array')
    return (
      x.items.length === y.items.length &&
      x.items.every((item, i) => equal(item, y.items[i] ?? NOTHING))
    );
  if (x.kind !== 'object' || y.kind !== 'object') return false;
  const [left, right] = [lastMembers(x), lastMembers(y)];
  return (
    left.size === right.size &&
    [...left].every(([key, value]) => equal(value, right.get(key) ?? NOTHING))
  );
}

function less(a: Result, b: Result): boolean {
  const [x, y] = [plain(a), plain(b)];
  if (typeof x === 'number' && typeof y === 'number') return x < y;
  if (typeof x !== 'string' || typeof y !== 'string') return false;
  const [left, right] = [[...x], [...y]];
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const difference = (left[i]?.codePointAt(0) ?? 0) - (right[i]?.codePointAt(0) ?? 0);
    if (difference !== 0) return difference < 0;
  }
  return left.length < right.length;
}

/** I-Regexp (RFC 9485) in JavaScript: ^ and $ are ordinary there, and the dot stops at \n and \r only. */
function regexp(pattern: string, whole: boolean): RegExp | null {
  let source = '';
  let inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern.charAt(i);
    if (ch === '\\') source += ch + pattern.charAt(++i);
    else if (ch === '.' && !inClass) source += '[^\\n\\r]';
    else if ((ch === '^' || ch === '$') && !inClass) source += `\\${ch}`;
    else {
      if (ch === '[') inClass = true;
      else if (ch === ']') inClass = false;
      source += ch;
    }
  }
  try {
    return new RegExp(whole ? `^(?:${source})$` : source, 'u');
  } catch {
    return null;
  }
}

const childrenOf = (match: Match): Match[] => {
  const { node } = match;
  if (node.kind === 'array')
    return node.items.map((item, i) => ({ node: item, parent: match, step: i }));
  return node.kind === 'object'
    ? node.members.map((m) => ({ node: m.value, parent: match, step: m.key }))
    : [];
};

export class TooManyMatches extends Error {}

export function evaluate(query: Query, root: JsonAstNode, limit: number): Match[] {
  const patterns = new Map<string, RegExp | null>();
  const whole: Match = { node: root, parent: null, step: null };

  const run = (q: Query, current: Match): Match[] => {
    let matches = [q.root === '$' ? whole : current];
    for (const segment of q.segments) {
      const next: Match[] = [];
      const visit = (match: Match) => {
        for (const selector of segment.selectors) select(selector, match, next);
        if (next.length > limit) throw new TooManyMatches();
      };
      for (const match of matches) {
        if (!segment.descend) {
          visit(match);
          continue;
        }
        // Without recursion, because documents can be nested deeply.
        const stack = [match];
        for (let m = stack.pop(); m; m = stack.pop()) {
          visit(m);
          stack.push(...childrenOf(m).reverse());
        }
      }
      matches = next;
    }
    return matches;
  };

  const select = (selector: Selector, match: Match, out: Match[]) => {
    const { node } = match;
    switch (selector.kind) {
      case 'wildcard':
        for (const child of childrenOf(match)) out.push(child);
        break;
      case 'name': {
        const member =
          node.kind === 'object'
            ? node.members.findLast((m) => m.key === selector.name)
            : undefined;
        if (member) out.push({ node: member.value, parent: match, step: selector.name });
        break;
      }
      case 'index': {
        if (node.kind !== 'array') break;
        const i = selector.index < 0 ? node.items.length + selector.index : selector.index;
        const item = node.items[i];
        if (item) out.push({ node: item, parent: match, step: i });
        break;
      }
      case 'slice': {
        if (node.kind !== 'array' || selector.step === 0) break;
        const { step } = selector;
        const length = node.items.length;
        const bound = (value: number, low: number, high: number) =>
          Math.min(Math.max(value < 0 ? length + value : value, low), high);
        const push = (i: number) => {
          const item = node.items[i];
          if (item) out.push({ node: item, parent: match, step: i });
        };
        if (step > 0) {
          const end = bound(selector.end ?? length, 0, length);
          for (let i = bound(selector.start ?? 0, 0, length); i < end; i += step) push(i);
        } else {
          const end = selector.end === null ? -1 : bound(selector.end, -1, length - 1);
          for (let i = bound(selector.start ?? length - 1, -1, length - 1); i > end; i += step)
            push(i);
        }
        break;
      }
      case 'filter':
        for (const child of childrenOf(match)) if (test(selector.test, child)) out.push(child);
    }
  };

  const test = (logical: Logical, current: Match): boolean => {
    switch (logical.kind) {
      case 'or':
        return logical.parts.some((part) => test(part, current));
      case 'and':
        return logical.parts.every((part) => test(part, current));
      case 'not':
        return !test(logical.of, current);
      case 'exists':
        return run(logical.query, current).length > 0;
      case 'call':
        return call(logical, current) === true;
      case 'compare': {
        const a = value(logical.left, current);
        const b = value(logical.right, current);
        if (logical.op === '==') return equal(a, b);
        if (logical.op === '!=') return !equal(a, b);
        if (logical.op === '<') return less(a, b);
        if (logical.op === '>') return less(b, a);
        return equal(a, b) || (logical.op === '<=' ? less(a, b) : less(b, a));
      }
    }
  };

  const value = (v: Value, current: Match): Result => {
    if (v.kind === 'literal') return v.value;
    if (v.kind === 'call') return call(v, current);
    return run(v.query, current)[0]?.node ?? NOTHING;
  };

  const call = ({ name, args }: Call, current: Match): Result => {
    const nodes = () => (args[0]?.kind === 'query' ? run(args[0].query, current) : []);
    const read = (i: number): Result => {
      const arg = args[i];
      return arg && arg.kind !== 'query' ? plain(value(arg, current)) : NOTHING;
    };
    if (name === 'count') return nodes().length;
    if (name === 'value') {
      const found = nodes();
      return found.length === 1 && found[0] ? found[0].node : NOTHING;
    }
    const subject = read(0);
    if (name === 'length') {
      if (typeof subject === 'string') return [...subject].length;
      if (!isNode(subject)) return NOTHING;
      return subject.kind === 'array'
        ? subject.items.length
        : subject.kind === 'object'
          ? lastMembers(subject).size
          : NOTHING;
    }
    const pattern = read(1);
    if (typeof subject !== 'string' || typeof pattern !== 'string') return false;
    const key = name + pattern;
    let compiled = patterns.get(key);
    if (compiled === undefined) patterns.set(key, (compiled = regexp(pattern, name === 'match')));
    return compiled?.test(subject) ?? false;
  };

  return run(query, whole);
}
