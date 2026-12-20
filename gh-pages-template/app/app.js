const gameDbBaseUrl = document.body.dataset.baseUrl.replace(/\/+$/, "");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-term");
const statusElement = document.getElementById("status");
const resultsList = document.getElementById("results");

function getGameBucket(searchTerm) {
    const bucket = [...searchTerm]
        .slice(0, 2)
        .filter(character => /[\p{L}\p{N}]/u.test(character))
        .join("")
        .toLowerCase();
    return /^[\da-z]+$/.test(bucket) ? bucket : "@";
}

async function searchGames(searchTerm) {
    const bucket = getGameBucket(searchTerm);
    const response = await fetch(`${gameDbBaseUrl}/buckets/${encodeURIComponent(bucket)}.json`);
    if (!response.ok) {
        throw new Error("The catalog could not be reached.");
    }

    const bucketData = await response.json();
    return Object.entries(bucketData)
        .filter(([, game]) => game.name.toLowerCase().includes(searchTerm.toLowerCase()))
        .sort(([, first], [, second]) => first.name.localeCompare(second.name));
}

function renderResults(matches) {
    resultsList.replaceChildren();
    matches.slice(0, 60).forEach(([id, game]) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = `${gameDbBaseUrl}/browse/games/?id=${encodeURIComponent(id)}`;
        link.textContent = game.name;
        item.appendChild(link);
        resultsList.appendChild(item);
    });
}

async function runSearch(searchTerm) {
    resultsList.replaceChildren();
    if (!searchTerm) {
        statusElement.textContent = "Enter a game title to search.";
        return;
    }

    statusElement.textContent = "Searching the live GameDB catalog…";
    try {
        const matches = await searchGames(searchTerm);
        renderResults(matches);
        if (matches.length === 0) {
            statusElement.textContent = `No games found matching "${searchTerm}".`;
        } else if (matches.length > 60) {
            statusElement.textContent = `Showing 60 of ${matches.length} matches. Try a more specific title.`;
        } else {
            statusElement.textContent = `${matches.length} ${matches.length === 1 ? "match" : "matches"} found.`;
        }
    } catch (error) {
        statusElement.textContent = error instanceof Error
            ? `Search failed: ${error.message}`
            : "Search failed. Please try again.";
    }
}

searchForm.addEventListener("submit", event => {
    event.preventDefault();
    runSearch(searchInput.value.trim());
});

const initialSearch = new URLSearchParams(globalThis.location.search).get("q");
if (initialSearch) {
    searchInput.value = initialSearch;
    runSearch(initialSearch.trim());
}

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register(`${gameDbBaseUrl}/app/service-worker.js`).catch(error => {
        console.error("Could not register the GameDB offline app shell.", error);
    });
}

if (typeof module !== "undefined") {
    module.exports = { getGameBucket, searchGames, renderResults, runSearch };
}
