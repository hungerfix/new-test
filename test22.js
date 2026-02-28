const https = require('https');

function fetchAndParseCrex() {
    return new Promise((resolve, reject) => {
        https.get('https://crex.live/fixtures/live', (res) => {
            let html = '';
            res.on('data', chunk => html += chunk);
            res.on('end', () => {
                // Parse Angular transfer state
                const stateMatch = html.match(/<script[^>]*id="app-root-state"[^>]*>([\s\S]*?)<\/script>/i);
                if (stateMatch) {
                    try {
                        const state = JSON.parse(stateMatch[1]);
                        console.log('Found state, checking structure...');

                        // Check all keys in the state
                        if (state['ccm-widget-data']) {
                            const widgetData = state['ccm-widget-data'];
                            console.log('Widget data keys:', Object.keys(widgetData));

                            // Check for live matches
                            if (widgetData.liveMatches) {
                                console.log(`Found ${widgetData.liveMatches.length} live matches`);
                                widgetData.liveMatches.forEach((m, i) => {
                                    if (i < 3) { // Show first 3
                                        console.log(`\nMatch ${i + 1}:`);
                                        console.log('  f_key:', m.f_key);
                                        console.log('  slug:', m.slug);
                                        console.log('  team1:', m.team1);
                                        console.log('  team2:', m.team2);
                                        console.log('  status:', m.s);
                                        console.log('  All keys:', Object.keys(m));
                                    }
                                });
                            }
                        }
                        resolve();
                    } catch (e) {
                        console.error('JSON parse error:', e.message);
                        reject(e);
                    }
                } else {
                    console.log('No Angular state found');
                    resolve();
                }
            });
        }).on('error', reject);
    });
}

fetchAndParseCrex().catch(console.error);
