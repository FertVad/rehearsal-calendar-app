// Loaded before the test file by no-lipo.mjs --linux: what the test reads as
// its platform. Nothing else of the machine changes - this is not a Linux run.
Object.defineProperty(process, 'platform', { value: 'linux' });
