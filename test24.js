const https = require('https');

function fetchUrl(url) {
    return new Promise((resolve, reject) => {
        const options = {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        };

        https.get(url, options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(data));
        }).on('error', reject);
    });
}

function parseCrexTransferState(html) {
    const stateMatch = html.match(/<script[^>]*id="app-root-state"[^>]*>([\s\S]*?)<\/script>/i);
    if (stateMatch) {
        try {
            return JSON.parse(stateMatch[1]);
        } catch (e) {
            console.error('Parse error:', e.message);
        }
    }
    return null;
}

function findObjectInState(obj, targetKey) {
    if (!obj || typeof obj !== 'object') return null;

    for (const key of Object.keys(obj)) {
        if (key.toLowerCase().includes(targetKey.toLowerCase())) {
            return obj[key];
        }
        const found = findObjectInState(obj[key], targetKey);
        if (found) return found;
    }
    return null;
}

async function testNewImplementation() {
    console.log('Testing new CREX live matches implementation with User-Agent...\n');

    const html = await fetchUrl('https://crex.live');
    console.log(`Fetched ${html.length} characters`);

    if (html.length < 1000) {
        console.log('Response too short, might be blocked');
        console.log('Content:', html.substring(0, 500));
        return;
    }

    const state = parseCrexTransferState(html);

    if (!state) {
        console.log('✗ No transfer state found');

        // Check for any script tags
        const scriptMatches = html.match(/<script[^>]*>/gi);
        console.log(`Found ${scriptMatches ? scriptMatches.length : 0} script tags`);

        // Check for any state-like content
        if (html.includes('app-root')) {
            console.log('Found app-root reference');
        }

        return;
    }

    console.log('✓ Found transfer state');
    console.log('Top-level keys:', Object.keys(state));

    // Look for match data in transfer state - check multiple possible keys
    let matchesData = null;

    const possibleKeys = ['ccm-widget-data', 'getLiveMatches', 'live-matches', 'fixtures', 'matches'];
    for (const key of possibleKeys) {
        if (state[key]) {
            matchesData = state[key];
            console.log(`✓ Found match data in key: ${key}`);
            break;
        }
    }

    if (!matchesData) {
        matchesData = findObjectInState(state, 'liveMatches') || findObjectInState(state, 'matches');
        if (matchesData) console.log('✓ Found match data recursively');
    }

    const matches = [];
    const seen = new Set();

    if (matchesData && typeof matchesData === 'object') {
        let matchArray = [];

        if (Array.isArray(matchesData)) {
            matchArray = matchesData;
            console.log(`Found array with ${matchArray.length} items`);
        } else if (matchesData.liveMatches) {
            matchArray = matchesData.liveMatches;
            console.log(`Found liveMatches with ${matchArray.length} items`);
        } else if (matchesData.matches) {
            matchArray = matchesData.matches;
            console.log(`Found matches with ${matchArray.length} items`);
        } else {
            for (const key of Object.keys(matchesData)) {
                if (Array.isArray(matchesData[key]) && matchesData[key].length > 0 && matchesData[key][0]?.f_key) {
                    matchArray = matchesData[key];
                    console.log(`Found array in ${key} with ${matchArray.length} items`);
                    break;
                }
            }
        }

        console.log(`\nProcessing ${matchArray.length} total matches...`);

        matchArray.forEach(m => {
            if (!m || !m.f_key) return;

            const matchStatus = m.s;
            if (matchStatus !== 0 && matchStatus !== 1) return;

            const key = m.f_key;
            if (seen.has(key)) return;
            seen.add(key);

            const url = `https://crex.live/fixtures/${key}`;
            const team1 = m.team1 || m.team1_sname || m.t1Sname || '--';
            const team2 = m.team2 || m.team2_sname || m.t2Sname || '--';

            let statusText = 'Upcoming';
            if (matchStatus === 1) {
                statusText = m.res || m.statText || 'Live';
            } else if (matchStatus === 0) {
                statusText = m.res || 'Upcoming';
            }

            matches.push({
                provider: 'crex',
                url: url,
                team1: team1,
                team2: team2,
                status: statusText,
                format: m.fo || m.format || '',
                description: `${team1} vs ${team2}`,
                matchKey: key,
                matchStatus: matchStatus
            });
        });
    }

    console.log(`\n=== RESULTS ===`);
    console.log(`Total matches found: ${matches.length}`);

    const liveMatches = matches.filter(m => m.matchStatus === 1);
    console.log(`Live matches: ${liveMatches.length}`);

    console.log('\nFirst 5 matches:');
    matches.slice(0, 5).forEach((m, i) => {
        console.log(`${i + 1}. ${m.team1} vs ${m.team2} [${m.matchStatus === 1 ? 'LIVE' : 'UPCOMING'}]`);
        console.log(`   URL: ${m.url}`);
    });
}

testNewImplementation().catch(console.error);
