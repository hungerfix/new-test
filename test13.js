const https = require('https');

function get(u, headers = {}) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 12000);
        https.get(u, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': '*/*',
                'Accept-Encoding': 'identity',
                ...headers
            },
            timeout: 12000
        }, r => {
            let d = '';
            r.on('data', c => { d += c; if (d.length > 3000000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    // First get the crex.live HTML to find JS bundle URLs
    console.log('--- crex.live HTML - find JS bundles ---');
    try {
        const r = await get('https://crex.live/');
        console.log('status:', r.s, 'len:', r.b.length);

        // Find script sources
        const scripts = r.b.match(/src="([^"]+\.js[^"]*)"/g) || [];
        console.log('Scripts:', scripts.slice(0, 10));

        // Find the main bundle
        const mainBundle = scripts.find(s => s.includes('main') || s.includes('chunk'));
        console.log('Main bundle:', mainBundle);

        // Find all JS files
        const jsFiles = r.b.match(/["']([^"']*\.js[^"']*)["']/g) || [];
        const uniqueJs = [...new Set(jsFiles)].filter(f => f.includes('crex') || f.includes('main') || f.includes('chunk'));
        console.log('JS files:', uniqueJs.slice(0, 10));

        // Look for crickapi.com references
        const crickapiRefs = r.b.match(/crickapi[^"'\s<>]{0,100}/g) || [];
        console.log('crickapi refs:', crickapiRefs.slice(0, 5));

        // Show all script tags
        const scriptTags = r.b.match(/<script[^>]*src="[^"]*"[^>]*>/g) || [];
        console.log('Script tags:', scriptTags.slice(0, 10));

    } catch (e) { console.log('err:', e.message); }

    // Try oc.crickapi.com with different paths
    console.log('\n--- oc.crickapi.com paths ---');
    const paths = [
        '/api/v1/live',
        '/api/live',
        '/v1/live',
        '/api/v1/matches',
        '/api/v1/home',
        '/api/v1/fixtures',
        '/api/v1/livematches',
        '/api/v1/live-matches',
    ];

    for (const p of paths) {
        try {
            const r = await get('https://oc.crickapi.com' + p, {
                'Origin': 'https://crex.live',
                'Referer': 'https://crex.live/'
            });
            console.log(`${p}: ${r.s} | ${r.b.substring(0, 100)}`);
        } catch (e) { console.log(`${p}: ${e.message}`); }
    }
}

main();
