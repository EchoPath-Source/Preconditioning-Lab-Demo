import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseDiagnosticInput} from '../visual-diagnostic-demo-v1/input-parser.mjs';

const fixture = name => readFileSync(new URL('../sample-data/' + name, import.meta.url), 'utf8');

for (const name of [
  'spec005_boundary_stress_scene_v0.json',
  'spec005_carry_retention_scene_v0.json',
  'mixed_scene_qrrg_pair_spec005_scene_v0.json',
  'spec005_culling_scene_v0.json'
]) {
  test('loads shipped JSON scene: ' + name, () => {
    const text = fixture(name);
    const parsed = parseDiagnosticInput(text, name);
    assert.equal(parsed.kind, 'scene');
    assert.deepEqual(parsed.value, JSON.parse(text));
  });
}

for (const name of [
  'qrrg_repair_stress_events_v0.jsonl',
  'mixed_scene_qrrg_pair_events_v0.jsonl',
  'qrrg_repair_events_v0.jsonl'
]) {
  test('loads shipped JSONL log: ' + name, () => {
    const text = fixture(name);
    const parsed = parseDiagnosticInput(text, name);
    assert.equal(parsed.kind, 'event log');
    assert.deepEqual(parsed.value, text.trim().split(/\r?\n/).filter(line => line.trim()).map(line => JSON.parse(line)));
  });
}

const event = {schema_version: 'qrrg_repair_event_v0', qrrg_event: 'bridge_accept'};

test('a pretty-printed event array is JSON, not JSONL', () => {
  assert.deepEqual(parseDiagnosticInput(JSON.stringify([event], null, 2), 'events.json'), {
    kind: 'event array', value: [event]
  });
});

test('an extensionless JSONL log falls back only after complete JSON parse fails', () => {
  const content = JSON.stringify(event) + '\r\n\r\n' + JSON.stringify(event);
  assert.deepEqual(parseDiagnosticInput(content, 'events'), {kind: 'event log', value: [event, event]});
});

test('an explicit single-line JSONL log retains event-log semantics', () => {
  assert.deepEqual(parseDiagnosticInput(JSON.stringify(event), 'events.JSONL'), {
    kind: 'event log', value: [event]
  });
});

test('invalid or unsupported documents fail without a null dereference', () => {
  assert.throws(() => parseDiagnosticInput('   ', 'blank.json'), /Empty file/);
  for (const text of ['null', '[null]', '[]', '{"schema_version":"unknown"}']) {
    assert.throws(() => parseDiagnosticInput(text, 'wrong.json'), /Unsupported JSON schema_version/);
  }
  assert.throws(() => parseDiagnosticInput('{"broken":', 'broken.json'), SyntaxError);
  assert.throws(() => parseDiagnosticInput('null', 'wrong.jsonl'), /Unsupported JSONL event shape/);
});
