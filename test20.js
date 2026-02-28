const https = require('https');

function testCrexMatchUrlWithRedirect() {
    const matchKeys = ['10IO', 'YA6', 'W99']; // Some live match keys

    matchKeys.forEach(key => {
        const url = `https://crex.live/fixtures/${key}`;

        console.log(`Testing: ${url}`);

        https.get(url, (res) => {
            console.log(`Initial Status: ${res.statusCode}`);
            console.log(`Location: ${res.headers.location}`);

            if (res.statusCode === 301 && res.headers.location) {
                // Follow the redirect
                const redirectUrl = res.headers.location.startsWith('http')
                    ? res.headers.location
                    : `https://crex.live${res.headers.location}`;

                console.log(`Following redirect to: ${redirectUrl}`);

                https.get(redirectUrl, (redirectRes) => {
                    console.log(`Redirect Status: ${redirectRes.statusCode}`);

                    if (redirectRes.statusCode === 200) {
                        let data = '';
                        redirectRes.on('data', chunk => data += chunk);
                        redirectRes.on('end', () => {
                            // Check if it has Angular state or match data
                            if (data.includes('app-root-state') || data.includes('ng-state')) {
                                console.log(`✓ SUCCESS: Found Angular state for ${key}\n`);
                            } else {
                                console.log(`✗ No Angular state found, checking length: ${data.length}\n`);
                            }
                        });
                    }
                }).on('error', console.error);
            } else {
                console.log(`No redirect, checking direct response`);
            }
        }).on('error', console.error);
    });
}

testCrexMatchUrlWithRedirect();
