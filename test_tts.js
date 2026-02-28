const { EdgeTTS } = require('node-edge-tts');
const fs = require('fs');

async function testTTS() {
    console.log('Testing edge-tts...');

    // Use English voice
    const tts = new EdgeTTS({
        voice: 'en-US-JennyNeural',
        lang: 'en-US',
        outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
        rate: '+0%',
        pitch: '+0Hz',
        volume: '+0%'
    });

    const text = 'This is a test of the cricket commentary text to speech system. Pakistan is playing against Sri Lanka in the T20 World Cup.';

    try {
        // Save to temp file
        const audioPath = './test_audio.mp3';

        await tts.ttsPromise(text, audioPath);

        // Check if file was created
        if (fs.existsSync(audioPath)) {
            const stats = fs.statSync(audioPath);
            console.log('✓ Audio file generated successfully!');
            console.log('File size:', stats.size, 'bytes');
        } else {
            console.log('✗ Audio file not created');
        }

    } catch (error) {
        console.error('✗ TTS Error:', error);
    }
}

testTTS();
