const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  savePaper: (id, data) => ipcRenderer.invoke('save:write', { id, data }),
  loadPaper: (id) => ipcRenderer.invoke('save:read', id),
  listAllPapers: () => ipcRenderer.invoke('save:list'),
  deletePaper: (id) => ipcRenderer.invoke('save:delete', id),
});
