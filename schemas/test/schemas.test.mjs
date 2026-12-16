import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const repo = path.resolve(root, '..');
const BASE = 'https://raw.githubusercontent.com/MwayaB/VCH/main/schemas/';
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const listJson = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();

const ajv = new Ajv2020({ strict: true, strictRequired: false, allErrors: true });
addFormats(ajv);
const schemaFiles = fs.readdirSync(root).filter((f) => f.endsWith('.schema.json')).sort();
for (const f of schemaFiles) ajv.addSchema(readJson(path.join(root, f)));

const validator = (ref) => {
  const v = ajv.getSchema(BASE + ref);
  assert.ok(v, `no schema for ${ref}`);
  return v;
};
const PAYLOAD = (t) => `payloads.schema.json#/$defs/${t}`;
const registry = readJson(path.join(root, 'event-types.json'));
const types = registry.types.map((t) => t.type);

test('every schema file compiles', () => {
  assert.ok(schemaFiles.length >= 10);
  for (const f of schemaFiles) {
    const s = readJson(path.join(root, f));
    assert.ok(ajv.getSchema(s.$id), `${f} did not compile`);
  }
  for (const t of types) validator(PAYLOAD(t));
});

test('the registry, the envelope, the payload definitions and the fixtures agree', () => {
  const envSchema = readJson(path.join(root, 'envelope.schema.json'));
  assert.deepEqual([...envSchema.$defs.eventType.anyOf[0].enum].sort(), [...types].sort());
  const defs = Object.keys(readJson(path.join(root, 'payloads.schema.json')).$defs).sort();
  assert.deepEqual(defs, [...types].sort());
  const payloadFixtures = listJson(path.join(root, 'fixtures/valid/payloads')).map((f) => f.replace('.json', '')).sort();
  assert.deepEqual(payloadFixtures, [...types].sort());
  const core = new Set(['obligation.asserted', 'obligation.accepted', 'performance.completed', 'payment.settled', 'fiscal.registered', 'loan.delinquent', 'loan.defaulted']);
  for (const t of registry.types) for (const c of t.asserts) assert.ok(core.has(c), `${t.type} asserts unknown claim ${c}`);
});

test('valid payload fixtures validate', () => {
  for (const t of types) {
    const v = validator(PAYLOAD(t));
    const inst = readJson(path.join(root, 'fixtures/valid/payloads', `${t}.json`));
    assert.ok(v(inst), `${t}: ${JSON.stringify(v.errors)}`);
  }
});

test('valid envelope fixtures validate', () => {
  const v = validator('envelope.schema.json');
  const files = listJson(path.join(root, 'fixtures/valid/envelopes'));
  assert.ok(files.length >= types.length + 5);
  for (const f of files) {
    const inst = readJson(path.join(root, 'fixtures/valid/envelopes', f));
    assert.ok(v(inst), `${f}: ${JSON.stringify(v.errors)}`);
  }
});

const OTHER = {
  'request.json': 'request.schema.json', 'request-with-authorisation.json': 'request.schema.json', 'response.json': 'response.schema.json',
  'presentation.json': 'presentation.schema.json', 'presentation-holder-initiated.json': 'presentation.schema.json',
  'bundle-manifest.json': 'bundle-manifest.schema.json',
  'policy-permissive.json': 'policy.schema.json', 'policy-standard.json': 'policy.schema.json', 'policy-strict.json': 'policy.schema.json',
  'verification-report.json': 'verification-report.schema.json',
  'credential-LegalEntity.json': 'credential-claims.schema.json', 'credential-PersonIdentity.json': 'credential-claims.schema.json', 'credential-Representation.json': 'credential-claims.schema.json',
  'locator-record.json': 'locator-record.schema.json',
};
test('valid fixtures for messages, presentations, bundles, policies, reports and credentials validate', () => {
  const files = listJson(path.join(root, 'fixtures/valid/other'));
  assert.deepEqual(files, Object.keys(OTHER).sort());
  for (const [f, schema] of Object.entries(OTHER)) {
    const v = validator(schema);
    const inst = readJson(path.join(root, 'fixtures/valid/other', f));
    assert.ok(v(inst), `${f}: ${JSON.stringify(v.errors)}`);
  }
});

test('every invalid case is rejected', () => {
  const { cases } = readJson(path.join(root, 'fixtures/invalid/cases.json'));
  assert.ok(cases.length >= 100);
  const names = new Set();
  for (const c of cases) {
    assert.ok(!names.has(c.name), `duplicate case name: ${c.name}`);
    names.add(c.name);
    const v = validator(c.schema);
    const ok = v(c.instance);
    if (process.env.VERBOSE) console.log(`${ok ? 'ACCEPTED' : 'rejected'} | ${c.name} | ${(v.errors || []).slice(0, 2).map((e) => `${e.instancePath || '/'} ${e.keyword}`).join('; ')}`);
    assert.equal(ok, false, `should have been rejected: ${c.name}`);
  }
});

// ---- sealing and delivery ----
const SEALING = {
  'sealed-event.json': 'sealed-event.schema.json',
  'wrap.json': 'common.schema.json#/$defs/wrap',
  'delivery-inline.json': 'delivery.schema.json',
  'delivery-hint.json': 'delivery.schema.json',
  'delivery-receipt.json': 'delivery-receipt.schema.json',
  'statement-single.json': 'key-agreement-statement.schema.json',
  'statement-multidevice-recovery.json': 'key-agreement-statement.schema.json',
  'statement-pkh-eip712.json': 'key-agreement-statement.schema.json',
};
test('valid sealing and delivery fixtures validate', () => {
  assert.deepEqual(listJson(path.join(root, 'fixtures/valid/sealing')), Object.keys(SEALING).sort());
  for (const [f, schema] of Object.entries(SEALING)) {
    const v = validator(schema);
    const inst = readJson(path.join(root, 'fixtures/valid/sealing', f));
    assert.ok(v(inst), `${f}: ${JSON.stringify(v.errors)}`);
  }
});

// Checks that JSON Schema cannot express.
const semantic = {
  digestsSorted: { schema: 'envelope.schema.json', run: (e) => { const d = e.payloadCommitment?.digests; return !d || d.every((x, i) => i === 0 || d[i - 1] < x); } },
  deliveryIdMatches: { schema: 'delivery.schema.json', run: (m) => !m.sealed || m.sealed.id === m.id },
  statementKeysBelong: { schema: 'key-agreement-statement.schema.json', run: (s) =>
      s.keys.every((k) => k.keyId.startsWith(s.did + '#')) && s.proof.kid.startsWith(s.did + '#') &&
      (s.revoked ?? []).every((r) => r.startsWith(s.did + '#') && !s.keys.some((k) => k.keyId === r)) },
};
test('valid fixtures pass the semantic checks', () => {
  for (const f of listJson(path.join(root, 'fixtures/valid/envelopes'))) {
    const e = readJson(path.join(root, 'fixtures/valid/envelopes', f));
    assert.ok(semantic.digestsSorted.run(e), `${f}: digests not sorted`);
  }
  for (const f of ['delivery-inline.json', 'delivery-hint.json']) {
    assert.ok(semantic.deliveryIdMatches.run(readJson(path.join(root, 'fixtures/valid/sealing', f))), f);
  }
  for (const f of listJson(path.join(root, 'fixtures/valid/sealing')).filter((n) => n.startsWith('statement-'))) {
    assert.ok(semantic.statementKeysBelong.run(readJson(path.join(root, 'fixtures/valid/sealing', f))), f);
  }
});
test('semantic invalid cases pass JSON Schema and fail their check', () => {
  const { cases } = readJson(path.join(root, 'fixtures/invalid/semantic.json'));
  assert.ok(cases.length >= 5);
  for (const c of cases) {
    const chk = semantic[c.check];
    assert.ok(chk, `unknown check ${c.check}`);
    const v = validator(chk.schema);
    assert.ok(v(c.instance), `${c.name} should be schema-valid: ${JSON.stringify(v.errors)}`);
    assert.equal(chk.run(c.instance), false, `${c.name} should fail ${c.check}`);
  }
});

// ---- spec examples ----
const filler = (s) => crypto.createHash('sha256').update(s).digest('hex');
const SAMPLE = {
  jws: 'eyJhbGciOiJFZERTQSJ9..c2lnbmF0dXJl',
  sdjwt: 'eyJhbGciOiJFZERTQSJ9.eyJpc3MiOiJkaWQ6d2ViOmt5Yy5leGFtcGxlIn0.c2lnbmF0dXJl~WyJzYWx0IiwibmFtZSIsInZhbHVlIl0',
  disclosure: 'WyJzYWx0IiwibmFtZSIsInZhbHVlIl0',
  sig: 'c2lnbmF0dXJl',
};
const sampleEnvelope = () => structuredClone(readJson(path.join(root, 'fixtures/valid/envelopes/InvoiceIssued.json')));
function expand(node, key) {
  if (Array.isArray(node)) return node.map((x) => expand(x, key));
  if (node && typeof node === 'object') {
    const keys = Object.keys(node);
    if (keys.length === 1 && keys[0] === '...') return sampleEnvelope();
    return Object.fromEntries(keys.map((k) => [k, expand(node[k], k)]));
  }
  if (typeof node !== 'string') return node;
  if (node.startsWith('urn:vch:evt:sha256:') && !/^urn:vch:evt:sha256:[0-9a-f]{64}$/.test(node)) return 'urn:vch:evt:sha256:' + filler(node);
  if (node.startsWith('sha256:') && !/^sha256:[0-9a-f]{64}$/.test(node)) return 'sha256:' + filler(node);
  if ((key === 'root' || key === 'path') && node.startsWith('0x') && !/^0x[0-9a-fA-F]{64}$/.test(node)) return '0x' + filler(node);
  if (key === 'jws' && node.includes('...')) return SAMPLE.jws;
  if ((key === 'credential' || key === 'authorityCredential') && node.endsWith('...')) return SAMPLE.sdjwt;
  if (key === 'sig' && node.includes('...')) return SAMPLE.sig;
  if (key === 'disclosures' && node.startsWith('<')) return SAMPLE.disclosure;
  if (key === 'credentials' && node.startsWith('<')) return SAMPLE.sdjwt;
  if ((key === 'evidence' || key === 'observations') && node.startsWith('<')) return sampleEnvelope();
  return node;
}
function jsonBlocks(file) {
  const out = [];
  let heading = '';
  const counts = {};
  let inBlock = false;
  let buf = [];
  for (const line of fs.readFileSync(path.join(repo, file), 'utf8').split('\n')) {
    if (!inBlock && /^#{1,6} /.test(line)) { heading = line.replace(/^#+\s*/, '').trim(); continue; }
    if (!inBlock && line.trim() === '```json') { inBlock = true; buf = []; continue; }
    if (inBlock && line.trim() === '```') {
      inBlock = false;
      const n = counts[heading] ?? 0;
      counts[heading] = n + 1;
      out.push({ file, heading, n, text: buf.join('\n') });
      continue;
    }
    if (inBlock) buf.push(line);
  }
  return out;
}
const P = PAYLOAD;
const S2 = 'spec/02-schemas.md';
const MAP = [
  [S2, 'Envelope', 0, 'envelope.schema.json'],
  [S2, 'InvoiceIssued: minimal', 0, P('InvoiceIssued')],
  [S2, 'InvoiceIssued: full', 0, P('InvoiceIssued')],
  [S2, 'PaymentRecorded', 0, P('PaymentRecorded')],
  [S2, 'PaymentRecorded', 1, 'common.schema.json#/$defs/accountRef'],
  [S2, 'PaymentRecorded', 2, P('PaymentRecorded')],
  [S2, 'AgreementRecorded', 0, P('AgreementRecorded')],
  [S2, 'EvidenceRecorded', 0, P('EvidenceRecorded')],
  [S2, 'ObservationRecorded', 0, P('ObservationRecorded')],
  [S2, 'Identity and authority', 0, P('IdentityAttested')],
  [S2, 'Identity and authority', 1, P('AuthorityDelegated')],
  [S2, 'Identity and authority', 2, P('KeyRotated')],
  [S2, 'Authorisations', 0, P('AuthorisationGranted')],
  [S2, 'Disputes', 0, P('DisputeResolved')],
  [S2, 'Request', 0, 'request.schema.json'],
  [S2, 'Response', 0, 'response.schema.json'],
  ['spec/04-identity.md', 'Identity credentials', 0, 'credential-claims.schema.json'],
  ['spec/09-export-bundle.md', 'Manifest', 0, 'bundle-manifest.schema.json'],
  ['spec/10-artifacts.md', 'Presentation shape', 0, 'presentation.schema.json'],
  ['spec/14-reducers.md', 'Verification report', 0, 'verification-report.schema.json'],
  ['spec/15-hosts-and-locators.md', 'Discovery', 0, 'locator-record.schema.json'],
  ['spec/16-sealing-and-delivery.md', 'Sealed event', 0, 'sealed-event.schema.json'],
  ['spec/16-sealing-and-delivery.md', 'Key wrap', 0, 'common.schema.json#/$defs/wrap'],
  ['spec/16-sealing-and-delivery.md', 'Key-agreement statements', 0, 'key-agreement-statement.schema.json'],
  ['spec/16-sealing-and-delivery.md', 'Delivery messages', 0, 'delivery.schema.json'],
  ['spec/16-sealing-and-delivery.md', 'Delivery receipts', 0, 'delivery-receipt.schema.json'],
];
const SKIP = [['spec/03-signing-anchoring.md', 'Settlement references', 0, 'template with a placeholder method id']];
const specFiles = () => fs.readdirSync(path.join(repo, 'spec')).filter((f) => f.endsWith('.md')).sort().map((f) => `spec/${f}`).concat(['examples/live-demo.md']);

test('every JSON example in the spec is mapped to a schema or explicitly skipped', () => {
  const unmapped = [];
  for (const f of specFiles()) {
    for (const b of jsonBlocks(f)) {
      const hit = MAP.concat(SKIP).some(([file, h, n]) => file === b.file && b.heading.startsWith(h) && b.n === n);
      if (!hit) unmapped.push(`${b.file} | ${b.heading} | #${b.n}`);
    }
  }
  assert.deepEqual(unmapped, []);
});

test('every mapped spec example validates against its schema', () => {
  let count = 0;
  for (const [file, h, n, schema] of MAP) {
    const blocks = jsonBlocks(file).filter((b) => b.heading.startsWith(h) && b.n === n);
    assert.equal(blocks.length, 1, `no example for ${file} | ${h} | #${n}`);
    const inst = expand(JSON.parse(blocks[0].text), '');
    const v = validator(schema);
    assert.ok(v(inst), `${file} | ${h} | #${n}: ${JSON.stringify(v.errors)}`);
    count += 1;
  }
  assert.equal(count, MAP.length);
});
