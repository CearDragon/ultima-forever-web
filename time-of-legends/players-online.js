const playersOnline = document.getElementById('players-online');

async function updatePlayersOnline() {
    try {
        const response = await fetch('/api/players-online', {
            cache: 'no-store',
            signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error(`Player count request failed: ${response.status}`);
        const data = await response.json();
        if (!Number.isSafeInteger(data.online) || data.online < 0) {
            throw new Error('Invalid player count');
        }
        playersOnline.textContent = data.online.toLocaleString();
    } catch (error) {
        console.error('Unable to update player count:', error);
        playersOnline.textContent = 'Unavailable';
    } finally {
        setTimeout(updatePlayersOnline, 60000);
    }
}

updatePlayersOnline();
