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
            r.on('data', c => { d += c; if (d.length > 2000000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d, h: r.headers }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    console.log('--- heroliveline JS bundle - deep search ---');
    try {
        const r = await get('https://www.heroliveline.com/static/js/main.2610408c.js');
        console.log('status:', r.s, 'len:', r.b.length);

        // Search for web/ paths
        const webPaths = new Set();
        const re = /web\/[a-zA-Z0-9\/\-_]{2,60}/g;
        let m;
        while ((m = re.exec(r.b)) !== null) webPaths.add(m[0]);
        console.log('web/ paths:', [...webPaths]);

        // Search for "match" related strings
        const matchStrings = new Set();
        const re2 = /"[^"]{0,20}match[^"]{0,30}"/gi;
        let m2;
        while ((m2 = re2.exec(r.b)) !== null) matchStrings.add(m2[0]);
        console.log('match strings:', [...matchStrings].slice(0, 30));

        // Search for "home" related strings
        const homeStrings = new Set();
        const re3 = /"[^"]{0,10}home[^"]{0,20}"/gi;
        let m3;
        while ((m3 = re3.exec(r.b)) !== null) homeStrings.add(m3[0]);
        console.log('home strings:', [...homeStrings].slice(0, 20));

        // Search for fetch/axios calls with /api
        const apiCalls = new Set();
        const re4 = /["'`][^"'`\s]{0,5}\/api\/[^"'`\s]{2,80}["'`]/g;
        let m4;
        while ((m4 = re4.exec(r.b)) !== null) apiCalls.add(m4[0]);
        console.log('api calls:', [...apiCalls].slice(0, 30));

    } catch (e) { console.log('err:', e.message); }
}

main();
