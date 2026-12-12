/** Patch streaming text without discarding the selection or splitting a code point. */
export type StreamingTextStatus = 'idle' | 'streaming' | 'paused' | 'stopped' | 'done' | 'error';

export function displayText(text: string, status: StreamingTextStatus) {
  // A transport can split an astral code point between two UTF-16 chunks.
  const tail = text.charCodeAt(text.length - 1);
  if (tail >= 0xd800 && tail <= 0xdbff) text = text.slice(0, -1) + (status === 'done' ? '\ufffd' : '');
  return text.includes('\r') ? text.replace(/\r\n?/g, '\n') : text;
}

export function patchText(element: HTMLSpanElement, text: string) {
  const node = element.firstChild as Text | null;
  if (!node) {
    if (text) element.appendChild(element.ownerDocument.createTextNode(text));
    return;
  }
  const previous = node.data;
  if (previous === text) return;
  if (text.startsWith(previous)) {
    node.appendData(text.slice(previous.length));
    return;
  }
  // A correction or rewind should preserve ranges outside the edited portion.
  let start = 0;
  const limit = Math.min(previous.length, text.length);
  while (start < limit && previous[start] === text[start]) start++;
  let suffix = 0;
  while (suffix < limit - start && previous[previous.length - 1 - suffix] === text[text.length - 1 - suffix]) suffix++;
  node.replaceData(start, previous.length - start - suffix, text.slice(start, text.length - suffix));
}
