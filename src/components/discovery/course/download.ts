/** Both the full journal and the blank worksheet remain local to the browser. */
export function downloadMarkdown(filename: string, content: string) {
  const href = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 2000);
}
