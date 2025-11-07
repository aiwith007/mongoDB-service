const net = require('net');
const readline = require('readline');

const ASTERISK_HOST = 'localhost'; // or '209.59.151.6' IPr
const ASTERISK_PORT = 5038;
const USERNAME = 'rvmdrop';
const SECRET = 'supersecret';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

let authenticated = false;

const client = new net.Socket();

client.connect(ASTERISK_PORT, ASTERISK_HOST, () => {
    console.log('✓ Connected to Asterisk AMI');
    console.log('Sending login...');
    
    const login = `Action: Login\r\nUsername: ${USERNAME}\r\nSecret: ${SECRET}\r\n\r\n`;
    client.write(login);
});

client.on('data', (data) => {
    const response = data.toString();
    console.log('Received:', response);
    
    if (response.includes('Authentication accepted')) {
        authenticated = true;
        console.log('✓ Authenticated successfully!');
        console.log('\n=== Testing voicemail-entry context ===\n');
        
        // Test originate
        const testDropId = `test-${Date.now()}`;
        const originate = `Action: Originate
Channel: Local/6122359896@voicemail-entry
Context: voicemail-entry
Exten: 6122359896
Priority: 1
Variable: PhoneTo=6122359896
Variable: DropId=${testDropId}
Variable: Provider=piratel
Variable: AudioURL=https://uicdn.drop.co/Audio/638821225703945754.wav
Variable: RecordCall=true
Variable: ARG1=6122359896
Variable: ARG2=${testDropId}
Variable: ARG3=piratel
Variable: ARG4=https://uicdn.drop.co/Audio/638821225703945754.wav
Async: true

`;
        
        console.log('Sending Originate action...');
        console.log('DropId:', testDropId);
        client.write(originate);
        
        // Keep connection alive for a few seconds to see events
        setTimeout(() => {
            console.log('\nClosing connection...');
            client.end();
        }, 5000);
    } else if (response.includes('Response: Success') && response.includes('ActionID')) {
        console.log('✓ Originate command sent successfully!');
        console.log('Check Asterisk CLI for call execution...');
    } else if (response.includes('Event:')) {
        console.log('Event:', response.split('Event:')[1].split('\r\n')[0]);
    }
});

client.on('error', (err) => {
    console.error('Connection error:', err.message);
});

client.on('close', () => {
    console.log('Connection closed');
    process.exit(0);
});