const https = require('https');

function get(u) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 8000);
        https.get(u, {
            headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'text/html', 'Accept-Encoding': 'identity' },
            timeout: 8000
        }, r => {
            let d = '';
            r.on('data', c => { d += c; if (d.length > 500000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d, h: r.headers }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    // Test crex.com homepage - it's AMP, look for match data
    console.log('--- crex.com ---');
    try {
        const r = await get('https://crex.com/');
        console.log('status:', r.s, 'len:', r.b.length);
        // Find fixture slugs
        const slugs = new Set();
        const re = /\/fixtures\/([a-z0-9]+-vs-[a-z0-9][^"'\s<>]{0,100})/gi;
        let m;
        while ((m = re.exec(r.b)) !== null) slugs.add(m[1]);
        console.log('slugs:', [...slugs].slice(0, 10));
        // Find amp-list src
        const ampSrc = r.b.match(/src="(https?:\/\/[^"]*(?:live|match|fixture)[^"]*)"/gi) || [];
        console.log('amp-list src:', ampSrc.slice(0, 5));
        // Find JSON data blocks
        const jsonBlocks = r.b.match(/<script type="application\/json"[^>]*>([\s\S]{0,500})<\/script>/g) || [];
        console.log('json blocks:', jsonBlocks.length, jsonBlocks[0] ? jsonBlocks[0].substring(0, 200) : '');
    } catch (e) { console.log('err:', e.message); }

    // Test heroliveline homepage
    console.log('\n--- heroliveline.com ---');
    try {
        const r = await get('https://www.heroliveline.com/');
        console.log('status:', r.s, 'len:', r.b.length);
        // It's a React SPA - find the JS bundle name
        const scripts = r.b.match(/src="([^"]+\.js[^"]*)"/g) || [];
        console.log('scripts:', scripts);
    } catch (e) { console.log('err:', e.message); }
}

main();
