const https = require('https');

function get(u, headers = {}) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 15000);
        https.get(u, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
                'Accept': '*/*',
                'Accept-Encoding': 'identity',
                ...headers
            },
            timeout: 15000
        }, r => {
            let d = '';
            r.on('data', c => { d += c; if (d.length > 3000000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    // The test11.js showed crex.live HTML - let's get the full HTML and find JS bundles
    console.log('--- crex.live full HTML ---');
    try {
        const r = await get('https://crex.live/');
        console.log('status:', r.s, 'len:', r.b.length);

        // Find all script src
        const scriptSrcs = r.b.match(/src="([^"]+)"/g) || [];
        console.log('Script srcs:', scriptSrcs.slice(0, 20));

        // Find JS bundle files
        const jsBundles = r.b.match(/["']([^"']*(?:main|chunk|runtime|polyfill)[^"']*\.js[^"']*)["']/g) || [];
        console.log('JS bundles:', jsBundles.slice(0, 10));

        // Show last 2000 chars (where script tags usually are)
        console.log('\nLast 2000 chars:');
        console.log(r.b.substring(Math.max(0, r.b.length - 2000)));

    } catch (e) { console.log('err:', e.message); }
}

main();
