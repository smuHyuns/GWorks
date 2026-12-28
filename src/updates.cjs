'use strict';

const repo = 'smuHyuns/GWorks';
const latestURL = `https://api.github.com/repos/${repo}/releases/latest`;
const releases = `https://github.com/${repo}/releases`;

// GWorks publishes stable tags as vMAJOR.MINOR.PATCH.
function parts(version) {
  const numbers = version.split('.').map(Number);
  if (
    numbers.length !== 3 ||
    numbers.join('.') !== version ||
    numbers.some((n) => !Number.isSafeInteger(n) || n < 0)
  )
    throw new Error('Invalid version');
  return numbers;
}

function installerName(version, platform, arch) {
  if (platform === 'darwin' && ['arm64', 'x64'].includes(arch)) return `GWorks-${version}-mac-${arch}.dmg`;
  if (platform === 'win32' && arch === 'x64') return `GWorks-${version}-windows-x64.exe`;
  return null;
}

function createUpdates({ version, platform, arch, openExternal, request = fetch }) {
  let release, pending;

  async function check() {
    release = null;
    // Use the main process's Node fetch. Keep the renderer's offline session and CSP intact.
    const response = await request(latestURL, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'GWorks' },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Release lookup failed');
    const data = await response.json();
    if (data.draft !== false || data.prerelease !== false || !data.tag_name?.startsWith('v'))
      throw new Error('Expected a stable release');
    const latest = data.tag_name.slice(1);
    const current = parts(version);
    const next = parts(latest);
    const i = next.findIndex((n, index) => n !== current[index]);
    const available = i !== -1 && next[i] > current[i];
    const name = installerName(latest, platform, arch);
    const uploaded = name && data.assets?.some((a) => a.name === name && a.state === 'uploaded');
    const installer = available && uploaded ? name : null;
    release = { latest, available, installer };
    return release;
  }

  // URLs come only from the fixed repository and validated version, never from IPC or release links.
  return {
    updateInfo: () => ({ version, platform }),
    checkForUpdates: () => {
      // Offline launches are normal. A failed lookup must never mean "up to date".
      pending ??= check()
        .catch(() => null)
        .finally(() => {
          pending = null;
        });
      return pending;
    },
    openRelease: () => openExternal(release ? `${releases}/tag/v${release.latest}` : `${releases}/latest`),
    downloadUpdate: (version) => {
      if (!release?.installer || release.latest !== version) throw new Error('No matching installer');
      return openExternal(`${releases}/download/v${release.latest}/${release.installer}`);
    },
  };
}

module.exports = { createUpdates };
