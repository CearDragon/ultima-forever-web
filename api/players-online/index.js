module.exports = async function (context) {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const response = await fetch('http://134.33.230.12:8080/who', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Game server returned ${response.status}`);
    const data = await response.json();
    if (!Number.isSafeInteger(data.online) || data.online < 0) {
      throw new Error('Game server returned an invalid player count');
    }
    context.res = { status: 200, headers, body: { online: data.online } };
  } catch (error) {
    context.log.error('Unable to retrieve player count:', error);
    context.res = { status: 502, headers, body: { error: 'Player count unavailable' } };
  }
};
