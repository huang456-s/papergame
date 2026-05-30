import mammoth from "mammoth";
import pdfjsLib, { getPdfDocumentOptions } from "./pdfSetup";

export const extractTextFromPDF = async (file: File): Promise<string> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const bufferCopy = arrayBuffer.slice(0);
    const doc = await pdfjsLib.getDocument(getPdfDocumentOptions(bufferCopy)).promise;
    const texts: string[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      try {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items
          .map((item: any) => item.hasEOL ? item.str + '\n' : item.str)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (pageText) texts.push(pageText);
      } catch (pageErr) {
        console.warn(`Page ${i} extraction failed:`, pageErr);
      }
    }

    const result = texts.join("\n\n");
    if (!result || result.trim().length === 0) {
      throw new Error("No text content found in PDF");
    }
    return result;
  } catch (err: any) {
    if (err.message?.includes('No text content')) throw err;
    if (err.message?.includes('Invalid PDF') || err.message?.includes('Invalid string') || err.message?.includes('Bad password')) {
      throw new Error("PDF format incompatible or corrupted. Try a different browser.");
    }
    if (err.message?.includes('toHex') || err.name?.includes('TypeError')) {
      throw new Error("Browser does not support this PDF format. Use Chrome or Firefox.");
    }
    throw new Error(`PDF parsing failed: ${err.message}`);
  }
};

export const extractTextFromDOCX = async (file: File): Promise<string> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    if (!result.value || result.value.trim().length === 0) {
      throw new Error("No text content found in document");
    }
    if (result.messages && result.messages.length > 0) {
      console.warn('DOCX parsing warnings:', result.messages);
    }
    return result.value;
  } catch (err: any) {
    if (err.message?.includes('No text content')) throw err;
    throw new Error(`DOCX parsing failed: ${err.message}. The file may be .doc format (old Word). Please convert to .docx first.`);
  }
};

export const extractText = async (file: File): Promise<string> => {
  const type = file.type;
  const name = file.name.toLowerCase();

  if (type === "application/pdf" || name.endsWith('.pdf')) {
    return extractTextFromPDF(file);
  }

  if (type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      type === "application/msword" ||
      name.endsWith('.docx') || name.endsWith('.doc')) {
    return extractTextFromDOCX(file);
  }

  throw new Error(`Unsupported file type: ${type || 'unknown'}. Please upload PDF or DOCX.`);
};
