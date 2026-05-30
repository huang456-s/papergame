interface ElectronAPI {
  savePaper(id: string, data: any): Promise<boolean>;
  loadPaper(id: string): Promise<any>;
  listAllPapers(): Promise<any[]>;
  deletePaper(id: string): Promise<boolean>;
}

interface Window {
  electronAPI?: ElectronAPI;
}
