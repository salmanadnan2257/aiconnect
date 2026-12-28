// How a tool call came out: failure (the server failed), error (the tool refused), empty (it found nothing) or
// results. Nothing is an empty text, a list or an object with nothing in it, and the same wrapped as the official
// Python SDK sends a typed list, `{"result": []}`.
function isNothing(value) {
  if (typeof value === 'string') {
    return value === '';
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  if (value !== null && typeof value === 'object') {
    const keys = Object.keys(value);
    // Python SDK 2.4 and later also send the list as a text block, so a typed empty list arrives as
    // `{"content": [[]], "structuredContent": {"result": []}}`.
    if (keys.length === 2 && Array.isArray(value.content) && 'structuredContent' in value) {
      return value.content.every(isNothing) && isNothing(value.structuredContent);
    }
    return keys.length === 0 || (keys.length === 1 && keys[0] === 'result' && isNothing(value.result));
  }
  return false;
}

export function outcomeOf(answer) {
  if (answer.status >= 500 || (answer.error && !answer.isError)) {
    return 'failure';
  }
  if (answer.isError) {
    return 'error';
  }
  const trimmed = answer.text.trim();
  if (trimmed === '') {
    return 'empty';
  }
  try {
    return isNothing(JSON.parse(trimmed)) ? 'empty' : 'results';
  } catch {
    return 'results';
  }
}
