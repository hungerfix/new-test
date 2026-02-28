const https = require('https');

function testCrexMatchUrl() {
    const matchKeys = ['10IO', 'YA6', 'W99']; // Some live match keys

    matchKeys.forEach(key => {
        const url = `https://crex.live/fixtures/${key}`;

        console.log(`Testing: ${url}`);

        https.get(url, (res) => {
            console.log(`Status: ${res.statusCode} Len: ${res.headers['content-length']}`);

            if (res.statusCode === 200) {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    // Check if it has Angular state or match data
                    if (data.includes('app-root-state') || data.includes('ng-state')) {
                        console.log(`✓ SUCCESS: Found Angular state for ${key}`);
                    } else {
                        console.log(`✗ No Angular state found`);
                    }
                });
            } else {
                console.log(`✗ Failed`);
            }
        }).on('error', console.error);
    });
}

testCrexMatchUrl();
