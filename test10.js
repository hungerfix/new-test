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

async function main() {
    // apicricketchampion.in - try different endpoint formats
    console.log('--- apicricketchampion.in ---');
    const endpoints = [
        `https://apicricketchampion.in/apiv5/livescores?apikey=${API_KEY}`,
        `https://apicricketchampion.in/apiv5/livescores2?apikey=${API_KEY}`,
        `https://apicricketchampion.in/apiv5/currentmatches?apikey=${API_KEY}`,
        `https://apicricketchampion.in/apiv5/matches?apikey=${API_KEY}`,
        `https://apicricketchampion.in/apiv5/series?apikey=${API_KEY}`,
        `https://apicricketchampion.in/apiv5/schedule?apikey=${API_KEY}`,
        `https://apicricketchampion.in/apiv5/fixtures?apikey=${API_KEY}`,
        `https://apicricketchampion.in/apiv5/home?apikey=${API_KEY}`,
    ];

    for (const u of endpoints) {
        try {
            const r = await get(u);
            const preview = r.b.substring(0, 150).replace(/\n/g, ' ');
            console.log(`${u.split('/apiv5/')[1].split('?')[0]}: ${r.s} | ${r.b.length}b | ${preview}`);
        } catch (e) { console.log(`${u.split('/apiv5/')[1].split('?')[0]}: ${e.message}`); }
    }

    // Also try the heroliveline JS bundle to find the actual API calls
    // The bundle uses Ut which is axios with baseURL "https://laravel.heroliveline.com/api/web/"
    // Let's search for the actual function that fetches home/fixtures data
    console.log('\n--- heroliveline JS - search for fixture fetch ---');
    try {
        const r = await get('https://www.heroliveline.com/static/js/main.2610408c.js');

        // Find "commentary/" context
        const commIdx = r.b.indexOf('"commentary/"');
        if (commIdx >= 0) {
            console.log('commentary/ context:');
            console.log(r.b.substring(Math.max(0, commIdx - 300), commIdx + 300));
        }

        // Find all function calls that look like API calls
        // In minified React, API calls often look like: e.get("path") or n.post("path")
        // Let's find all .get( and .post( calls with string arguments
        const apiCalls = new Set();
        const re = /\.(get|post|request)\(["'`]([^"'`\s]{2,60})["'`]/g;
        let m;
        while ((m = re.exec(r.b)) !== null) {
            apiCalls.add(`${m[1]}("${m[2]}")`);
        }
        console.log('\nAll .get/.post calls:', [...apiCalls].slice(0, 30));

    } catch (e) { console.log('err:', e.message); }
}

main();
