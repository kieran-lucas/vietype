const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('vietkyDesktop', {
  isDesktop: true,
  platform: process.platform,
});
