/**
 * Extract waveform peaks without decodeAudioData for large WAV files.
 * decodeAudioData expands PCM to float32 and OOMs / fails above ~20–40 MB;
 * WAV can be sampled from the raw bytes / File.slice / Range requests instead.
 */

import { isTrustedTransferBackendRequestUrl } from './isTrustedStreamRequestUrl';
import { TransferAccessError } from './fetchCredentialedTransferMedia';
import { classifyTransferAccessHttpResponse } from './transferAccessSession';

export const NUM_PEAKS = 800;

const normalizePeaks = (raw) => {
    const mx = Math.max(...raw) || 1;
    return raw.map((p) => Math.max(2, Math.min(98, Math.pow(p / mx, 0.85) * 98)));
};

const isWavName = (name = '') => /\.wav$/i.test(String(name));
const isWavType = (type = '') => /wav/i.test(String(type));

/** Read ASCII tag at offset */
const tagAt = (view, offset) =>
    String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3));

/**
 * Parse RIFF/WAVE header (supports fmt + data chunks, including non-canonical layouts).
 * @returns {{ channels: number, sampleRate: number, bitsPerSample: number, blockAlign: number, dataOffset: number, dataSize: number } | null}
 */
export const parseWavInfo = (buffer) => {
    if (!buffer || buffer.byteLength < 44) return null;
    const view = new DataView(buffer);
    if (tagAt(view, 0) !== 'RIFF' || tagAt(view, 8) !== 'WAVE') return null;

    let offset = 12;
    let channels = 0;
    let sampleRate = 0;
    let bitsPerSample = 0;
    let blockAlign = 0;
    let dataOffset = -1;
    let dataSize = 0;

    while (offset + 8 <= view.byteLength) {
        const id = tagAt(view, offset);
        const size = view.getUint32(offset + 4, true);
        const chunkData = offset + 8;

        if (id === 'fmt ' && size >= 16) {
            channels = view.getUint16(chunkData + 2, true);
            sampleRate = view.getUint32(chunkData + 4, true);
            blockAlign = view.getUint16(chunkData + 12, true);
            bitsPerSample = view.getUint16(chunkData + 14, true);
        } else if (id === 'data') {
            dataOffset = chunkData;
            dataSize = size;
            break;
        }

        offset = chunkData + size + (size % 2); // word-align
    }

    if (!channels || !bitsPerSample || dataOffset < 0 || dataSize <= 0) return null;
    if (!blockAlign) blockAlign = channels * Math.ceil(bitsPerSample / 8);

    return { channels, sampleRate, bitsPerSample, blockAlign, dataOffset, dataSize };
};

const sampleAbsFromBytes = (bytes, bitsPerSample, channels, preferChannel = 0) => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const bytesPerSample = Math.ceil(bitsPerSample / 8);
    const frameSize = bytesPerSample * channels;
    let maxL = 0;
    let maxR = 0;
    const frames = Math.floor(bytes.byteLength / frameSize);

    for (let f = 0; f < frames; f++) {
        const base = f * frameSize;
        for (let ch = 0; ch < channels; ch++) {
            const o = base + ch * bytesPerSample;
            let abs = 0;
            if (bitsPerSample === 8) {
                abs = Math.abs(view.getUint8(o) - 128) / 128;
            } else if (bitsPerSample === 16) {
                abs = Math.abs(view.getInt16(o, true)) / 32768;
            } else if (bitsPerSample === 24) {
                const b0 = view.getUint8(o);
                const b1 = view.getUint8(o + 1);
                const b2 = view.getUint8(o + 2);
                let val = (b2 << 16) | (b1 << 8) | b0;
                if (val & 0x800000) val |= ~0xffffff; // sign-extend
                abs = Math.abs(val) / 8388608;
            } else if (bitsPerSample === 32) {
                // Treat as 32-bit PCM int (common for production WAV); float32 also works via same abs scale heuristic
                const asFloat = view.getFloat32(o, true);
                if (Number.isFinite(asFloat) && Math.abs(asFloat) <= 1.5) {
                    abs = Math.abs(asFloat);
                } else {
                    abs = Math.abs(view.getInt32(o, true)) / 2147483648;
                }
            }
            if (ch === 0) maxL = Math.max(maxL, abs);
            else if (ch === 1) maxR = Math.max(maxR, abs);
            else if (preferChannel === ch) maxL = Math.max(maxL, abs);
        }
    }
    return { maxL, maxR: channels > 1 ? maxR : maxL };
};

/**
 * Extract peaks from a WAV ArrayBuffer (header + data chunk).
 * Subsamples each bucket (~64 frames) so the shape tracks real loudness.
 */
export const extractPeaksFromWavBuffer = (buffer) => {
    const info = parseWavInfo(buffer);
    if (!info) return null;

    const { channels, bitsPerSample, blockAlign, dataOffset, dataSize } = info;
    const available = Math.min(dataSize, Math.max(0, buffer.byteLength - dataOffset));
    const totalFrames = Math.floor(available / blockAlign) || 1;

    const rawL = new Array(NUM_PEAKS).fill(0);
    const rawR = new Array(NUM_PEAKS).fill(0);
    const u8 = new Uint8Array(buffer);

    for (let i = 0; i < NUM_PEAKS; i++) {
        const frameStart = Math.floor((i / NUM_PEAKS) * totalFrames);
        const frameEnd = Math.max(frameStart + 1, Math.floor(((i + 1) / NUM_PEAKS) * totalFrames));
        const bucketFrames = frameEnd - frameStart;
        const stride = Math.max(1, Math.floor(bucketFrames / 64));
        let maxL = 0;
        let maxR = 0;

        for (let f = frameStart; f < frameEnd; f += stride) {
            const byteStart = dataOffset + f * blockAlign;
            const byteEnd = Math.min(dataOffset + available, byteStart + blockAlign);
            if (byteStart >= u8.byteLength) break;
            const { maxL: l, maxR: r } = sampleAbsFromBytes(
                u8.subarray(byteStart, byteEnd),
                bitsPerSample,
                channels
            );
            if (l > maxL) maxL = l;
            if (r > maxR) maxR = r;
        }

        rawL[i] = maxL;
        rawR[i] = maxR;
    }

    return {
        peaks: normalizePeaks(rawL),
        peaksR: normalizePeaks(rawR),
    };
};

/**
 * Low-memory WAV peak extraction from a File via slice() — no full decode.
 * For files under ~120MB, prefer one arrayBuffer + buffer parse (more accurate).
 */
export const extractPeaksFromWavFile = async (file, signal) => {
    if (!file) return null;

    // Full-buffer PCM parse is accurate and avoids decodeAudioData OOM
    if (file.size <= 120 * 1024 * 1024) {
        const buf = await file.arrayBuffer();
        if (signal?.aborted) return null;
        const fromBuf = extractPeaksFromWavBuffer(buf);
        if (fromBuf) return fromBuf;
    }

    const headerBuf = await file.slice(0, Math.min(65536, file.size)).arrayBuffer();
    if (signal?.aborted) return null;
    const info = parseWavInfo(headerBuf);
    if (!info) return null;

    const { channels, bitsPerSample, blockAlign, dataOffset, dataSize } = info;
    const totalFrames = Math.floor(dataSize / blockAlign) || 1;
    const framesPerPeak = Math.max(1, Math.floor(totalFrames / NUM_PEAKS));
    // Sample up to 512 frames per bucket (strided via multiple small slices if needed)
    const sampleFrames = Math.min(512, framesPerPeak);
    const sampleBytes = sampleFrames * blockAlign;

    const rawL = new Array(NUM_PEAKS).fill(0);
    const rawR = new Array(NUM_PEAKS).fill(0);

    const BATCH = 40;
    for (let start = 0; start < NUM_PEAKS; start += BATCH) {
        if (signal?.aborted) return null;
        const end = Math.min(NUM_PEAKS, start + BATCH);
        const reads = [];
        for (let i = start; i < end; i++) {
            const frameStart = Math.min(totalFrames - 1, Math.floor((i / NUM_PEAKS) * totalFrames));
            const byteStart = dataOffset + frameStart * blockAlign;
            const byteEnd = Math.min(dataOffset + dataSize, byteStart + sampleBytes);
            reads.push(
                file.slice(byteStart, byteEnd).arrayBuffer().then((buf) => {
                    const { maxL, maxR } = sampleAbsFromBytes(new Uint8Array(buf), bitsPerSample, channels);
                    rawL[i] = maxL;
                    rawR[i] = maxR;
                })
            );
        }
        await Promise.all(reads);
    }

    return {
        peaks: normalizePeaks(rawL),
        peaksR: normalizePeaks(rawR),
    };
};

const fetchAudioUrl = async (url, init = {}) => {
    const sameOriginApi = isTrustedTransferBackendRequestUrl(url);
    const res = await fetch(url, {
        mode: 'cors',
        credentials: sameOriginApi ? 'include' : 'omit',
        ...init,
    });
    if (sameOriginApi && (res.status === 401 || res.status === 403)) {
        const kind = await classifyTransferAccessHttpResponse(res);
        throw new TransferAccessError('Transfer access required', kind);
    }
    return res;
};

/**
 * WAV peaks from a remote URL.
 * Prefers a single full fetch + PCM parse (no decodeAudioData) for files under 200MB.
 * Falls back to HTTP Range sampling when the server supports 206 responses.
 */
export const extractPeaksFromWavUrl = async (url, signal, knownSize = 0) => {
    if (!url) return null;

    const MAX_FULL_FETCH = 200 * 1024 * 1024;

    // Single full fetch is simpler/faster than hundreds of Range round-trips
    if (!knownSize || knownSize <= MAX_FULL_FETCH) {
        try {
            const res = await fetchAudioUrl(url, { signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const buf = await res.arrayBuffer();
            if (signal?.aborted) return null;
            const fromBuf = extractPeaksFromWavBuffer(buf);
            if (fromBuf) return fromBuf;
        } catch (e) {
            if (e?.name === 'AbortError') return null;
            console.warn('[extractPeaksFromWavUrl] full fetch failed, trying Range:', e?.message || e);
        }
    }

    const fetchRange = async (start, end) => {
        const res = await fetchAudioUrl(url, {
            headers: { Range: `bytes=${start}-${end}` },
            signal,
        });
        if (res.status === 200) {
            // Server ignored Range — use whole body once, do not issue more ranges
            const buf = await res.arrayBuffer();
            return { full: true, buf };
        }
        if (!res.ok && res.status !== 206) throw new Error(`Range fetch failed: ${res.status}`);
        return { full: false, buf: await res.arrayBuffer() };
    };

    const headerResult = await fetchRange(0, 65535);
    if (signal?.aborted) return null;
    if (headerResult.full) {
        return extractPeaksFromWavBuffer(headerResult.buf);
    }

    const info = parseWavInfo(headerResult.buf);
    if (!info) return null;

    const { channels, bitsPerSample, blockAlign, dataOffset, dataSize } = info;
    const totalFrames = Math.floor(dataSize / blockAlign) || 1;
    const framesPerPeak = Math.max(1, Math.floor(totalFrames / NUM_PEAKS));
    const sampleFrames = Math.min(256, framesPerPeak);
    const sampleBytes = sampleFrames * blockAlign;

    const rawL = new Array(NUM_PEAKS).fill(0);
    const rawR = new Array(NUM_PEAKS).fill(0);

    const BATCH = 20;
    for (let start = 0; start < NUM_PEAKS; start += BATCH) {
        if (signal?.aborted) return null;
        const end = Math.min(NUM_PEAKS, start + BATCH);
        const results = await Promise.all(
            Array.from({ length: end - start }, (_, idx) => {
                const i = start + idx;
                const frameStart = Math.min(totalFrames - 1, Math.floor((i / NUM_PEAKS) * totalFrames));
                const byteStart = dataOffset + frameStart * blockAlign;
                const byteEnd = Math.min(dataOffset + dataSize, byteStart + sampleBytes) - 1;
                return fetchRange(byteStart, byteEnd).then((result) => ({ i, result }));
            })
        );
        for (const { i, result } of results) {
            if (result.full) return extractPeaksFromWavBuffer(result.buf);
            const { maxL, maxR } = sampleAbsFromBytes(new Uint8Array(result.buf), bitsPerSample, channels);
            rawL[i] = maxL;
            rawR[i] = maxR;
        }
    }

    return {
        peaks: normalizePeaks(rawL),
        peaksR: normalizePeaks(rawR),
    };
};

/** Classic Web Audio decode path — fine for smaller / compressed files */
export const extractPeaksViaDecode = async (arrayBuffer, signal) => {
    if (signal?.aborted) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    try {
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
        if (signal?.aborted) return null;

        const getPeaks = (channel) => {
            const data = audioBuffer.getChannelData(channel);
            const step = Math.floor(data.length / NUM_PEAKS) || 1;
            const amp = new Array(NUM_PEAKS);
            for (let i = 0; i < NUM_PEAKS; i++) {
                let max = 0;
                const start = i * step;
                const end = Math.min(data.length, start + step);
                for (let j = start; j < end; j++) {
                    const val = Math.abs(data[j]);
                    if (val > max) max = val;
                }
                amp[i] = max;
            }
            return normalizePeaks(amp);
        };

        const peaks = getPeaks(0);
        const peaksR = audioBuffer.numberOfChannels > 1 ? getPeaks(1) : peaks;
        return { peaks, peaksR };
    } finally {
        try { await ctx.close(); } catch (_) { /* noop */ }
    }
};

const MAX_DECODE_BYTES = 24 * 1024 * 1024;

/**
 * Unified entry: extract real peaks from a local File and/or remote URL.
 * Never returns a fake/synthetic waveform.
 */
export const extractAudioPeaks = async ({
    file,
    url,
    size,
    name,
    type,
    signal,
} = {}) => {
    const fileSize = size || file?.size || 0;
    const fileName = name || file?.name || url || '';
    const fileType = type || file?.type || '';
    const treatAsWav = isWavName(fileName) || isWavType(fileType);

    try {
        if (treatAsWav && file) {
            const wavPeaks = await extractPeaksFromWavFile(file, signal);
            if (wavPeaks) return wavPeaks;
        }

        if (treatAsWav && url) {
            const wavPeaks = await extractPeaksFromWavUrl(url, signal, fileSize);
            if (wavPeaks) return wavPeaks;
        }

        // Non-WAV or WAV parse failed: decode only when reasonably small
        if (fileSize > 0 && fileSize > MAX_DECODE_BYTES) {
            return null;
        }

        if (file) {
            const buf = await file.arrayBuffer();
            if (signal?.aborted) return null;
            if (treatAsWav) {
                const fromBuf = extractPeaksFromWavBuffer(buf);
                if (fromBuf) return fromBuf;
            }
            return extractPeaksViaDecode(buf, signal);
        }

        if (url) {
            // HEAD to check size when unknown
            if (!fileSize) {
                try {
                    const head = await fetchAudioUrl(url, { method: 'HEAD', signal });
                    const cl = parseInt(head.headers.get('Content-Length') || '0', 10);
                    if (cl > MAX_DECODE_BYTES) return null;
                } catch (e) {
                    if (e?.name === 'AbortError') return null;
                }
            }
            const res = await fetchAudioUrl(url, { signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const buf = await res.arrayBuffer();
            if (signal?.aborted) return null;
            if (treatAsWav) {
                const fromBuf = extractPeaksFromWavBuffer(buf);
                if (fromBuf) return fromBuf;
            }
            return extractPeaksViaDecode(buf, signal);
        }
    } catch (e) {
        if (e?.name === 'AbortError') return null;
        console.warn('[extractAudioPeaks]', e?.message || e);
        return null;
    }

    return null;
};
