'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createUpdates } = require('../src/updates.cjs');

const base = 'https://github.com/smuHyuns/GWorks/releases';
const release = {
  tag_name: 'v0.10.0',
  draft: false,
  prerelease: false,
  html_url: 'https://example.org/',
  assets: ['mac-arm64.dmg', 'mac-x64.dmg', 'windows-x64.exe'].map((file) => ({
    name: 'GWorks-0.10.0-' + file,
    state: 'uploaded',
    browser_download_url: 'https://example.org/file',
  })),
};
function setup(options) {
  const opened = [];
  const updates = createUpdates({
    version: '0.9.12',
    platform: 'darwin',
    arch: 'arm64',
    request: async () => Response.json(release),
    openExternal: (url) => opened.push(url),
    ...options,
  });
  return { updates, opened };
}

test('동시 확인은 하나의 요청을 공유하고 버전이나 작업 공간 정보는 전송하지 않는다', async () => {
  let count = 0;
  const { updates } = setup({
    request: async (url, options) => {
      count++;
      assert.equal(url, 'https://api.github.com/repos/smuHyuns/GWorks/releases/latest');
      assert.equal(options.redirect, 'error');
      assert.equal(options.body, undefined);
      assert.deepEqual(options.headers, { Accept: 'application/vnd.github+json', 'User-Agent': 'GWorks' });
      assert.ok(options.signal instanceof AbortSignal);
      return Response.json(release);
    },
  });
  assert.equal(count, 0);
  const results = await Promise.all([updates.checkForUpdates(), updates.checkForUpdates()]);
  assert.ok(results.every((r) => r?.available));
  assert.equal(count, 1);
});

test('버전은 숫자로 비교하고 기기별 공식 설치 파일만 브라우저로 연다', async () => {
  for (const [platform, arch, file] of [
    ['darwin', 'arm64', 'mac-arm64.dmg'],
    ['darwin', 'x64', 'mac-x64.dmg'],
    ['win32', 'x64', 'windows-x64.exe'],
  ]) {
    const { updates, opened } = setup({ platform, arch });
    assert.throws(() => updates.downloadUpdate('0.10.0'));
    const result = await updates.checkForUpdates();
    const installer = 'GWorks-0.10.0-' + file;
    assert.deepEqual(result, { latest: '0.10.0', available: true, installer });
    assert.throws(() => updates.downloadUpdate('0.10.1'));
    assert.deepEqual(opened, []);
    updates.openRelease('https://example.org/');
    updates.downloadUpdate(result.latest);
    assert.deepEqual(opened, [base + '/tag/v0.10.0', base + '/download/v0.10.0/' + installer]);
  }
});

test('같거나 낮은 버전, 다른 기기 또는 업로드 중인 파일은 설치 대상으로 제공하지 않는다', async () => {
  for (const [options, available] of [
    [{ version: '0.10.0' }, false],
    [{ version: '0.10.1' }, false],
    [{ version: '1.0.0' }, false],
    [{ platform: 'linux' }, true],
    [{ request: async () => Response.json({ ...release, assets: release.assets.slice(1) }) }, true],
    [{ request: async () => Response.json({ ...release, assets: [{ ...release.assets[0], state: 'open' }] }) }, true],
  ]) {
    const { updates } = setup(options);
    assert.deepEqual(await updates.checkForUpdates(), { latest: '0.10.0', available, installer: null });
    assert.throws(() => updates.downloadUpdate('0.10.0'));
  }
});

test('초안, 사전 배포, 잘못된 태그는 거부한다', async () => {
  for (const override of [
    { draft: true },
    { prerelease: true },
    { tag_name: 'v1.0.0-beta' },
    { tag_name: 'v1.2.3/../../other' },
    { tag_name: 'v1.01.0' },
    { tag_name: 'v1.2' },
    { tag_name: 'v1.2.3?url=https://example.org/' },
  ]) {
    const { updates } = setup({ request: async () => Response.json({ ...release, ...override }) });
    assert.equal(await updates.checkForUpdates(), null);
    assert.throws(() => updates.downloadUpdate('0.10.0'));
  }
});

test('조회 실패 후에는 이전 설치 파일을 열 수 없고 다시 확인할 수 있다', async () => {
  let response = Response.json(release);
  const { updates, opened } = setup({ request: async () => response });
  await updates.checkForUpdates();
  response = new Response(null, { status: 403 });
  assert.equal(await updates.checkForUpdates(), null);
  assert.throws(() => updates.downloadUpdate('0.10.0'));
  updates.openRelease();
  assert.deepEqual(opened, [base + '/latest']);
  response = Response.json(release);
  assert.equal((await updates.checkForUpdates()).available, true);
});
