const https = require('https');

function get(u, headers = {}, maxRedirects = 3) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 15000);
        https.get(u, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Encoding': 'identity',
                ...headers
            },
            timeout: 15000
        }, r => {
            if (maxRedirects > 0 && r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
                clearTimeout(t);
                const loc = r.headers.location;
                const newUrl = loc.startsWith('http') ? loc : new URL(loc, u).href;
                get(newUrl, headers, maxRedirects - 1).then(res).catch(rej);
                return;
            }
            let d = '';
            r.on('data', c => { d += c; if (d.length > 3000000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

function parseCrexTransferState(html) {
    const startTag = '<script id="app-root-state"';
    const startIdx = html.indexOf(startTag);
    if (startIdx < 0) return null;
    const tagEnd = html.indexOf('>', startIdx);
    const scriptEnd = html.indexOf('</script>', tagEnd);
    if (tagEnd < 0 || scriptEnd < 0) return null;
    const raw = html.substring(tagEnd + 1, scriptEnd);
    const decoded = raw
        .replace(/&q;/g, '"')
        .replace(/&s;/g, "'")
        .replace(/&a;/g, '&')
        .replace(/&l;/g, '<')
        .replace(/&g;/g, '>');
    try {
        return JSON.parse(decoded);
    } catch (e) {
        return null;
    }
}

async function main() {
    console.log('--- crex.live live matches ---');
    try {
        const r = await get('https://crex.live/');
        const state = parseCrexTransferState(r.b);
        if (!state) { console.log('No state'); return; }

        const liveKey = Object.keys(state).find(k => k.includes('liveMatches'));
        if (!liveKey) { console.log('No live key'); return; }

        const liveData = state[liveKey];
        console.log('Live matches count:', Object.keys(liveData).length);

        // Show all live matches
        Object.entries(liveData).forEach(([key, m]) => {
            console.log('\nMatch key:', key);
            console.log('  f_key:', m.f_key);
            console.log('  status:', m.s, '(1=live, 2=complete)');
            console.log('  format:', m.fo, m.t);
            console.log('  result:', m.res || m.a);
            console.log('  team1:', m.team1 || m.bt);
            console.log('  team2:', m.team2 || m.bot);
            console.log('  score1:', m.j);
            console.log('  score2:', m.k);
            console.log('  series:', m.q);
            console.log('  stat:', m.stat);
            console.log('  All keys:', Object.keys(m).join(', '));
        });

        // Also check the mapping data for team names
        const mapKey = Object.keys(state).find(k => k.includes('getHomeMapData') && k.includes('home') && !k.includes('Series'));
        if (mapKey) {
            const mapData = state[mapKey];
            console.log('\nMapping data keys:', Object.keys(mapData));
            if (mapData.p) {
                console.log('Players:', mapData.p.slice(0, 3));
            }
            if (mapData.t) {
                console.log('Teams:', mapData.t.slice(0, 5));
            }
        }

    } catch (e) { console.log('err:', e.message); }

    // Try to fetch a specific match page to understand URL structure
    console.log('\n--- crex.live match page URL structure ---');
    try {
        // From the data: f_key=10A4, series=2EL (Thailand T20I)
        // Try to find the match URL
        const r = await get('https://crex.live/fixtures/10A4/live');
        console.log('Status:', r.s, 'Len:', r.b.length);
        if (r.s === 200) {
            const state = parseCrexTransferState(r.b);
            if (state) {
                const liveKey = Object.keys(state).find(k => k.includes('api-v1.com'));
                console.log('Live key:', liveKey);
            }
        }
    } catch (e) { console.log('err:', e.message); }
}

main();
