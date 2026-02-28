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
        console.log('Parse error:', e.message);
        console.log('First 500 chars of decoded:', decoded.substring(0, 500));
        return null;
    }
}

async function main() {
    console.log('--- crex.live homepage - parse transfer state ---');
    try {
        const r = await get('https://crex.live/');
        console.log('Status:', r.s, 'Len:', r.b.length);

        const state = parseCrexTransferState(r.b);
        if (state) {
            console.log('Transfer state keys:', Object.keys(state).length);
            Object.keys(state).forEach(k => {
                const v = state[k];
                const type = Array.isArray(v) ? `array[${v.length}]` : typeof v;
                console.log(`  ${k.substring(0, 100)} -> ${type}`);
            });

            // Look for live match data
            const liveKey = Object.keys(state).find(k => k.includes('live') || k.includes('Live'));
            if (liveKey) {
                console.log('\nLive key:', liveKey);
                console.log('Live data:', JSON.stringify(state[liveKey]).substring(0, 500));
            }

            // Look for home data
            const homeKey = Object.keys(state).find(k => k.includes('home') || k.includes('Home'));
            if (homeKey) {
                console.log('\nHome key:', homeKey);
                const homeData = state[homeKey];
                if (homeData && homeData.live) {
                    console.log('Live matches in home:', JSON.stringify(homeData.live).substring(0, 500));
                }
                console.log('Home data keys:', homeData ? Object.keys(homeData) : 'null');
            }

            // Show all keys and their structure
            console.log('\nAll keys with data preview:');
            Object.keys(state).forEach(k => {
                const v = state[k];
                if (v && typeof v === 'object') {
                    const keys = Object.keys(v);
                    console.log(`  ${k.substring(0, 80)}: {${keys.slice(0, 5).join(', ')}}`);
                }
            });
        } else {
            console.log('No transfer state found');
            // Check if there's app-root-state
            const hasState = r.b.includes('app-root-state');
            console.log('Has app-root-state:', hasState);

            // Find the state manually
            const idx = r.b.indexOf('app-root-state');
            if (idx >= 0) {
                console.log('Context:', r.b.substring(idx, idx + 500));
            }
        }

    } catch (e) { console.log('err:', e.message); }

    // Also try the oc.crickapi.com/home/getHomeSeries endpoint directly
    console.log('\n--- oc.crickapi.com/home/getHomeSeries ---');
    try {
        const r = await get('https://oc.crickapi.com/home/getHomeSeries', {
            'Origin': 'https://crex.live',
            'Referer': 'https://crex.live/'
        });
        console.log('Status:', r.s, 'Len:', r.b.length);
        console.log('Preview:', r.b.substring(0, 500));
    } catch (e) { console.log('err:', e.message); }
}

main();
