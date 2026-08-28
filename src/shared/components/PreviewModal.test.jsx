import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test-utils';
import { PreviewModal } from './PreviewModal';

// Mock dependencies that might cause issues in a JSDOM environment
vi.mock('./VideoPlayer', () => ({
  default: () => <div data-testid="mock-video-player">Video Player</div>
}));

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe('PreviewModal Component', () => {
  beforeAll(() => {
    // Mock matchMedia
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(), // Deprecated
        removeListener: vi.fn(), // Deprecated
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it('renders successfully without crashing when closed', () => {
    renderWithProviders(
      <PreviewModal 
        isOpen={false}
        onClose={vi.fn()}
        files={[]}
        transferId="test-transfer"
      />
    );
    // Modal shouldn't be in the document when closed
    expect(screen.queryByText('Download')).not.toBeInTheDocument();
  });

  it('renders successfully and displays files when open', () => {
    renderWithProviders(
      <PreviewModal 
        isOpen={true}
        onClose={vi.fn()}
        files={[{ id: 1, name: 'test.jpg', type: 'image/jpeg' }]}
        transferId="test-transfer"
      />
    );
    
    // Check for standard modal elements
    expect(screen.getAllByText('test.jpg').length).toBeGreaterThan(0);
  });
});
