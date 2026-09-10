// @ts-ignore
import '@supabase/functions-js/edge-runtime.d.ts';
// @ts-ignore
import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const IMAGE_FETCH_TIMEOUT_MS = 20_000;
const COVERS_BUCKET = 'public-covers';
const VALID_PUBLIC_BOOK_ID_PATTERN = /^[\w-]+$/;

// Content-Type -> Dateiendung, für den Fall dass die Quell-URL selbst
// keine eindeutige Endung im Pfad trägt (bei Google-Books-Cover-URLs üblich).
const CONTENT_TYPE_TO_EXTENSION: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
};

interface DownloadCoverRequestBody {
    imageUrl: string;
    publicBookId: string;
}

interface DownloadedImage {
    bytes: Uint8Array;
    extension: string;
}

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
}

function errorResponse(message: string, status: number): Response {
    return new Response(message, { status, headers: CORS_HEADERS });
}

function isValidPublicBookId(value: unknown): value is string {
    return typeof value === 'string' && VALID_PUBLIC_BOOK_ID_PATTERN.test(value);
}

async function parseRequestBody(req: Request): Promise<DownloadCoverRequestBody | null> {
    const contentType = req.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
        return null;
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body.imageUrl !== 'string' || !isValidPublicBookId(body.publicBookId)) {
        return null;
    }

    return body as DownloadCoverRequestBody;
}

async function downloadImage(imageUrl: string): Promise<DownloadedImage | null> {
    const abortController = new AbortController();
    const timeout = setTimeout(() => abortController.abort(), IMAGE_FETCH_TIMEOUT_MS);

    try {
        const response = await fetch(imageUrl, { signal: abortController.signal });
        if (!response.ok) {
            return null;
        }

        const contentType = response.headers.get('content-type')?.split(';')[0].trim() ?? '';
        const extension = CONTENT_TYPE_TO_EXTENSION[contentType] ?? 'jpg'; // Fallback auf jpg, falls unbekannt

        return {
            bytes: new Uint8Array(await response.arrayBuffer()),
            extension,
        };
    } catch {
        return null;
    } finally {
        clearTimeout(timeout);
    }
}

function createSupabaseAdminClient() {
    // @ts-ignore
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    // @ts-ignore
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
        return null;
    }

    return createClient(supabaseUrl, serviceRoleKey);
}

// Exakt das vorgegebene Schema: {book.uuid}.{extension}, flach im Bucket.
function buildCoverPath(publicBookId: string, extension: string): string {
    return `${publicBookId}.${extension}`;
}

async function uploadCoverImage(
    supabase: ReturnType<typeof createClient>,
    path: string,
    imageBytes: Uint8Array,
    contentType: string,
): Promise<boolean> {
    const { error } = await supabase.storage.from(COVERS_BUCKET).upload(path, imageBytes, {
        contentType,
        upsert: true,
    });

    if (error) {
        console.error('Cover upload failed:', error);
        return false;
    }

    return true;
}

async function handleDownloadCoverRequest(req: Request): Promise<Response> {
    if (req.method !== 'POST') {
        return errorResponse('Method not allowed', 405);
    }

    const requestBody = await parseRequestBody(req);
    if (!requestBody) {
        return errorResponse('Invalid payload', 400);
    }

    const image = await downloadImage(requestBody.imageUrl);
    if (!image) {
        return errorResponse('Failed to fetch image', 400);
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) {
        return errorResponse('Server misconfiguration', 500);
    }

    const path = buildCoverPath(requestBody.publicBookId, image.extension);
    const uploadSucceeded = await uploadCoverImage(
        supabase,
        path,
        image.bytes,
        `image/${image.extension === 'jpg' ? 'jpeg' : image.extension}`,
    );

    if (!uploadSucceeded) {
        return errorResponse('Upload failed', 500);
    }

    return jsonResponse({ success: true, path });
}

// @ts-ignore
Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: CORS_HEADERS });
    }

    try {
        return await handleDownloadCoverRequest(req);
    } catch (err) {
        console.error('Unhandled error:', err);
        return errorResponse('Internal server error', 500);
    }
});
