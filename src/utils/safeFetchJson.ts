const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function safeFetchJson<T = any>(
  url: string,
  options?: RequestInit,
  retries = 1
): Promise<T> {
  const response = await fetch(url, options);
  const rawText = await response.text();
  const trimmed = rawText.trim();

  if (trimmed.startsWith('<') || response.status === 502 || response.status === 504) {
    if (retries > 0) {
      await sleep(1500);
      return safeFetchJson<T>(url, options, retries - 1);
    }
    throw new Error(
      'El servidor está reiniciando o experimentando un pico temporal de carga. Intenta de nuevo en unos segundos.'
    );
  }

  let parsed: any = {};
  if (trimmed) {
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      if (!response.ok) {
        throw new Error(`Error del servidor (${response.status}).`);
      }
      throw new Error('Respuesta inesperada del servidor.');
    }
  }

  if (!response.ok) {
    throw new Error(
      parsed?.error || `Error del servidor (${response.status}).`
    );
  }

  return parsed as T;
}
