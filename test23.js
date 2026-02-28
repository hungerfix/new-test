const https = require('https');

// Replicate the parse function and fetch
function fetchUrl(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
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
    console.log('Testing new CREX live matches implementation...\n');

    const html = await fetchUrl('https://crex.live');
    const state = parseCrexTransferState(html);

    if (!state) {
        console.log('✗ No transfer state found');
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

    // If not found in expected keys, search recursively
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

    // Show live matches
    const liveMatches = matches.filter(m => m.matchStatus === 1);
    console.log(`Live matches: ${liveMatches.length}`);

    // Show first few matches
    console.log('\nFirst 5 matches:');
    matches.slice(0, 5).forEach((m, i) => {
        console.log(`${i + 1}. ${m.team1} vs ${m.team2} [${m.matchStatus === 1 ? 'LIVE' : 'UPCOMING'}]`);
        console.log(`   URL: ${m.url}`);
        console.log(`   Status: ${m.status}`);
    });
}

testNewImplementation().catch(console.error);
