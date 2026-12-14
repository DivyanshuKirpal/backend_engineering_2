// Drives the KYC upload's progress bar (F9): a <progress> under the files,
// moved by a useReducer (idle, chosen, uploading, done, failed) from the file
// choices and Axios's onUploadProgress. The upload is throttled through the
// DevTools protocol, so the bar has time to climb, and DEMO_LATENCY is on (the
// harness's default), so the server takes its time to answer. Then: a file over
// 5 MB never leaves the form, and sent straight to the API it answers 413.
import { start } from './harness.mjs';

const { page, base, check, fail, finish, signIn, asPage } = await start();
const text = (sel) => page.locator(sel).first().innerText();
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const image = (size) => Buffer.concat([Buffer.from(JPEG), Buffer.alloc(size - JPEG.length, 1)]);
const MB = 1024 * 1024;
const bar = () => page.locator('#kyc-upload');
const words = () => page.locator('label[for="kyc-upload"]').innerText();

try {
  await signIn('demo', { kyc: 'none' });
  await page.goto(`${base}/account/verification`);
  await page.waitForSelector('.kyc-form');
  const posts = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/api/v1/kyc')) posts.push(r.url());
  });
  check('no bar before a file is chosen', (await bar().count()) === 0);

  // A 6 MB file straight to the API: Multer stops at 5 MB
  const direct = await page.evaluate(async (size) => {
    const refreshed = await fetch('/api/v1/auth/refresh', { method: 'POST' });
    const token = (await refreshed.json()).data.accessToken;
    const bytes = new Uint8Array(size);
    bytes.set([0xff, 0xd8, 0xff, 0xe0]);
    const form = new FormData();
    for (const [k, v] of Object.entries({ fullName: 'Demo Trader', dateOfBirth: '2001-04-17', country: 'IN', documentType: 'passport', documentNumber: 'P1234567' })) form.append(k, v);
    form.append('documentImage', new Blob([bytes], { type: 'image/jpeg' }), 'big.jpg');
    const res = await fetch('/api/v1/kyc', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
    return { status: res.status, body: await res.json().catch(() => null) };
  }, 6 * MB);
  check('a 6 MB file sent to the API answers 413', direct.status === 413 && direct.body?.error?.code === 'PAYLOAD_TOO_LARGE' && /at most 5 MB/.test(direct.body?.error?.message), JSON.stringify(direct));
  check('and the application wasn\'t made', (await asPage('GET', '/kyc/me')).data?.status === 'none');
  posts.length = 0;

  // The form itself refuses it, before anything is sent
  await page.fill('#kyc-name', 'Demo Trader');
  await page.fill('#kyc-dob', '17042001');
  await page.click('label.radio-card:has-text("National ID")');
  await page.fill('#kyc-number', 'abcd 98765');
  await page.check('#kyc-sample');
  await page.setInputFiles('#kyc-document', { name: 'too-big.jpg', mimeType: 'image/jpeg', buffer: image(6 * MB) });
  await page.waitForSelector('.kyc-files .field-error:has-text("5 MB")', { timeout: 5000 }).catch(() => {});
  check('a 6 MB file is refused in the form', /Images are at most 5 MB each\./.test(await text('.kyc-files .field-error')));
  await page.click('button:has-text("Submit for review")');
  await page.waitForTimeout(800);
  check('and nothing was sent', posts.length === 0, `${posts.length} posts`);
  check('the bar says it isn\'t uploaded', (await bar().count()) === 1 && (await bar().evaluate((el) => el.value)) === 0 && (await words()) === 'Not uploaded yet');
  check('the bar has its words for a name', (await page.getByRole('progressbar', { name: 'Not uploaded yet' }).count()) === 1);
  await page.click('.kyc-files .file-drop-chosen button:has-text("Remove")');
  await page.waitForSelector('#kyc-upload', { state: 'detached', timeout: 5000 }).catch(() => {});
  check('with no file the bar goes', (await bar().count()) === 0);

  // An upload the server turns down: the bar says it failed
  await page.setInputFiles('#kyc-document', { name: 'not-really.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('<html>not an image</html>') });
  await page.click('button:has-text("Submit for review")');
  await page.waitForSelector('.upload-progress-failed', { timeout: 10000 }).catch(() => {});
  check('a refused upload shows as failed', (await words()) === 'The upload failed' && /Images must be JPEG or PNG/.test(await text('.kyc-files .field-error')));
  await page.click('.kyc-files .file-drop-chosen button:has-text("Remove")');

  // A 4 MB document at about 1 MB a second: the bar climbs to 100%
  await page.setInputFiles('#kyc-document', { name: 'passport-sample.jpg', mimeType: 'image/jpeg', buffer: image(4 * MB) });
  await page.waitForSelector('.file-drop-chosen:has-text("passport-sample.jpg")');
  check('choosing again starts over', (await words()) === 'Not uploaded yet');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: MB });
  // Every value and word the bar shows, as the page draws them
  await page.evaluate(() => {
    const seen = [];
    window.uploadSeen = seen;
    const look = () => {
      const el = document.querySelector('#kyc-upload');
      const now = el ? `${el.value}|${document.querySelector('label[for="kyc-upload"]')?.textContent}` : 'none';
      if (seen.at(-1) !== now) seen.push(now);
      if (seen.at(-1) !== 'none' || seen.length < 3) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const sent = Date.now();
  await page.click('button:has-text("Submit for review")');
  await page.waitForSelector('.kyc-application', { timeout: 30000 });
  const took = Date.now() - sent;
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  const seen = await page.evaluate(() => window.uploadSeen);
  const values = seen.filter((s) => s !== 'none').map((s) => Number(s.split('|')[0]));
  const labels = seen.filter((s) => s !== 'none').map((s) => s.split('|')[1]);
  const between = values.filter((v) => v > 0 && v < 100);
  check('the bar climbs', between.length >= 3, `${values.join(' ')} in ${took} ms`);
  check('never backwards', values.every((v, i) => i === 0 || v >= values[i - 1]), values.join(' '));
  check('to 100%', values.at(-1) === 100);
  // (Chromium reports the last bytes with the answer, so "Uploading… 100%" and "Uploaded" may come in one draw)
  check('its words follow it', labels.filter((l) => /^Uploading… \d{1,3}%$/.test(l)).length >= 3 && labels.at(-1) === 'Uploaded', [...new Set(labels)].join(' / '));
  check('the application shows as pending', /Pending review/.test(await text('.kyc-panel')) && (await text('.kyc-step-now .kyc-step-number')) === '02 · now');
  check('one upload reached the server', posts.length === 2, `${posts.length} posts`);
  check('the account knows', (await asPage('GET', '/users/me')).data?.user.kycStatus === 'pending');
} catch (err) {
  fail(err);
} finally {
  await finish();
}
