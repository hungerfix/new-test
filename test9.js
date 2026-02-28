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
    console.log('--- heroliveline JS - find Ut calls ---');
    try {
        const r = await get('https://www.heroliveline.com/static/js/main.2610408c.js');

        // The axios instance is Ut - find all Ut.get/post/request calls
        // In minified code, it might be like Ut.get("path") or Ut.post("path",data)
        // Let's find all occurrences of Ut followed by method calls
        const utCalls = [];
        const re = /Ut\.[a-z]+\(["'`]([^"'`\s]{1,80})["'`]/g;
        let m;
        while ((m = re.exec(r.b)) !== null) utCalls.push(m[0] + ' -> ' + m[1]);
        console.log('Ut calls:', utCalls.slice(0, 30));

        // Also search for the fixtures component
        const fixturesIdx = r.b.indexOf('"/fixtures"');
        if (fixturesIdx >= 0) {
            console.log('\nContext around /fixtures:');
            console.log(r.b.substring(Math.max(0, fixturesIdx - 500), fixturesIdx + 500));
        }

        // Search for "match/home" or similar
        const matchHomeIdx = r.b.indexOf('match/home');
        if (matchHomeIdx >= 0) {
            console.log('\nContext around match/home:');
            console.log(r.b.substring(Math.max(0, matchHomeIdx - 200), matchHomeIdx + 300));
        }

        // Find all string literals that look like API sub-paths (no leading slash)
        const subPaths = new Set();
        const re2 = /"([a-z][a-z0-9\/\-_]{2,40})"/g;
        let m2;
        while ((m2 = re2.exec(r.b)) !== null) {
            const p = m2[1];
            if (p.includes('/') && !p.includes('//') && !p.startsWith('img/') && !p.startsWith('static/')) {
                subPaths.add(p);
            }
        }
        console.log('\nSub-paths:', [...subPaths].sort().slice(0, 50));

    } catch (e) { console.log('err:', e.message); }
}

main();
