import assert from 'node:assert/strict';
import mukProp, { mukProp as namedMukProp, property } from '..';

describe('Exports', () => {
  it('Exposes function as default and named export', () => {
    assert.strictEqual(mukProp, namedMukProp);
    assert.strictEqual(mukProp.mukProp, mukProp);
    assert.strictEqual(mukProp.default, mukProp);
    assert.strictEqual(mukProp.property, property);
  });
});
