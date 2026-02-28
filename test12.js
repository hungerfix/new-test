const https = require('https');

function get(u, headers = {}) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 10000);
        https.get(u, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json, text/plain, */*',
                'Accept-Encoding': 'identity',
                'Origin': 'https://crex.live',
                'Referer': 'https://crex.live/',
                ...headers
            },
            timeout: 10000
        }, r => {
            let d = '';
            r.on('data', c => { d += c; if (d.length > 500000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d, h: r.headers }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    console.log('--- crickapi.com endpoints ---');

    const endpoints = [
        'https://oc.crickapi.com/live',
        'https://oc.crickapi.com/live-matches',
        'https://oc.crickapi.com/matches/live',
        'https://oc.crickapi.com/home',
        'https://oc.crickapi.com/',
        'https://crickapi.com/live',
        'https://crickapi.com/live-matches',
        'https://crickapi.com/home',
        'https://crickapi.com/',
    ];

    for (const u of endpoints) {
        try {
            const r = await get(u);
            const preview = r.b.substring(0, 200).replace(/\n/g, ' ');
            console.log(`${u}: ${r.s} | ${r.b.length}b | ${preview}`);
        } catch (e) { console.log(`${u}: ${e.message}`); }
    }
}

main();
