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
    // Find the match list endpoint in the JS bundle
    console.log('--- heroliveline JS - find match list endpoint ---');
    try {
        const r = await get('https://www.heroliveline.com/static/js/main.2610408c.js');

        // Find all axios/fetch calls with the base URL
        // The base URL is stored as Ut (axios instance with baseURL Dt)
        // Look for Ut.get or Ut.post calls
        const idx = r.b.indexOf('match_teama_shortname');

        // Search for function calls that fetch match lists
        // Look for patterns like Ut.get("...") or Ut.post("...")
        const axiosCalls = new Set();
        const re = /Ut\.(get|post)\(["'`]([^"'`]+)["'`]/g;
        let m;
        while ((m = re.exec(r.b)) !== null) axiosCalls.add(`${m[1]} ${m[2]}`);
        console.log('Ut (web API) calls:', [...axiosCalls]);

        const axiosCalls2 = new Set();
        const re2 = /qt\.(get|post)\(["'`]([^"'`]+)["'`]/g;
        let m2;
        while ((m2 = re2.exec(r.b)) !== null) axiosCalls2.add(`${m2[1]} ${m2[2]}`);
        console.log('qt (node API) calls:', [...axiosCalls2]);

        const axiosCalls3 = new Set();
        const re3 = /Gt\.(get|post)\(["'`]([^"'`]+)["'`]/g;
        let m3;
        while ((m3 = re3.exec(r.b)) !== null) axiosCalls3.add(`${m3[1]} ${m3[2]}`);
        console.log('Gt (cricket champion API) calls:', [...axiosCalls3]);

        // Also search for "home" related API calls
        const homeIdx = r.b.indexOf('"home"');
        if (homeIdx >= 0) {
            console.log('\nContext around "home":');
            console.log(r.b.substring(Math.max(0, homeIdx - 300), homeIdx + 300));
        }

    } catch (e) { console.log('err:', e.message); }

    // Try node.heroliveline.com
    console.log('\n--- node.heroliveline.com ---');
    try {
        const r = await get('https://node.heroliveline.com/v1/home');
        console.log('home:', r.s, r.b.substring(0, 300));
    } catch (e) { console.log('err:', e.message); }

    try {
        const r = await get('https://node.heroliveline.com/v1/live-matches');
        console.log('live-matches:', r.s, r.b.substring(0, 300));
    } catch (e) { console.log('err:', e.message); }

    try {
        const r = await get('https://node.heroliveline.com/v1/matches');
        console.log('matches:', r.s, r.b.substring(0, 300));
    } catch (e) { console.log('err:', e.message); }
}

main();
