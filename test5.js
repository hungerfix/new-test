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

function post(host, path, body) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 8000);
        const data = JSON.stringify(body);
        const req = https.request({
            hostname: host, port: 443, path, method: 'POST',
            headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json', 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
            timeout: 8000
        }, r => {
            let d = '';
            r.on('data', c => d += c);
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
        req.write(data);
        req.end();
    });
}

async function main() {
    console.log('--- heroliveline JS - find laravel URL ---');
    try {
        const r = await get('https://www.heroliveline.com/static/js/main.2610408c.js');
        // Find the laravel URL construction
        const idx = r.b.indexOf('laravel.heroliveline.com');
        if (idx >= 0) {
            console.log('Context around laravel URL:');
            console.log(r.b.substring(Math.max(0, idx - 200), idx + 500));
        }

        // Find all string literals containing "heroliveline"
        const re = /"[^"]*heroliveline[^"]*"/g;
        let m;
        const found = new Set();
        while ((m = re.exec(r.b)) !== null) found.add(m[0]);
        console.log('\nheroliveline strings:', [...found]);

        // Find match_teama context to understand data source
        const idx2 = r.b.indexOf('match_teama_shortname');
        if (idx2 >= 0) {
            console.log('\nContext around match_teama_shortname:');
            console.log(r.b.substring(Math.max(0, idx2 - 500), idx2 + 200));
        }
    } catch (e) { console.log('err:', e.message); }

    // Try heroliveline API with home data
    console.log('\n--- heroliveline API home ---');
    try {
        const r = await post('laravel.heroliveline.com', '/api/web/home/homeData', {});
        console.log('homeData:', r.s, r.b.substring(0, 300));
    } catch (e) { console.log('homeData err:', e.message); }

    try {
        const r = await post('laravel.heroliveline.com', '/api/web/home/data', {});
        console.log('home/data:', r.s, r.b.substring(0, 300));
    } catch (e) { console.log('home/data err:', e.message); }

    try {
        const r = await post('laravel.heroliveline.com', '/api/web/match/matchList', { type: 'live' });
        console.log('matchList:', r.s, r.b.substring(0, 300));
    } catch (e) { console.log('matchList err:', e.message); }
}

main();
