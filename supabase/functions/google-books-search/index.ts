// supabase/functions/google-books-search/index.ts
//
// Proxies requests to the Google Books API so the API key never
// reaches the client. Mirrors the query params the Angular
// GoogleBooksService used to build itself (q, startIndex, maxResults).
//
// Includes retry-with-backoff for transient upstream failures (503, 502,
// 429) since the Google Books API occasionally returns "backendFailed"
// errors that are unrelated to our own request correctness or quota usage.

const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

const GOOGLE_API_TIMEOUT_MS = 10_000;
const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 500;

// Statuscodes, bei denen ein erneuter Versuch sinnvoll ist - transiente
// Fehler auf Google's Seite, nicht auf einen Fehler unserer eigenen
// Anfrage zurückzuführen (im Gegensatz zu z.B. 400 oder 403).
const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);

// @ts-ignore
const GOOGLE_BOOKS_API_KEY = Deno.env.get('GOOGLE_BOOKS_API_KEY');

interface SearchParams {
    query: string;
    startIndex: string;
    maxResults: string;
}

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
}

function parseSearchParams(req: Request): SearchParams | null {
    const requestUrl = new URL(req.url);
    const query = requestUrl.searchParams.get('q');

    if (!query) {
        return null;
    }

    return {
        query,
        startIndex: requestUrl.searchParams.get('startIndex') ?? '0',
        maxResults: requestUrl.searchParams.get('maxResults') ?? '20',
    };
}

function buildGoogleUrl(params: SearchParams): string {
    return (
        `https://www.googleapis.com/books/v1/volumes` +
        `?q=${encodeURIComponent(params.query)}` +
        `&startIndex=${encodeURIComponent(params.startIndex)}` +
        `&maxResults=${encodeURIComponent(params.maxResults)}` +
        `&key=${GOOGLE_BOOKS_API_KEY}`
    );
}

/**
 * Führt einen einzelnen fetch mit Timeout aus. Wirft nicht bei einer
 * Nicht-2xx-Antwort (das behandelt der Aufrufer selbst, um zwischen
 * "erneut versuchen" und "sofort als Fehler weitergeben" zu unterscheiden),
 * sondern nur bei tatsächlichem Netzwerk-/Timeout-Versagen.
 */
async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
    const abortController = new AbortController();
    const timeout = setTimeout(() => abortController.abort(), timeoutMs);

    try {
        return await fetch(url, { signal: abortController.signal });
    } finally {
        clearTimeout(timeout);
    }
}

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Ruft die Google Books API auf und wiederholt bei transienten Fehlern
 * (503 "backendFailed" ist bei dieser API bekannt und tritt gelegentlich
 * unabhängig von Kontingent oder Implementierung auf) mit steigender
 * Backoff-Verzögerung. Nicht-transiente Fehler (400, 403, etc.) werden
 * sofort ohne Retry zurückgegeben, da ein erneuter Versuch dort nichts
 * ändern würde.
 */
async function fetchGoogleBooksWithRetry(googleUrl: string): Promise<Response> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const response = await fetchWithTimeout(googleUrl, GOOGLE_API_TIMEOUT_MS);

            if (response.ok || !RETRYABLE_STATUS_CODES.has(response.status)) {
                return response;
            }

            console.warn(
                `Google Books API returned ${response.status} (Versuch ${attempt + 1}/${MAX_RETRIES + 1})`,
            );

            if (attempt < MAX_RETRIES) {
                await delay(RETRY_BASE_DELAY_MS * (attempt + 1));
                continue;
            }

            return response;
        } catch (fetchError) {
            // Netzwerkfehler oder Timeout - ebenfalls retry-fähig
            lastError = fetchError;
            console.warn(
                `Fetch zur Google Books API fehlgeschlagen (Versuch ${attempt + 1}/${MAX_RETRIES + 1}):`,
                fetchError,
            );

            if (attempt < MAX_RETRIES) {
                await delay(RETRY_BASE_DELAY_MS * (attempt + 1));
                continue;
            }
        }
    }

    throw lastError ?? new Error('Google Books API request failed after retries');
}

async function handleSearchRequest(req: Request): Promise<Response> {
    if (req.method !== 'GET') {
        return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    if (!GOOGLE_BOOKS_API_KEY) {
        console.error('GOOGLE_BOOKS_API_KEY is not set');
        return jsonResponse({ error: 'Server misconfiguration' }, 500);
    }

    const params = parseSearchParams(req);
    if (!params) {
        return jsonResponse({ error: 'Missing required "q" parameter' }, 400);
    }

    const googleUrl = buildGoogleUrl(params);

    let googleResponse: Response;
    try {
        googleResponse = await fetchGoogleBooksWithRetry(googleUrl);
    } catch (error) {
        console.error('Google Books API unreachable after retries:', error);
        return jsonResponse({ error: 'Google Books API unreachable' }, 502);
    }

    if (!googleResponse.ok) {
        const errorBody = await googleResponse.text();
        console.error('Google Books API error:', googleResponse.status, errorBody);
        return jsonResponse(
            { error: 'Google Books API request failed', upstreamStatus: googleResponse.status },
            googleResponse.status,
        );
    }

    const data = await googleResponse.json();
    return jsonResponse(data, 200);
}

// @ts-ignore
Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: CORS_HEADERS });
    }

    try {
        return await handleSearchRequest(req);
    } catch (error) {
        console.error('Unexpected error in google-books-search:', error);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
});
