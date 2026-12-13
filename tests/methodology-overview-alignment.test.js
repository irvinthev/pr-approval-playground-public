const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const files = ['index.html', 'field-guide-v2.html', 'v2/field-guide.html'];
const names = [
  'Understand the capability',
  'Establish permissible autonomy',
  'Assess risk and consequences',
  'Evaluate safeguards and alternatives',
  'Validate assertions',
  'Conclude and govern ongoing reliance'
];
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

for (const file of files) {
  test(file + ' presents the same six-step working methodology', () => {
    const html = read(file);
    assert.equal((html.match(/data-methodology-version="0\.2\.1"/g) || []).length, 1);
    const steps = [...html.matchAll(/data-method-step="(\d+)"[^>]*>\s*(?:<span>\d+<\/span>)?<strong>([^<]+)<\/strong>/g)]
      .map(match => [Number(match[1]), match[2].replace(/\.$/, '')]);
    assert.deepEqual(steps, names.map((name, index) => [index + 1, name]));
    assert.match(html, /Human authorization establishes or materially changes business intent/);
    assert.match(html, /not six approval gates/);
    assert.match(html, /not a verified assurance conclusion or a production authorization/);
  });
}
for (const file of files.slice(0, 2)) {
  test(file + ' preserves the four existing navigation destinations', () => {
    const html = read(file);
    for (const id of ['page-overview', 'page-evaluate', 'page-assurance', 'page-lab']) {
      assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1);
    }
    assert.match(html, /\.fg-method-steps\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  });
}
