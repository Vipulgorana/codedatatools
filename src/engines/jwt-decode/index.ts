import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { scanJson } from '../json-shared/scan';
import { parseJsonAst, type JsonAstNode } from '../json-shared/ast';
import { textLocation } from '../json-shared/location';
import { decodeBase64Strict } from '../base64-shared';

export const JWT_HARD_BYTES = 512 * 1024;
export const JWT_MAX_JSON_DEPTH = 500;
export const JWT_MAX_OUTPUT_BYTES = 2 * 1024 * 1024;

export interface JwtDecodeOptions {
  /** Unix epoch seconds used to compute human expiry delta cleanly and deterministically. */
  nowSeconds?: number;
}

export interface JwtTimestampClaim {
  claim: 'exp' | 'iat' | 'nbf';
  label: string;
  rawValue: string;
  unixSeconds: number | null;
  isoUtc: string | null;
  statusText: string;
  tone: 'neutral' | 'success' | 'warning' | 'error';
}

export type DecodedJwtData =
  | {
      kind: 'jwe';
      partCount: 5;
      headerRaw: string;
      headerJson: string | null;
      alg: string | null;
      enc: string | null;
      message: string;
    }
  | {
      kind: 'jws';
      partCount: 3;
      headerJson: string;
      payloadJson: string;
      signatureRaw: string;
      signatureBytes: number;
      alg: string | null;
      typ: string | null;
      kid: string | null;
      isAlgNone: boolean;
      claims: JwtTimestampClaim[];
      expirySummary: {
        label: string;
        tone: 'neutral' | 'success' | 'warning' | 'error';
      };
    };

export const JWT_DECODE_ERROR_CODES = [
  'JWT_EMPTY_INPUT',
  'JWT_BEARER_PREFIX',
  'JWT_INVALID_SEGMENTS',
  'JWT_INVALID_BASE64URL',
  'JWT_INVALID_PADDING',
  'JWT_INVALID_UTF8',
  'JWT_INVALID_HEADER_JSON',
  'JWT_INVALID_HEADER_TYPE',
  'JWT_INVALID_PAYLOAD_JSON',
  'INPUT_TOO_LARGE',
] as const;

export const JWT_DECODE_WARNING_CODES = [
  'JWT_SIGNATURE_NOT_VERIFIED',
  'JWT_ALG_NONE',
  'JWT_ENCRYPTED_JWE',
  'JWT_EXPIRED',
  'JWT_NOT_YET_VALID',
] as const;

function diagnosticAt(
  input: string,
  offset: number,
  severity: Diagnostic['severity'],
  code: string,
  message: string,
): Diagnostic {
  return { severity, code, message, ...textLocation(input, offset) };
}

function validateStrictBase64UrlSegment(
  segment: string,
  input: string,
  segmentOffset: number,
  segmentName: string,
  allowEmpty: boolean,
): { ok: true; text: string; bytes: Uint8Array } | { ok: false; diagnostic: Diagnostic } {
  if (segment.length === 0) {
    if (allowEmpty) return { ok: true, text: '', bytes: new Uint8Array(0) };
    return {
      ok: false,
      diagnostic: diagnosticAt(
        input,
        segmentOffset,
        'error',
        'JWT_INVALID_SEGMENTS',
        `JWT ${segmentName} segment is empty.`,
      ),
    };
  }

  for (let i = 0; i < segment.length; i++) {
    const ch = segment.charCodeAt(i);
    if (ch === 0x3d) {
      return {
        ok: false,
        diagnostic: diagnosticAt(
          input,
          segmentOffset + i,
          'error',
          'JWT_INVALID_PADDING',
          `JWT ${segmentName} must use unpadded Base64URL (RFC 7515 §2); "=" padding is not valid here.`,
        ),
      };
    }
    const isUpper = ch >= 0x41 && ch <= 0x5a;
    const isLower = ch >= 0x61 && ch <= 0x7a;
    const isDigit = ch >= 0x30 && ch <= 0x39;
    const isUrlSafePunct = ch === 0x2d || ch === 0x5f;
    if (!isUpper && !isLower && !isDigit && !isUrlSafePunct) {
      return {
        ok: false,
        diagnostic: diagnosticAt(
          input,
          segmentOffset + i,
          'error',
          'JWT_INVALID_BASE64URL',
          `Invalid Base64URL character ${JSON.stringify(segment[i])} in ${segmentName}.`,
        ),
      };
    }
  }

  const decoded = decodeBase64Strict(
    segment,
    { autoDetectUrlSafe: true, ignoreWhitespace: false },
    { progress: () => undefined },
  );
  if (!decoded.ok) {
    const err = decoded.diagnostics[0];
    return {
      ok: false,
      diagnostic: diagnosticAt(
        input,
        segmentOffset + (err?.offset ?? 0),
        'error',
        err?.code === 'BASE64_INVALID_PADDING' ? 'JWT_INVALID_PADDING' : 'JWT_INVALID_BASE64URL',
        `${segmentName}: ${err?.message ?? 'Invalid Base64URL data.'}`,
      ),
    };
  }

  const payload = decoded.data as { isBinary?: boolean; bytes: Uint8Array };
  if (payload.isBinary && segmentName !== 'signature') {
    return {
      ok: false,
      diagnostic: diagnosticAt(
        input,
        segmentOffset,
        'error',
        'JWT_INVALID_UTF8',
        `JWT ${segmentName} does not decode to valid RFC 3629 UTF-8 JSON.`,
      ),
    };
  }

  return { ok: true, text: decoded.output ?? '', bytes: payload.bytes };
}

function astMemberValue(node: JsonAstNode, key: string): JsonAstNode | undefined {
  if (node.kind !== 'object') return undefined;
  // Last member wins when duplicate keys exist, matching JS claim consumers.
  for (let i = node.members.length - 1; i >= 0; i--) {
    const entry = node.members[i];
    if (entry && entry.key === key) return entry.value;
  }
  return undefined;
}

function decodeAstString(node: JsonAstNode | undefined): string | null {
  if (!node || node.kind !== 'string') return null;
  return node.value;
}

export function formatRelativeDelta(deltaSeconds: number): string {
  const abs = Math.abs(Math.trunc(deltaSeconds));
  if (abs < 60) return `${abs}s`;
  const mins = Math.floor(abs / 60);
  if (mins < 60) return `${mins}m ${abs % 60}s`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h ${mins % 60}m`;
  const days = Math.floor(hours / 24);
  if (days < 365) return `${days}d ${hours % 24}h`;
  const years = Math.floor(days / 365);
  return `${years}y ${days % 365}d`;
}

function evaluateTimestampClaim(
  claim: 'exp' | 'iat' | 'nbf',
  node: JsonAstNode | undefined,
  nowSeconds: number | undefined,
): JwtTimestampClaim | null {
  if (!node) return null;
  const labels = {
    exp: 'Expiration Time (exp)',
    iat: 'Issued At (iat)',
    nbf: 'Not Before (nbf)',
  } as const;

  if (node.kind !== 'number') {
    const preview =
      node.kind === 'array' ? '[array]' : node.kind === 'object' ? '{object}' : node.raw;
    return {
      claim,
      label: labels[claim],
      rawValue: preview,
      unixSeconds: null,
      isoUtc: null,
      statusText: `Non-numeric value (${preview}) — RFC 7519 NumericDate expects a number`,
      tone: 'warning',
    };
  }

  const num = Number(node.raw);
  const ms = num * 1000;
  if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) {
    return {
      claim,
      label: labels[claim],
      rawValue: node.raw,
      unixSeconds: null,
      isoUtc: null,
      statusText: 'Timestamp outside representable ISO 8601 Date range',
      tone: 'warning',
    };
  }

  const isoUtc = new Date(ms).toISOString();
  if (nowSeconds === undefined) {
    return {
      claim,
      label: labels[claim],
      rawValue: node.raw,
      unixSeconds: num,
      isoUtc,
      statusText: `${isoUtc} (Unix ${node.raw})`,
      tone: 'neutral',
    };
  }

  const diff = num - nowSeconds;
  if (claim === 'exp') {
    return diff <= 0
      ? {
          claim,
          label: labels[claim],
          rawValue: node.raw,
          unixSeconds: num,
          isoUtc,
          statusText: `Expired ${formatRelativeDelta(diff)} ago`,
          tone: 'error',
        }
      : {
          claim,
          label: labels[claim],
          rawValue: node.raw,
          unixSeconds: num,
          isoUtc,
          statusText: `Valid (expires in ${formatRelativeDelta(diff)})`,
          tone: 'success',
        };
  }

  if (claim === 'nbf') {
    return diff > 0
      ? {
          claim,
          label: labels[claim],
          rawValue: node.raw,
          unixSeconds: num,
          isoUtc,
          statusText: `Not yet active (starts in ${formatRelativeDelta(diff)})`,
          tone: 'warning',
        }
      : {
          claim,
          label: labels[claim],
          rawValue: node.raw,
          unixSeconds: num,
          isoUtc,
          statusText: `Active since ${formatRelativeDelta(diff)} ago`,
          tone: 'success',
        };
  }

  return {
    claim,
    label: labels[claim],
    rawValue: node.raw,
    unixSeconds: num,
    isoUtc,
    statusText:
      diff <= 0
        ? `Issued ${formatRelativeDelta(diff)} ago`
        : `Issued ${formatRelativeDelta(diff)} in the future`,
    tone: diff > 60 ? 'warning' : 'neutral',
  };
}

/**
 * Decodes compact JWS tokens locally with lossless JSON claim inspection and explicit JWE / alg:none handling.
 * Never logs token contents, stores tokens, touches the network, or claims signature verification.
 */
export const engine: Engine<JwtDecodeOptions | undefined> = (input, options, ctx): EngineResult => {
  const leadingWs = input.length - input.trimStart().length;
  const trimmed = input.trim();

  if (trimmed.length === 0) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          0,
          'error',
          'JWT_EMPTY_INPUT',
          'Paste a compact JWT (header.payload.signature) to decode locally.',
        ),
      ],
    };
  }

  if (/^bearer\s+/i.test(trimmed)) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          leadingWs,
          'error',
          'JWT_BEARER_PREFIX',
          'Input starts with "Bearer ". Remove the authorization scheme prefix and paste only the compact JWT.',
        ),
      ],
    };
  }

  ctx?.progress(0, trimmed.length);
  const parts = trimmed.split('.');

  if (parts.length === 5) {
    let headerJson: string | null = null;
    let alg: string | null = null;
    let enc: string | null = null;
    const hCheck = validateStrictBase64UrlSegment(
      parts[0] ?? '',
      input,
      leadingWs,
      'header',
      false,
    );
    if (hCheck.ok) {
      const hScan = scanJson(hCheck.text, {
        mode: 'format',
        indentUnit: '  ',
        maxDepth: JWT_MAX_JSON_DEPTH,
        maxOutputBytes: JWT_MAX_OUTPUT_BYTES,
      });
      if (hScan.ok) {
        headerJson = hScan.output ?? null;
        const parsed = parseJsonAst(hCheck.text, { maxDepth: JWT_MAX_JSON_DEPTH });
        if (parsed.ok) {
          alg = decodeAstString(astMemberValue(parsed.root, 'alg'));
          enc = decodeAstString(astMemberValue(parsed.root, 'enc'));
        }
      }
    }
    const message =
      'Encrypted token (JWE, 5 parts) — cannot decode payload locally without the decryption key.';
    const data: DecodedJwtData = {
      kind: 'jwe',
      partCount: 5,
      headerRaw: parts[0] ?? '',
      headerJson,
      alg,
      enc,
      message,
    };
    const out = headerJson ? `${message}\n\nProtected Header (JOSE):\n${headerJson}` : message;
    ctx?.progress(trimmed.length, trimmed.length);
    return {
      ok: true,
      output: out,
      data,
      diagnostics: [diagnosticAt(input, leadingWs, 'warning', 'JWT_ENCRYPTED_JWE', message)],
    };
  }

  if (parts.length !== 3) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          leadingWs,
          'error',
          'JWT_INVALID_SEGMENTS',
          `Expected 3 dot-separated JWS segments (header.payload.signature), or 5 for JWE; found ${parts.length}.`,
        ),
      ],
    };
  }

  const headerSeg = parts[0] ?? '';
  const payloadSeg = parts[1] ?? '';
  const sigSeg = parts[2] ?? '';

  const headerOffset = leadingWs;
  const payloadOffset = leadingWs + headerSeg.length + 1;
  const sigOffset = payloadOffset + payloadSeg.length + 1;

  const hDecoded = validateStrictBase64UrlSegment(headerSeg, input, headerOffset, 'header', false);
  if (!hDecoded.ok) return { ok: false, diagnostics: [hDecoded.diagnostic] };

  const pDecoded = validateStrictBase64UrlSegment(
    payloadSeg,
    input,
    payloadOffset,
    'payload',
    false,
  );
  if (!pDecoded.ok) return { ok: false, diagnostics: [pDecoded.diagnostic] };

  const sDecoded = validateStrictBase64UrlSegment(sigSeg, input, sigOffset, 'signature', true);
  if (!sDecoded.ok) return { ok: false, diagnostics: [sDecoded.diagnostic] };

  const hFormatted = scanJson(hDecoded.text, {
    mode: 'format',
    indentUnit: '  ',
    maxDepth: JWT_MAX_JSON_DEPTH,
    maxOutputBytes: JWT_MAX_OUTPUT_BYTES,
  });
  if (!hFormatted.ok) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          headerOffset,
          'error',
          'JWT_INVALID_HEADER_JSON',
          `Header is not valid JSON: ${hFormatted.diagnostics[0]?.message ?? 'parse error'}`,
        ),
      ],
    };
  }

  const hAst = parseJsonAst(hDecoded.text, { maxDepth: JWT_MAX_JSON_DEPTH });
  if (!hAst.ok || hAst.root.kind !== 'object') {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          headerOffset,
          'error',
          'JWT_INVALID_HEADER_TYPE',
          'JWT header must decode to a JSON object.',
        ),
      ],
    };
  }

  const pFormatted = scanJson(pDecoded.text, {
    mode: 'format',
    indentUnit: '  ',
    maxDepth: JWT_MAX_JSON_DEPTH,
    maxOutputBytes: JWT_MAX_OUTPUT_BYTES,
  });
  if (!pFormatted.ok) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          payloadOffset,
          'error',
          'JWT_INVALID_PAYLOAD_JSON',
          `Payload is not valid JSON: ${pFormatted.diagnostics[0]?.message ?? 'parse error'}`,
        ),
      ],
    };
  }

  const pAst = parseJsonAst(pDecoded.text, { maxDepth: JWT_MAX_JSON_DEPTH });
  const alg = decodeAstString(astMemberValue(hAst.root, 'alg'));
  const typ = decodeAstString(astMemberValue(hAst.root, 'typ'));
  const kid = decodeAstString(astMemberValue(hAst.root, 'kid'));
  const isAlgNone = alg !== null && alg.toLowerCase() === 'none';

  const nowSeconds = options?.nowSeconds;
  const claims: JwtTimestampClaim[] = [];
  if (pAst.ok && pAst.root.kind === 'object') {
    for (const c of ['exp', 'iat', 'nbf'] as const) {
      const evaluated = evaluateTimestampClaim(c, astMemberValue(pAst.root, c), nowSeconds);
      if (evaluated) claims.push(evaluated);
    }
  }

  const expClaim = claims.find((c) => c.claim === 'exp');
  const nbfClaim = claims.find((c) => c.claim === 'nbf');
  const expirySummary: { label: string; tone: 'neutral' | 'success' | 'warning' | 'error' } =
    expClaim?.tone === 'error'
      ? { label: 'Expired', tone: 'error' }
      : nbfClaim?.tone === 'warning'
        ? { label: 'Not yet active', tone: 'warning' }
        : expClaim?.tone === 'success'
          ? { label: 'Not expired (unverified)', tone: 'success' }
          : expClaim?.isoUtc
            ? { label: `exp ${expClaim.isoUtc}`, tone: 'neutral' }
            : { label: 'No exp claim', tone: 'neutral' };

  const diagnostics: Diagnostic[] = [
    diagnosticAt(
      input,
      sigOffset,
      'warning',
      'JWT_SIGNATURE_NOT_VERIFIED',
      'Signature is NOT verified. Decoding inspects Base64URL JSON claims only and does not prove authenticity.',
    ),
  ];

  if (isAlgNone) {
    diagnostics.push(
      diagnosticAt(
        input,
        headerOffset,
        'warning',
        'JWT_ALG_NONE',
        'Unsecured JWT (alg: "none"): this token has no cryptographic signature and can be altered by anyone.',
      ),
    );
  }
  if (expClaim?.tone === 'error') {
    diagnostics.push(
      diagnosticAt(
        input,
        payloadOffset,
        'warning',
        'JWT_EXPIRED',
        `Token expired (${expClaim.isoUtc}).`,
      ),
    );
  }
  if (nbfClaim?.tone === 'warning' && nbfClaim.isoUtc) {
    diagnostics.push(
      diagnosticAt(
        input,
        payloadOffset,
        'warning',
        'JWT_NOT_YET_VALID',
        `Token nbf (${nbfClaim.isoUtc}) is in the future.`,
      ),
    );
  }

  const headerJson = hFormatted.output ?? '{}';
  const payloadJson = pFormatted.output ?? '{}';
  const reportText = [
    '// NOTICE: Signature is NOT verified. Decoded locally for inspection only.',
    ...(isAlgNone
      ? ['// WARNING: Unsecured JWT (alg: "none") carries no cryptographic signature.']
      : []),
    '',
    '=== HEADER ===',
    headerJson,
    '',
    '=== PAYLOAD ===',
    payloadJson,
    '',
    '=== SIGNATURE (RAW BASE64URL, UNVERIFIED) ===',
    sigSeg || '(empty)',
    ...(claims.length
      ? [
          '',
          '=== TIMESTAMPS (UTC) ===',
          ...claims.map((c) => `${c.label}: ${c.isoUtc ?? c.rawValue} (raw: ${c.rawValue})`),
        ]
      : []),
  ].join('\n');

  ctx?.progress(trimmed.length, trimmed.length);

  const data: DecodedJwtData = {
    kind: 'jws',
    partCount: 3,
    headerJson,
    payloadJson,
    signatureRaw: sigSeg,
    signatureBytes: sDecoded.bytes.length,
    alg,
    typ,
    kid,
    isAlgNone,
    claims,
    expirySummary,
  };

  return {
    ok: true,
    output: reportText,
    data,
    diagnostics,
  };
};
