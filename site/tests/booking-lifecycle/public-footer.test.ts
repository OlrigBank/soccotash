import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { publicFooterSchema, publicContactSchema } from '../../src/lib/public-footer.ts';

test('CMS footer fields validate edits and reject unsafe or incomplete content', async () => {
  const footer = parse(await readFile(new URL('../../src/data/settings/public-footer.yml', import.meta.url), 'utf8'));
  const contact = publicContactSchema.parse(parse(await readFile(new URL('../../src/data/settings/contact.yml', import.meta.url), 'utf8')));
  assert.equal(contact.phone, '+44 7340 035507');
  assert.equal(contact.whatsapp, contact.phone);
  assert.equal(publicFooterSchema.parse({ ...footer, heading: 'A different heading' }).heading, 'A different heading');
  assert.equal(publicFooterSchema.safeParse({ ...footer, paragraph: '' }).success, false);
  for (const href of ['javascript:alert(1)', '//other.example', '/\\other.example']) {
    assert.equal(publicFooterSchema.safeParse({ ...footer, navigation: [{ label: 'Unsafe', href }] }).success, false);
  }
  assert.equal(publicContactSchema.safeParse({ ...contact, email: 'invalid' }).success, false);
  const cms = parse(await readFile(new URL('../../../.pages.yml', import.meta.url), 'utf8'));
  const settings = cms.content.flatMap((item: any) => item.name === 'settings' ? item.items : [item]);
  assert.ok(settings.some((item: any) => item.name === 'public-footer'));
});
