export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * A request that gives up after `ms`, reading the answer included: on a network that does not
 * answer, the TV must not wait forever. `fetcher` is there for tests.
 */
export async function fetchWithin<T>(
  ms: number,
  url: string,
  init: RequestInit,
  read: (response: Response) => Promise<T>,
  fetcher: Fetch = fetch,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await read(await fetcher(url, { ...init, signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
}
