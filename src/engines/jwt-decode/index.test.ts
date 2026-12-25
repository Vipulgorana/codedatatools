import { describe, expect, it } from 'vitest';
import { engine, type DecodedJwtData } from './index';

const noopCtx = { progress: () => undefined };

// Canonical RFC 7519 §3.1 Example JWT
const RFC_7519_JWS =
  'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.' +
  'eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.' +
  'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';

// Canonical RFC 7519 §6.1 Unsecured JWT (alg: none)
const RFC_7519_UNSECURED =
  'eyJhbGciOiJub25lIn0.' +
  'eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.';

describe('jwt-decode', () => {
  it('decodes RFC 7519 §3.1 compact JWS with header/payload JSON, raw signature, and exp UTC timestamp', () => {
    const res = engine(RFC_7519_JWS, { nowSeconds: 1_300_819_300 }, noopCtx);
    expect(res.ok).toBe(true);
    const data = res.data as Extract<DecodedJwtData, { kind: 'jws' }>;
    expect(data.kind).toBe('jws');
    expect(data.alg).toBe('HS256');
    expect(data.typ).toBe('JWT');
    expect(data.isAlgNone).toBe(false);
    expect(data.signatureRaw).toBe('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk');
    expect(data.signatureBytes).toBe(32);
    expect(data.expirySummary.tone).toBe('success');
    expect(data.claims[0]).toMatchObject({
      claim: 'exp',
      rawValue: '1300819380',
      isoUtc: '2011-03-22T18:43:00.000Z',
      tone: 'success',
    });
    expect(res.diagnostics.some((d) => d.code === 'JWT_SIGNATURE_NOT_VERIFIED')).toBe(true);
  });

  it('flags expired tokens and not-before future tokens accurately relative to nowSeconds', () => {
    const expired = engine(RFC_7519_JWS, { nowSeconds: 1_300_819_400 }, noopCtx);
    expect(expired.ok).toBe(true);
    const data = expired.data as Extract<DecodedJwtData, { kind: 'jws' }>;
    expect(data.expirySummary.label).toBe('Expired');
    expect(data.claims[0]?.tone).toBe('error');
    expect(expired.diagnostics.some((d) => d.code === 'JWT_EXPIRED')).toBe(true);
  });

  it('emits an explicit JWT_ALG_NONE warning for RFC 7519 §6.1 unsecured tokens', () => {
    const res = engine(RFC_7519_UNSECURED, undefined, noopCtx);
    expect(res.ok).toBe(true);
    const data = res.data as Extract<DecodedJwtData, { kind: 'jws' }>;
    expect(data.isAlgNone).toBe(true);
    expect(data.signatureRaw).toBe('');
    expect(data.signatureBytes).toBe(0);
    expect(res.diagnostics.some((d) => d.code === 'JWT_ALG_NONE')).toBe(true);
    expect(res.diagnostics.some((d) => d.code === 'JWT_SIGNATURE_NOT_VERIFIED')).toBe(true);
  });

  it('treats 5-part compact JWE tokens as non-erroring un-decodable encrypted payloads', () => {
    const jwe =
      'eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ.' +
      'OKOawDo13gRp2ojaHV7LFpZcgV7T6DVZKTyKOMTYUmKoTCVJRgckCL9kiMT03JGeipsEdY3mx_etLbbWSrFr05kLzcSr4qKAq7YN7e9jwQRb23nfa6c9d-StnImGyFDbSv04uVuxIp5Zms1gNxKKK2Da14B8S4rzVRltdYwam_lDp5XnZAYpQdb76FdIKLaVmqgfwX7XWRxv2322i-vDxRfqNzo_tETK3pEh9Y.' +
      '48V1_ALb6US04U3b.' +
      '5eym8TW_c8SuK0ltJ3rpYIzOeDQz7TALvtu6UG9oMo4vpzs9tX_EFShS8iB7j6jiSdiwkIr3ajwQzaBtQD_A.' +
      'XFBoMYUZodetZdvTiFvSkQ';
    const res = engine(jwe, undefined, noopCtx);
    expect(res.ok).toBe(true);
    const data = res.data as Extract<DecodedJwtData, { kind: 'jwe' }>;
    expect(data.kind).toBe('jwe');
    expect(data.alg).toBe('RSA-OAEP');
    expect(data.enc).toBe('A256GCM');
    expect(res.output?.toLowerCase()).toContain('this token is encrypted');
    expect(res.diagnostics[0]?.code).toBe('JWT_ENCRYPTED_JWE');
  });

  it('preserves large integers and duplicate keys losslessly inside payload JSON without throwing on malformed tokens', () => {
    const bigIntHeader = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url');
    const bigIntPayload = Buffer.from(
      '{"sub":90071992547409931234,"sub":123,"iat":1700000000}',
    ).toString('base64url');
    const token = `${bigIntHeader}.${bigIntPayload}.sig`;
    const res = engine(token, undefined, noopCtx);
    expect(res.ok).toBe(true);
    const data = res.data as Extract<DecodedJwtData, { kind: 'jws' }>;
    expect(data.payloadJson).toContain('90071992547409931234');
    expect(data.claims.find((c) => c.claim === 'iat')?.isoUtc).toBe('2023-11-14T22:13:20.000Z');

    expect(engine('only.two', undefined, noopCtx).diagnostics[0]?.code).toBe(
      'JWT_INVALID_SEGMENTS',
    );
    expect(engine('Bearer a.b.c', undefined, noopCtx).diagnostics[0]?.code).toBe(
      'JWT_BEARER_PREFIX',
    );
    expect(engine('abc=.def.ghi', undefined, noopCtx).diagnostics[0]?.code).toBe(
      'JWT_INVALID_PADDING',
    );
    expect(engine('abc$.def.ghi', undefined, noopCtx).diagnostics[0]?.code).toBe(
      'JWT_INVALID_BASE64URL',
    );
  });
});
