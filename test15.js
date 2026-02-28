const https = require('https');

function get(u, headers = {}, maxRedirects = 3) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 15000);
        https.get(u, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
                'Accept': '*/*',
                'Accept-Encoding': 'identity',
                ...headers
            },
            timeout: 15000
        }, r => {
            if (maxRedirects > 0 && r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
                clearTimeout(t);
                const loc = r.headers.location;
                const newUrl = loc.startsWith('http') ? loc : new URL(loc, u).href;
                console.log(`  Redirect ${r.statusCode}: ${u} -> ${newUrl}`);
                get(newUrl, headers, maxRedirects - 1).then(res).catch(rej);
                return;
            }
            let d = '';
            r.on('data', c => { d += c; if (d.length > 3000000) r.destroy(); });
            r.on('end', () => { clearTimeout(t); res({ s: r.statusCode, b: d, finalUrl: u }); });
        }).on('error', e => { clearTimeout(t); rej(e); });
    });
}

async function main() {
    console.log('--- crex.live with redirect following ---');
    try {
        const r = await get('https://crex.live/');
        console.log('Final URL:', r.finalUrl);
        console.log('Status:', r.s, 'Len:', r.b.length);

        // Find JS bundle files
        const scriptSrcs = r.b.match(/src="([^"]+\.js[^"]*)"/g) || [];
        console.log('Script srcs:', scriptSrcs.slice(0, 10));

        // Find crickapi references
        const crickapiRefs = r.b.match(/crickapi[^"'\s<>]{0,100}/g) || [];
        console.log('crickapi refs:', [...new Set(crickapiRefs)].slice(0, 10));

        // Show last 3000 chars
        console.log('\nLast 3000 chars:');
        console.log(r.b.substring(Math.max(0, r.b.length - 3000)));

    } catch (e) { console.log('err:', e.message); }
}

main();
