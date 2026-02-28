const https = require('https');
const http = require('http');

function fetchUrl(u, extraHeaders = {}, maxRedirects = 5) {
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout')), 15000);
        const mod = u.startsWith('https') ? https : http;
        const options = {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
                'Accept-Encoding': 'identity',
                ...extraHeaders
            },
            timeout: 15000
        };

        const req = mod.get(u, options, (res) => {
            if (maxRedirects > 0 && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                clearTimeout(timeout);
                const location = res.headers.location;
                const newUrl = location.startsWith('http') ? location : (new URL(location, u)).href;
                fetchUrl(newUrl, extraHeaders, maxRedirects - 1).then(resolve).catch(reject);
                return;
            }
            let data = '';
            res.on('data', chunk => { data += chunk; if (data.length > 1000000) res.destroy(); });
            res.on('end', () => { clearTimeout(timeout); resolve({ status: res.statusCode, body: data, headers: res.headers, url: u }); });
        });
        req.on('error', (e) => { clearTimeout(timeout); reject(e); });
    });
}

function parseCrexTransferState(html) {
    const startTag = '<script id="app-root-state"';
    const startIdx = html.indexOf(startTag);
    if (startIdx < 0) return null;
    const tagEnd = html.indexOf('>', startIdx);
    const scriptEnd = html.indexOf('</script>', tagEnd);
    if (tagEnd < 0 || scriptEnd < 0) return null;
    const raw = html.substring(tagEnd + 1, scriptEnd);
    const decoded = raw
        .replace(/&q;/g, '"')
        .replace(/&s;/g, "'")
        .replace(/&a;/g, '&')
        .replace(/&l;/g, '<')
        .replace(/&g;/g, '>');
    try {
        return JSON.parse(decoded);
    } catch (e) {
        return null;
    }
}

async function testCrexHomepage() {
    console.log('\n=== Testing CREX.COM Homepage ===');
    try {
        const r = await fetchUrl('https://crex.com/');
        console.log('Final URL:', r.url);
        console.log('Status:', r.status, '| Length:', r.body.length);

        // Check for AMP state
        const hasAmpState = r.body.includes('amp-state') || r.body.includes('amp-list');
        console.log('Is AMP page:', hasAmpState);

        // Look for JSON data in amp-state
        const ampStateMatches = r.body.match(/<amp-state[^>]*id="([^"]+)"[^>]*>[\s\S]*?<script[^>]*>([\s\S]*?)<\/script>/g) || [];
        console.log('AMP states found:', ampStateMatches.length);
        ampStateMatches.slice(0, 3).forEach(s => {
            console.log('  AMP state:', s.substring(0, 200));
        });

        // Look for fixture/match links
        const links = [];
        const re = /href="([^"]*(?:fixture|match|live)[^"]*)"/gi;
        let m;
        while ((m = re.exec(r.body)) !== null && links.length < 20) {
            links.push(m[1]);
        }
        console.log('Match/fixture links:', [...new Set(links)].slice(0, 10));

        // Look for API endpoints in the page
        const apiRefs = r.body.match(/https?:\/\/[^"'\s<>]{0,100}(?:api|live|match|fixture)[^"'\s<>]{0,100}/gi) || [];
        console.log('API refs:', [...new Set(apiRefs)].slice(0, 10));

        // Look for amp-list src
        const ampListSrc = r.body.match(/amp-list[^>]*src="([^"]+)"/g) || [];
        console.log('AMP list sources:', ampListSrc.slice(0, 5));

        // Show first 1000 chars
        console.log('\nFirst 1000 chars:');
        console.log(r.body.substring(0, 1000));
    } catch (e) {
        console.error('Error:', e.message);
    }
}

async function testCrexLiveAPI() {
    console.log('\n=== Testing CREX API for live matches ===');

    // The existing server fetches individual match pages from crex.live
    // Let's check what URL pattern the existing server uses
    // From live_score_server.js: matchUrl is like https://crex.live/fixtures/...
    // Let's check the crex.live fixtures page

    const urls = [
        'https://crex.com/',
        'https://crex.live/',
    ];

    for (const u of urls) {
        try {
            const r = await fetchUrl(u);
            console.log(`\n${u} -> ${r.url}`);
            console.log('Status:', r.status, '| Length:', r.body.length);

            // Parse transfer state
            const state = parseCrexTransferState(r.body);
            if (state) {
                console.log('Transfer state keys:', Object.keys(state).length);
                Object.keys(state).forEach(k => {
                    const v = state[k];
                    const type = Array.isArray(v) ? `array[${v.length}]` : typeof v;
                    if (type.includes('array') || (typeof v === 'object' && v !== null)) {
                        console.log(`  ${k.substring(0, 80)} -> ${type}`);
                    }
                });
            }

            // Look for match slugs in the HTML
            const slugRe = /\/fixtures\/([a-z0-9-]+-vs-[a-z0-9-]+-[a-z0-9-]+)/gi;
            const slugs = new Set();
            let sm;
            while ((sm = slugRe.exec(r.body)) !== null) {
                slugs.add(sm[1]);
            }
            console.log('Match slugs found:', [...slugs].slice(0, 5));

        } catch (e) {
            console.log(`${u}: ERROR - ${e.message}`);
        }
    }
}

async function testHeroLiveLineAPI() {
    console.log('\n=== Testing HeroLiveLine - Finding correct API ===');

    // The JS bundle is at /static/js/main.2610408c.js
    // Let's fetch it and find API endpoints
    try {
        const r = await fetchUrl('https://www.heroliveline.com/static/js/main.2610408c.js');
        console.log('JS bundle status:', r.status, '| Length:', r.body.length);

        if (r.status === 200) {
            // Find all API endpoints
            const apiEndpoints = new Set();
            const re = /laravel\.heroliveline\.com\/api\/[a-zA-Z0-9\/\-_]+/g;
            let m;
            while ((m = re.exec(r.body)) !== null) {
                apiEndpoints.add(m[0]);
            }
            console.log('API endpoints found:', [...apiEndpoints]);

            // Find match list related endpoints
            const listRe = /["'`]\/api\/[^"'`\s]{0,100}(?:list|live|match|fixture)[^"'`\s]{0,100}["'`]/gi;
            const listEndpoints = new Set();
            let lm;
            while ((lm = listRe.exec(r.body)) !== null) {
                listEndpoints.add(lm[0]);
            }
            console.log('List endpoints:', [...listEndpoints].slice(0, 20));
        }
    } catch (e) {
        console.error('Hero JS Error:', e.message);
    }
}

async function testHeroDirectAPI() {
    console.log('\n=== Testing HeroLiveLine Direct API calls ===');

    // Based on the existing matchLive endpoint: POST /api/web/match/matchLive with {match_id: X}
    // Let's try to find the list endpoint
    const endpoints = [
        { method: 'GET', path: '/api/web/home' },
        { method: 'GET', path: '/api/web/homeData' },
        { method: 'GET', path: '/api/web/home/data' },
        { method: 'POST', path: '/api/web/home', body: '{}' },
        { method: 'GET', path: '/api/web/match/list' },
        { method: 'POST', path: '/api/web/match/list', body: '{}' },
        { method: 'GET', path: '/api/web/match/allMatch' },
        { method: 'POST', path: '/api/web/match/allMatch', body: '{}' },
        { method: 'GET', path: '/api/web/match/homeData' },
        { method: 'POST', path: '/api/web/match/homeData', body: '{}' },
    ];

    for (const ep of endpoints) {
        try {
            const p = new Promise((resolve, reject) => {
                const body = ep.body || '';
                const req = https.request({
                    hostname: 'laravel.heroliveline.com',
                    port: 443,
                    path: ep.path,
                    method: ep.method,
                    headers: {
                        'User-Agent': 'Mozilla/5.0',
                        'Accept': 'application/json',
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(body)
                    },
                    timeout: 5000
                }, res => {
                    let raw = '';
                    res.on('data', d => raw += d);
                    res.on('end', () => resolve({ status: res.statusCode, body: raw }));
                }).on('error', reject).on('timeout', () => reject(new Error('Timeout')));
                if (body) req.write(body);
                req.end();
            });
            const r = await p;
            const preview = r.body.substring(0, 100);
            console.log(`${ep.method} ${ep.path}: ${r.status} | ${r.body.length}b | ${preview}`);
        } catch (e) {
            console.log(`${ep.method} ${ep.path}: ERROR - ${e.message}`);
        }
    }
}

async function main() {
    await testCrexHomepage();
    await testCrexLiveAPI();
    await testHeroLiveLineAPI();
    await testHeroDirectAPI();
}

main().catch(console.error);
