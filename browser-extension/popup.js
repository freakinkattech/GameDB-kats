const GAME_DB_URL = "https://app.lizardbyte.dev/GameDB";
const form = document.getElementById("search-form");
const searchInput = document.getElementById("search-term");
const statusMessage = document.getElementById("status");
const resultsList = document.getElementById("results");

function getGameBucket(searchTerm) {
    const bucket = [...searchTerm]
        .slice(0, 2)
        .filter(character => /[\p{L}\p{N}]/u.test(character))
        .join("")
        .toLowerCase();
    return /^[\da-z]+$/.test(bucket) ? bucket : "@";
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    const searchTerm = searchInput.value.trim();
    resultsList.replaceChildren();

    if (!searchTerm) {
        statusMessage.textContent = "Enter a game title to search.";
        return;
    }

    const bucket = getGameBucket(searchTerm);
    statusMessage.textContent = "Searching the live GameDB catalog…";

    try {
        const response = await fetch(`${GAME_DB_URL}/buckets/${encodeURIComponent(bucket)}.json`);
        if (!response.ok) {
            throw new Error("The catalog could not be reached.");
        }

        const bucketData = await response.json();
        const matches = Object.entries(bucketData)
            .filter(([, game]) => game.name.toLowerCase().includes(searchTerm.toLowerCase()))
            .sort(([, first], [, second]) => first.name.localeCompare(second.name));

        if (matches.length === 0) {
            statusMessage.textContent = `No games found matching "${searchTerm}".`;
            return;
        }

        matches.slice(0, 30).forEach(([id, game]) => {
            const item = document.createElement("li");
            const link = document.createElement("a");
            link.href = `${GAME_DB_URL}/browse/games/?id=${encodeURIComponent(id)}`;
            link.target = "_blank";
            link.rel = "noopener";
            link.textContent = game.name;
            item.appendChild(link);
            resultsList.appendChild(item);
        });

        statusMessage.textContent = matches.length > 30
            ? `Showing 30 of ${matches.length} matches.`
            : `${matches.length} ${matches.length === 1 ? "match" : "matches"} found.`;
    } catch (error) {
        statusMessage.textContent = error instanceof Error
            ? `Search failed: ${error.message}`
            : "Search failed. Please try again.";
    }
});
