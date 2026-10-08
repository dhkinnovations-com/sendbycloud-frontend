import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './App';

//Basic test to ensure Vitest + JSDOM works.
describe('Basic DOM Test', () => {
    it('should have a working jsdom environment', () => {
        const div = document.createElement('div');
        div.textContent = 'Hello Vitest';
        document.body.appendChild(div);
        
        expect(screen.getByText('Hello Vitest')).toBeInTheDocument();
    });
});
