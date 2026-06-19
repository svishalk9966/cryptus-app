const dns = require('dns');

console.log('--- BEFORE fix (using system default DNS) ---');
dns.resolveSrv('_mongodb._tcp.cluster0.wg4kmoh.mongodb.net', (err) => {
    console.log(err ? `FAILED: ${err.code}` : 'SUCCESS');

    // Now apply the fix and try again
    console.log('\n--- AFTER fix (forcing Google DNS 8.8.8.8) ---');
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    dns.setDefaultResultOrder('ipv4first');

    dns.resolveSrv('_mongodb._tcp.cluster0.wg4kmoh.mongodb.net', (err2, addresses) => {
        if (err2) {
            console.error('SRV lookup STILL FAILED:', err2);
        } else {
            console.log('SRV lookup SUCCESS:', addresses);
        }
    });
});
