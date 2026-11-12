import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    isHlsSource,
    isProgressiveMovSource,
    getProgressiveMovPlaybackBlockReason,
    canBrowserPlayMovProgressive,
    MOV_UNSUPPORTED_ERROR,
} from './videoPlaybackSupport';

describe('videoPlaybackSupport', () => {
    it('detects HLS URLs', () => {
        expect(isHlsSource('https://api.example.com/stream/x?key=foo%2Fmaster.m3u8')).toBe(true);
        expect(isHlsSource('https://cdn.example.com/video/playlist.m3u8')).toBe(true);
        expect(isHlsSource('https://api.example.com/stream/x?key=clip.mov')).toBe(false);
    });

    it('detects progressive MOV from title or stream key', () => {
        expect(isProgressiveMovSource('https://api.example.com/stream/x?key=a%2Fb.MOV', 'clip.mov')).toBe(true);
        expect(isProgressiveMovSource('https://api.example.com/stream/x?key=a%2Fb.MOV', 'clip.mp4')).toBe(true);
        expect(isProgressiveMovSource('https://api.example.com/stream/x?key=master.m3u8', 'clip.mov')).toBe(false);
    });

    describe('MOV browser gate', () => {
        let canPlayType;

        beforeEach(() => {
            canPlayType = vi.fn(() => '');
            const createElement = document.createElement.bind(document);
            vi.spyOn(document, 'createElement').mockImplementation((tag) => {
                if (tag === 'video') return { canPlayType };
                return createElement(tag);
            });
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it('blocks when quicktime is not advertised', () => {
            canPlayType.mockReturnValue('');
            expect(canBrowserPlayMovProgressive()).toBe(false);
            expect(
                getProgressiveMovPlaybackBlockReason('https://x/stream?key=file.mov', 'file.mov')
            ).toBe(MOV_UNSUPPORTED_ERROR);
        });

        it('allows attempt when browser reports maybe/probably', () => {
            canPlayType.mockReturnValue('maybe');
            expect(canBrowserPlayMovProgressive()).toBe(true);
            expect(
                getProgressiveMovPlaybackBlockReason('https://x/stream?key=file.mov', 'file.mov')
            ).toBeNull();
        });
    });
});
