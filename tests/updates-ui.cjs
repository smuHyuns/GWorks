'use strict';

module.exports = async function checkUpdatesUI(firstRun) {
  const check = (value, message) => {
    if (!value) throw new Error(message);
  };
  const waitForCheck = async () => {
    for (let i = 0; i < 100 && updates.checking; i++) await new Promise((resolve) => setTimeout(resolve, 10));
    check(!updates.checking, 'Update check did not finish');
  };
  await waitForCheck();
  const auto = () => $('[data-c="autoCheckUpdates"]');
  const status = () => $('.update-status').textContent;
  if (firstRun) {
    check($('.update-dot') && $('.toast p')?.textContent.includes('99.0.0'), 'Update announcement');
    $('.toast button').click();
    check(auto().checked && status().includes('99.0.0'), 'Automatic check on first launch');
    const warning = $('.update-notice').textContent;
    check(warning.includes(isMac ? 'Apple 공증' : '서명'), 'Platform signing notice');
    if (['darwin', 'win32'].includes(updates.platform)) {
      $('[data-a="downloadUpdate"]').click();
      const dialog = $('dialog');
      check(dialog.textContent.includes(warning) && dialog.textContent.includes('GWorks-99.0.0-'), 'Download notice');
      dialog.querySelector('footer button').click();
      await new Promise((resolve) => dialog.addEventListener('close', resolve, { once: true }));
    }
    await A.openRelease();
    auto().click();
    check(LS.get('autoCheckUpdates') === false, 'Save update preference');
  } else {
    check(!auto().checked && !status() && !$('.update-dot'), 'Opt-out survives a reload');
    $('[data-a="checkUpdates"]').click();
    check($('[data-a="checkUpdates"]').disabled, 'Disable duplicate checks');
    await waitForCheck();
    check(status().includes('확인하지 못했습니다') && !$('[data-a="downloadUpdate"]'), 'Offline message');
    $('[data-a="checkUpdates"]').click();
    await waitForCheck();
    check(status().includes('최신 버전') && !$('.update-dot') && !auto().checked, 'Manual retry after opt-out');
    go({ view: 'dash', item: null }, true);
  }
};
