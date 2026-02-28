const https = require('https');

function get(u, headers = {}) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 10000);
        https.get(u, {
            headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': '*/*', 'Accept-Encoding': 'identity', ...headers },
            timeout: 10000
        }, r => {
            let d = '';
            r.on('data', c => { d += c; if (d.length > 2000000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    console.log('--- heroliveline JS - find all string paths ---');
    try {
        const r = await get('https://www.heroliveline.com/static/js/main.2610408c.js');

        // Find all string literals that look like API paths
        const paths = new Set();
        // Look for strings starting with / that look like paths
        const re = /"(\/[a-zA-Z][a-zA-Z0-9\/\-_]{2,60})"/g;
        let m;
        while ((m = re.exec(r.b)) !== null) {
            const p = m[1];
            if (!p.includes('//') && !p.includes('.') && p.split('/').length >= 2) {
                paths.add(p);
            }
        }
        console.log('Path strings:', [...paths].sort());

        // Also look for the home page data fetch
        // Search for "home" near axios calls
        const homeContexts = [];
        let idx = 0;
        while ((idx = r.b.indexOf('"home"', idx)) !== -1) {
            homeContexts.push(r.b.substring(Math.max(0, idx - 100), idx + 200));
            idx++;
        }
        console.log('\n"home" contexts (first 3):');
        homeContexts.slice(0, 3).forEach((c, i) => console.log(`[${i}]`, c));

        // Find the apicricketchampion.in calls
        const champIdx = r.b.indexOf('apicricketchampion.in');
        if (champIdx >= 0) {
            console.log('\napicricketchampion context:');
            console.log(r.b.substring(Math.max(0, champIdx - 100), champIdx + 500));
        }

    } catch (e) { console.log('err:', e.message); }
}

main();
