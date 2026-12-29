// Parse only the public v1 diagnostic contracts; rendering remains in index.html.
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isEvent = value => isObject(value) &&
  (value.schema_version === 'qrrg_repair_event_v0' || value.qrrg_event || value.patch_type);

function parseJsonl(text) {
  const events = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => JSON.parse(line));
  if (!events.length || !events.every(isEvent)) throw new Error('Unsupported JSONL event shape');
  return {kind: 'event log', value: events};
}

export function parseDiagnosticInput(text, name = 'local file') {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Empty file');
  if (String(name).toLowerCase().endsWith('.jsonl')) return parseJsonl(trimmed);

  // JSON can contain newlines and nested objects. Try the complete document
  // before using JSONL fallback for extensionless or mislabeled event logs.
  let obj;
  try {
    obj = JSON.parse(trimmed);
  } catch (error) {
    if (/\n\s*\{/.test(trimmed)) return parseJsonl(trimmed);
    throw error;
  }
  if (isObject(obj) && obj.schema_version === 'spec005_culling_scene_v0') {
    return {kind: 'scene', value: obj};
  }
  if (Array.isArray(obj) && obj.length && obj.every(isEvent)) {
    return {kind: 'event array', value: obj};
  }
  throw new Error('Unsupported JSON schema_version: ' + (isObject(obj) && obj.schema_version || 'missing'));
}
