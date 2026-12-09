import assert from 'node:assert/strict';
import {
  detectPiiFromText,
  REDACTION_PRESETS,
  redactLinesWithBoxes,
} from '../src/services/redactionEngine.ts';

// 1. Test OCR detection on raw chat lines with phone, @handle, email, and name
const sample = [
  'Rohan Mehta (@rohan_m99)',
  'Email me at rohan.mehta@example.com',
  'Call me on +91 98104-55219 when you arrive',
];

const detected = detectPiiFromText(sample);
assert.equal(detected.summary.namesRedacted, 1, 'Expected 1 name redacted');
assert.equal(detected.summary.handlesRedacted, 2, 'Expected 1 @handle + 1 email redacted');
assert.equal(detected.summary.phonesRedacted, 1, 'Expected 1 phone redacted');
assert.ok(!detected.redactedLines.join('\n').includes('98104'), 'Phone digits leaked');
assert.ok(!detected.redactedLines.join('\n').includes('@rohan_m99'), 'Handle leaked');
assert.ok(!detected.redactedLines.join('\n').includes('rohan.mehta@example.com'), 'Email leaked');
assert.ok(!detected.redactedLines.join('\n').includes('Rohan Mehta'), 'Name leaked');

// 2. Test preset redaction
const preset = REDACTION_PRESETS[0];
const presetOut = redactLinesWithBoxes(preset.rawLines, preset.defaultBoxes);
assert.equal(presetOut.summary.facesBlurred, 1);
assert.equal(presetOut.summary.phonesRedacted, 1);
assert.equal(presetOut.summary.handlesRedacted, 1);
assert.equal(presetOut.summary.namesRedacted, 1);
assert.ok(!presetOut.redactedLines.join('\n').includes('+91 98104-55219'));

console.log('PASS: On-device PII auto-redaction engine verified (0 PII leaks).');
