/**
 * @jest-environment jsdom
 */

import {
    describe,
    test,
    expect,
    jest,
    beforeEach,
    afterEach,
} from '@jest/globals';

document.body.innerHTML = `
    <form id="search-form">
        <input id="search-term">
    </form>
    <p id="status"></p>
    <ul id="results"></ul>
`;

require('../browser-extension/popup.js');

describe('GameDB browser extension popup', () => {
    beforeEach(() => {
        document.getElementById('search-term').value = '';
        document.getElementById('status').textContent = '';
        document.getElementById('results').replaceChildren();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('searches live data and links results to their GameDB details', async () => {
        globalThis.fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({ '42': { name: '7 Days' } }),
        });
        document.getElementById('search-term').value = '7 Days';

        document.getElementById('search-form').dispatchEvent(
            new Event('submit', { bubbles: true, cancelable: true })
        );
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(globalThis.fetch).toHaveBeenCalledWith(
            'https://app.lizardbyte.dev/GameDB/buckets/7.json'
        );
        expect(document.querySelector('#results a').href).toBe(
            'https://app.lizardbyte.dev/GameDB/browse/games/?id=42'
        );
    });

    test('shows a useful error when live data cannot be reached', async () => {
        globalThis.fetch = jest.fn().mockResolvedValue({ ok: false });
        document.getElementById('search-term').value = 'Halo';

        document.getElementById('search-form').dispatchEvent(
            new Event('submit', { bubbles: true, cancelable: true })
        );
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(document.getElementById('status').textContent).toContain(
            'The catalog could not be reached.'
        );
    });
});
