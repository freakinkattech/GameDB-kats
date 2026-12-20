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

document.body.dataset.baseUrl = 'https://app.lizardbyte.dev/GameDB';
document.body.innerHTML += `
    <main>
        <form id="search-form"></form>
        <input id="search-term" />
        <p id="status"></p>
        <ul id="results"></ul>
    </main>
`;

const { getGameBucket, searchGames, renderResults, runSearch } = require('../gh-pages-template/app/app.js');

describe('standalone GameDB app', () => {
    beforeEach(() => {
        document.getElementById('results').replaceChildren();
        document.getElementById('status').textContent = '';
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('uses the database bucket rules for titles with leading punctuation or spaces', () => {
        expect(getGameBucket('7 Days')).toBe('7');
        expect(getGameBucket('!Halo')).toBe('h');
        expect(getGameBucket('éclair')).toBe('@');
    });

    test('searches the live API bucket and filters matches without case sensitivity', async () => {
        globalThis.fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                '1': { name: 'Halo' },
                '2': { name: 'Halo 2' },
                '3': { name: 'Mario' },
            }),
        });

        await expect(searchGames('halo')).resolves.toEqual([
            ['1', { name: 'Halo' }],
            ['2', { name: 'Halo 2' }],
        ]);
        expect(globalThis.fetch).toHaveBeenCalledWith(
            'https://app.lizardbyte.dev/GameDB/buckets/ha.json'
        );
    });

    test('reports catalog HTTP errors', async () => {
        globalThis.fetch = jest.fn().mockResolvedValue({ ok: false });

        await expect(searchGames('zelda')).rejects.toThrow('The catalog could not be reached.');
    });

    test('renders result names as text and links to the live detail page', () => {
        renderResults([['42', { name: '<Game>' }]]);

        const link = document.querySelector('#results a');
        expect(link.textContent).toBe('<Game>');
        expect(link.href).toBe('https://app.lizardbyte.dev/GameDB/browse/games/?id=42');
    });

    test('shows empty search guidance without making a request', async () => {
        globalThis.fetch = jest.fn();

        await runSearch('');

        expect(document.getElementById('status').textContent).toBe('Enter a game title to search.');
        expect(globalThis.fetch).not.toHaveBeenCalled();
    });
});
