'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const call = (name) => (arg) => ipcRenderer.invoke('gw:' + name, arg);
contextBridge.exposeInMainWorld('gworks', {
  updateInfo: call('updateInfo'),
  checkForUpdates: call('checkForUpdates'),
  openRelease: call('openRelease'),
  downloadUpdate: call('downloadUpdate'),
  read: call('read'),
  save: call('save'),
  getFile: call('getFile'),
  putFile: call('putFile'),
  prune: call('prune'),
  replace: call('replace'),
  revert: call('revert'),
  saveAs: call('saveAs'),
  showFolder: call('showFolder'),
  switchFolder: call('switchFolder'),
  onClose: (callback) => {
    ipcRenderer.on('gw:closing', async () => {
      let saved = false;
      try {
        saved = await callback();
      } finally {
        ipcRenderer.send('gw:closed', saved === true);
      }
    });
    ipcRenderer.send('gw:ready');
  },
});
