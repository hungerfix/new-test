const https = require('https');

function get(u, headers = {}) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 10000);
        https.get(u, {
            headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json', 'Accept-Encoding': 'identity', ...headers },
            timeout: 10000
        }, r => {
            let d = '';
            r.on('data', c => { d += c; if (d.length > 500000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

const API_KEY = 'd9bd0e81c78c9ef026289d5cea92dd9c';
const BASE = 'https://apicricketchampion.in/apiv5';

async function main() {
    console.log('--- apicricketchampion.in API ---');

    const endpoints = [
        `${BASE}/livematches?apikey=${API_KEY}`,
        `${BASE}/live?apikey=${API_KEY}`,
        `${BASE}/matches?apikey=${API_KEY}&type=live`,
        `${BASE}/currentmatches?apikey=${API_KEY}`,
        `${BASE}/matches/live?apikey=${API_KEY}`,
    ];

    for (const u of endpoints) {
        try {
            const r = await get(u);
            console.log(`${u.replace(API_KEY, 'KEY')}: ${r.s} | ${r.b.length}b`);
            if (r.s === 200) {
                try {
                    const json = JSON.parse(r.b);
                    console.log('  Keys:', Object.keys(json).slice(0, 10));
                    if (json.data && Array.isArray(json.data)) {
                        console.log('  Matches:', json.data.length);
                        if (json.data.length > 0) console.log('  First:', JSON.stringify(json.data[0]).substring(0, 200));
                    }
                } catch (e) {
                    console.log('  Preview:', r.b.substring(0, 200));
                }
            } else {
                console.log('  Preview:', r.b.substring(0, 100));
            }
        } catch (e) { console.log(`${u.replace(API_KEY, 'KEY')}: ${e.message}`); }
    }

    // Also check the heroliveline fixtures page
    console.log('\n--- heroliveline /fixtures page ---');
    try {
        const r = await get('https://www.heroliveline.com/fixtures');
        console.log('status:', r.s, 'len:', r.b.length);
        // It's a SPA so the HTML won't have match data
        // But check if there's any embedded data
        const jsonData = r.b.match(/<script[^>]*>([\s\S]{0,2000})<\/script>/g) || [];
        jsonData.forEach(s => {
            if (s.includes('match') || s.includes('live')) {
                console.log('Script with match data:', s.substring(0, 300));
            }
        });
    } catch (e) { console.log('err:', e.message); }

    // Check the node.heroliveline.com API
    console.log('\n--- node.heroliveline.com ---');
    const nodeEndpoints = [
        'https://node.heroliveline.com/v1/fixtures',
        'https://node.heroliveline.com/v1/live',
        'https://node.heroliveline.com/v1/match/live',
    ];
    for (const u of nodeEndpoints) {
        try {
            const r = await get(u);
            console.log(`${u}: ${r.s} | ${r.b.substring(0, 150)}`);
        } catch (e) { console.log(`${u}: ${e.message}`); }
    }
}

main();
