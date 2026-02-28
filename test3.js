const https = require('https');

function get(u, headers = {}) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 10000);
        https.get(u, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': '*/*',
                'Accept-Encoding': 'identity',
                ...headers
            },
            timeout: 10000
        }, r => {
            let d = '';
            r.on('data', c => { d += c; if (d.length > 1000000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d, h: r.headers }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    // Test heroliveline JS bundle for API endpoints
    console.log('--- heroliveline JS bundle ---');
    try {
        const r = await get('https://www.heroliveline.com/static/js/main.2610408c.js');
        console.log('status:', r.s, 'len:', r.b.length);
        if (r.s === 200) {
            // Find all laravel.heroliveline.com API paths
            const apis = new Set();
            const re = /laravel\.heroliveline\.com\/api\/[a-zA-Z0-9\/\-_]+/g;
            let m;
            while ((m = re.exec(r.b)) !== null) apis.add(m[0]);
            console.log('API paths:', [...apis]);

            // Find fetch/axios calls
            const fetchCalls = r.b.match(/["'`]\/api\/[^"'`\s]{3,80}["'`]/g) || [];
            const uniqueFetch = [...new Set(fetchCalls)];
            console.log('API calls:', uniqueFetch.slice(0, 30));
        }
    } catch (e) { console.log('err:', e.message); }

    // Test crex.live individual match page to understand URL structure
    console.log('\n--- crex.live match page ---');
    try {
        // Try fetching a known match URL pattern
        const r = await get('https://crex.live/fixtures/pak-vs-sl-50th-t20i-super-8-group-2-t20-t20-wc-2026/live', {
            'Referer': 'https://crex.live/'
        });
        console.log('status:', r.s, 'len:', r.b.length);
        if (r.s === 200) {
            const hasState = r.b.includes('app-root-state');
            console.log('has app-root-state:', hasState);
        }
    } catch (e) { console.log('err:', e.message); }

    // Test crex.live with different approach - check if there's a JSON API
    console.log('\n--- crex.live JSON API ---');
    const crexApis = [
        'https://crex.live/api/v1/home',
        'https://crex.live/api/v1/live-matches',
        'https://crex.live/api/home',
        'https://crex.live/api/live',
    ];
    for (const u of crexApis) {
        try {
            const r = await get(u, { 'Accept': 'application/json' });
            console.log(`${u}: ${r.s} | ${r.b.length}b | ${r.b.substring(0, 100)}`);
        } catch (e) { console.log(`${u}: ${e.message}`); }
    }
}

main();
