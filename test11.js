const https = require('https');

function get(u, headers = {}) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 12000);
        https.get(u, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
                'Accept-Encoding': 'identity',
                'Cache-Control': 'no-cache',
                ...headers
            },
            timeout: 12000
        }, r => {
            // Follow redirects
            if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
                clearTimeout(t);
                const loc = r.headers.location;
                const newUrl = loc.startsWith('http') ? loc : new URL(loc, u).href;
                get(newUrl, headers).then(res).catch(rej);
                return;
            }
            let d = '';
            r.on('data', c => { d += c; if (d.length > 1000000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d, url: u }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    // Try crex.live with mobile user agent (AMP pages are served to mobile)
    console.log('--- crex.live with mobile UA ---');
    try {
        const r = await get('https://crex.live/');
        console.log('status:', r.s, 'len:', r.b.length);

        // Look for fixture/match links
        const slugRe = /href="(\/fixtures\/[^"]+)"/g;
        const slugs = new Set();
        let m;
        while ((m = slugRe.exec(r.b)) !== null) slugs.add(m[1]);
        console.log('Fixture links:', [...slugs].slice(0, 10));

        // Look for live match data in AMP state
        const ampStateRe = /<amp-state[^>]*>([\s\S]*?)<\/amp-state>/g;
        let am;
        while ((am = ampStateRe.exec(r.b)) !== null) {
            console.log('AMP state:', am[0].substring(0, 300));
        }

        // Look for JSON data
        const jsonRe = /<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g;
        let jm;
        while ((jm = jsonRe.exec(r.b)) !== null) {
            console.log('JSON script:', jm[1].substring(0, 300));
        }

        // Look for amp-list
        const ampListRe = /<amp-list[^>]*>/g;
        let alm;
        while ((alm = ampListRe.exec(r.b)) !== null) {
            console.log('amp-list:', alm[0]);
        }

        // Show first 2000 chars
        console.log('\nFirst 2000 chars:');
        console.log(r.b.substring(0, 2000));

    } catch (e) { console.log('err:', e.message); }
}

main();
