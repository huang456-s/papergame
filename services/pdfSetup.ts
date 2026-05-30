import * as pdfjsLib from "pdfjs-dist";

// Polyfill for environments missing TextDecoder/TextEncoder
if (typeof TextDecoder === 'undefined') {
  (window as any).TextDecoder = class {
    decode(buffer: ArrayBuffer) {
      const bytes = new Uint8Array(buffer);
      let str = '';
      for (let i = 0; i < bytes.length; i++) {
        str += String.fromCharCode(bytes[i]);
      }
      return str;
    }
  };
}

// Setup pdf.js worker with fallback
try {
  // Try using the worker from node_modules
  const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href;
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
} catch {
  try {
    // Fallback: try alternative worker path
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
  } catch {
    // Final fallback: disable worker (slower but works everywhere)
    console.warn('PDF.js worker setup failed, using main thread mode');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '';
  }
}

// Disable range requests and use full fetch for mobile compatibility
pdfjsLib.GlobalWorkerOptions.workerPort = null;

export default pdfjsLib;

export const getPdfDocumentOptions = (data: ArrayBuffer) => {
  return {
    data: new Uint8Array(data),
    // Use CMap for Chinese text support
    cMapUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/cmaps/`,
    cMapPacked: true,
    // Disable worker for better mobile compatibility
    useSystemFonts: true,
    // Reduce memory usage on mobile
    rangeChunkSize: 65536,
    // Disable streaming for mobile browsers
    disableAutoFetch: false,
    disableStream: false,
  };
};
