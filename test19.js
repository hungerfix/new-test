const https = require('https');

function testCrexMatchUrlFollowRedirect() {
    const matchKeys = ['10IO', 'YA6', 'W99']; // Some live match keys

    matchKeys.forEach(key => {
        const url = `https://crex.live/fixtures/${key}`;

        console.log(`Testing: ${url}`);

        const req = https.get(url, { followAllRedirects: true }, (res) => {
            console.log(`Final URL: ${res.url}`);
            console.log(`Status: ${res.statusCode}`);

            if (res.statusCode === 200) {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    // Check if it has Angular state or match data
                    if (data.includes('app-root-state') || data.includes('ng-state')) {
                        console.log(`✓ SUCCESS: Found Angular state for ${key}\n`);
                    } else {
                        console.log(`✗ No Angular state found, checking length: ${data.length}\n`);
                    }
                });
            } else {
                console.log(`✗ Failed\n`);
            }
        });

        req.on('error', console.error);
    });
}

testCrexMatchUrlFollowRedirect();
