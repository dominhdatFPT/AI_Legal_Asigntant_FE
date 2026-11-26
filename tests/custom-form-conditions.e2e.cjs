const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');

const base = process.env.BASE_URL || 'http://localhost:3100';
const endpoint = '/api/procedures/form-templates/conditional-template';

for (const separateRecipientSection of [false, true]) {
  test(separateRecipientSection ? 'one section after filtering: submit and export' : 'one section: submit and export', async () => {
    const recipient = { field: 'agency.office', equals: 'Office A' };
    const individual = { field: 'main.kind', equals: 'individual' };
    const organization = { field: 'main.kind', equals: 'organization' };
    const textField = (key, condition) => ({ key, label: key, type: 'text', required: true, condition });
    const agency = { instance_id: 'agency', fields: [{ ...textField('office'), label: 'Cơ quan tiếp nhận' }] };
    const main = { instance_id: 'main', fields: [
      { key: 'kind', label: 'Kind', type: 'select', required: true, options: ['individual', 'organization'] },
      textField('person', individual), textField('organization', organization), textField('office_note', recipient)
    ] };
    const sections = [{ id: 'main', title: 'Applicant', blocks: [main] }];
    if (separateRecipientSection) sections.unshift({ id: 'agency', title: 'Cơ quan tiếp nhận', blocks: [agency] });
    else sections[0].blocks.unshift(agency);
    const content = { sections, repeat_groups: [
      { key: 'contacts', title: 'Contacts', condition: recipient, fields: [textField('name')] },
      { key: 'members', title: 'Members', condition: organization, fields: [textField('name')] }
    ] };

    const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
    try {
      const page = await browser.newPage({ acceptDownloads: true });
      await page.route('**/api/app-config', (route) => route.fulfill({ json: { apiBaseUrl: base } }));
      await page.route('**/api/users/auth/session**', (route) => route.fulfill({ json: { data: {
        state: 'ready', user_id: 'citizen', jti: 'test-session', expires_in: 900
      } } }));
      await page.route('**/api/users/me', (route) => route.fulfill({ json: { data: {
        id: 'citizen', role: 'citizen', full_name: 'Citizen', citizen_profile: { id_number: '001095012345' }
      } } }));
      await page.route(/\/api\/procedures\/domains\/(land|business)\/procedures\?/, (route) => route.fulfill({ json: { data: { items:
        route.request().url().includes('/land/') ? [{
          code: 'DD-001', name: 'Conditional template', domain: 'land', form_template_id: 'conditional-template'
        }] : []
      } } }));
      await page.route(`**${endpoint}`, (route) => route.fulfill({ json: { data: {
        id: 'conditional-template', name: 'Conditional template', domain: 'dat_dai', content
      } } }));
      for (const [action, reply] of [
        ['submissions', { status: 201, json: { data: { id: 'submission-id' } } }],
        ['download-word', { body: 'word fixture' }],
        ['preview-pdf', { contentType: 'application/pdf', body: '%PDF-1.4' }]
      ]) {
        await page.route(`**${endpoint}/${action}`, (route) => route.fulfill(reply));
      }

      await page.goto(`${base}/application-submission?procedure=DD-001`, { waitUntil: 'domcontentloaded' });
      const kind = page.locator('[name="main.kind"]');
      const person = page.locator('[name="main.person"]');
      const org = page.locator('[name="main.organization"]');
      const contacts = page.locator('[data-repeat="contacts"]');
      const members = page.locator('[data-repeat="members"]');
      await kind.waitFor();
      assert.equal(await page.locator('[name="agency.office"]').count(), 0);
      assert.equal(await person.isVisible(), false);
      assert.equal(await org.isVisible(), false);
      assert.equal(await contacts.isVisible(), true);

      await kind.selectOption('organization');
      await org.fill('stale organization');
      await members.locator('[data-repeat-add]').click();
      assert.equal(await members.locator('input').isVisible(), true);
      await kind.selectOption('individual');
      assert.equal(await org.isDisabled(), true);
      assert.equal(await members.isVisible(), false);
      assert.equal(await members.locator('input').isDisabled(), true);
      await page.locator('#terms-agree').check();
      assert.equal(await person.evaluate((input) => input.validity.valueMissing), true);
      await person.fill('Active Person');
      await page.locator('[name="main.office_note"]').fill('Kept Note');
      await contacts.locator('[data-repeat-add]').click();
      await contacts.locator('input').fill('Kept Contact');

      const payload = {
        values: { 'main.kind': 'individual', 'main.person': 'Active Person', 'main.office_note': 'Kept Note' },
        groups: { contacts: [{ name: 'Kept Contact' }] }
      };
      for (const [action, button, expected] of [
        ['preview-pdf', '[onclick="exportPublishedForm(true)"]', payload],
        ['download-word', '[onclick="exportPublishedForm(false)"]', payload],
        ['submissions', '#btn-submit-form', { ...payload, status: 'submitted' }]
      ]) {
        const [response] = await Promise.all([
          page.waitForResponse((response) => new URL(response.url()).pathname === `${endpoint}/${action}`),
          page.locator(button).click()
        ]);
        assert.equal(response.ok(), true);
        assert.deepEqual(response.request().postDataJSON(), expected);
      }
      await page.locator('#success-modal').waitFor();
    } finally {
      await browser.close();
    }
  });
}
