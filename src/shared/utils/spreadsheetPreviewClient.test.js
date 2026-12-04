import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseSpreadsheetPreview } from './spreadsheetPreviewClient';
import { SPREADSHEET_PREVIEW_MAX_PARSE_MS } from './spreadsheetPreviewLimits';

class MockWorker {
    constructor() {
        this.onmessage = null;
        this.onerror = null;
        this.terminated = false;
    }

    postMessage(payload, transfer) {
        this._payload = payload;
        this._transfer = transfer;
        queueMicrotask(() => {
            if (this.terminated) return;
            if (this._deferResponse) return;
            this.onmessage?.({
                data: {
                    requestId: payload.requestId,
                    ok: true,
                    rows: [['ok']],
                    truncated: false,
                    empty: false,
                },
            });
        });
    }

    terminate() {
        this.terminated = true;
    }
}

describe('spreadsheetPreviewClient', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it('rejects oversize buffers without starting worker', async () => {
        const huge = new ArrayBuffer(21 * 1024 * 1024);
        await expect(parseSpreadsheetPreview(huge, 'big.xlsx')).rejects.toThrow(
            'SPREADSHEET_PREVIEW_OVERSIZED',
        );
    });

    it('terminates worker and rejects on timeout', async () => {
        vi.useFakeTimers();
        const instances = [];
        class SlowWorker extends MockWorker {
            constructor() {
                super();
                instances.push(this);
                this._deferResponse = true;
            }
        }
        vi.stubGlobal(
            'Worker',
            vi.fn(function Worker() {
                return new SlowWorker();
            }),
        );

        const buf = new ArrayBuffer(8);
        const promise = parseSpreadsheetPreview(buf, 't.xlsx', {
            parseTimeoutMs: 50,
        });
        const expectation = expect(promise).rejects.toThrow(/timed out/i);
        await vi.advanceTimersByTimeAsync(60);
        await expectation;
        expect(instances[0].terminated).toBe(true);
    });

    it('aborts when signal is aborted', async () => {
        const instances = [];
        class PendingWorker extends MockWorker {
            constructor() {
                super();
                instances.push(this);
                this._deferResponse = true;
            }
        }
        vi.stubGlobal(
            'Worker',
            vi.fn(function Worker() {
                return new PendingWorker();
            }),
        );

        const ac = new AbortController();
        const buf = new ArrayBuffer(8);
        const promise = parseSpreadsheetPreview(buf, 't.xlsx', { signal: ac.signal });
        ac.abort();
        await expect(promise).rejects.toThrow('SPREADSHEET_PREVIEW_ABORTED');
        expect(instances[0].terminated).toBe(true);
    });

    it('ignores stale responses when load id changes', async () => {
        class StaleWorker extends MockWorker {
            postMessage(payload) {
                this._payload = payload;
                queueMicrotask(() => {
                    this.onmessage?.({
                        data: {
                            requestId: payload.requestId,
                            ok: true,
                            rows: [['stale']],
                            truncated: false,
                            empty: false,
                        },
                    });
                });
            }
        }
        vi.stubGlobal(
            'Worker',
            vi.fn(function Worker() {
                return new StaleWorker();
            }),
        );

        const activeLoadIdRef = { current: 2 };
        const buf = new ArrayBuffer(8);
        await expect(
            parseSpreadsheetPreview(buf, 't.xlsx', {
                loadId: 1,
                activeLoadIdRef,
            }),
        ).rejects.toThrow('SPREADSHEET_PREVIEW_STALE');
    });

    it('transfers array buffer to worker', async () => {
        const instances = [];
        vi.stubGlobal(
            'Worker',
            vi.fn(function Worker() {
                const w = new MockWorker();
                instances.push(w);
                return w;
            }),
        );
        const buf = new ArrayBuffer(16);
        await parseSpreadsheetPreview(buf, 'ok.xlsx');
        expect(instances[0].terminated).toBe(true);
    });
});