const [startSession] = useStartDownloadSessionMutation();
const [completeSession] = useCompleteDownloadSessionMutation();
const [cancelSession] = useCancelDownloadSessionMutation();
const [downloadPart] = useDownloadPartMutation();
const [speedTest] = useSpeedTestMutation(); // ← add this

const measureSpeed = async () => {
    try {
        const isMobile = window.innerWidth < 640;
        const testSize = 4 * 1024 * 1024;

        // ── Warm up connection first ──
        await speedTest({ body: new ArrayBuffer(1) }).unwrap();

        // ── Now measure real speed ──
        const testData = crypto.getRandomValues(new Uint8Array(testSize));
        const startTime = performance.now();
        await speedTest({
            body: testData.buffer,
            headers: { 'Content-Type': 'application/octet-stream' }
        }).unwrap();

        const speedBps = testSize / ((performance.now() - startTime) / 1000);
        const speedMbps = (speedBps * 8) / (1024 * 1024);
        console.log(`[speedtest] ${speedMbps.toFixed(0)}Mbps`);

        const MIN = isMobile ? 4 * 1024 * 1024 : 32 * 1024 * 1024;
        const MAX = isMobile ? 16 * 1024 * 1024 : 64 * 1024 * 1024;
        const partSize = Math.round(Math.min(MAX, Math.max(MIN, speedBps / 8)));

        let concurrency;
        if (speedMbps < 50)        concurrency = isMobile ? 3 : 8;
        else if (speedMbps < 100)  concurrency = isMobile ? 4 : 12;
        else if (speedMbps < 200)  concurrency = isMobile ? 5 : 16;
        else if (speedMbps < 400)  concurrency = isMobile ? 6 : 20;
        else if (speedMbps < 600)  concurrency = isMobile ? 7 : 24;
        else                        concurrency = isMobile ? 8 : 32;

        return { partSize, concurrency, speedMbps };
    } catch {
        const isMobile = window.innerWidth < 640;
        return {
            partSize: isMobile ? 8 * 1024 * 1024 : 64 * 1024 * 1024,
            concurrency: isMobile ? 4 : 24,
            speedMbps: null
        };
    }
};