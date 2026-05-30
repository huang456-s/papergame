import katex from 'katex';

export const renderMath = (text: string): string => {
  let result = text;
  try {
    result = result.replace(/\$\$(.+?)\$\$/gs, (_, expr: string) => {
      return katex.renderToString(expr.trim(), { displayMode: true, throwOnError: false });
    });
    result = result.replace(/\$(.+?)\$/g, (_, expr: string) => {
      return katex.renderToString(expr.trim(), { displayMode: false, throwOnError: false });
    });
  } catch {
    return text;
  }
  return result;
};
