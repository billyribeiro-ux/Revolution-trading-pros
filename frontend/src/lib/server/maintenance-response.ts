/** Return a maintenance response without redirecting API calls or mutations. */
export function maintenanceResponse(pathname: string, method: string): Response {
	const headers = { 'Cache-Control': 'no-store' };
	if (
		(method === 'GET' || method === 'HEAD') &&
		pathname !== '/api' &&
		!pathname.startsWith('/api/')
	) {
		return new Response(null, {
			status: 307,
			headers: { ...headers, Location: '/maintenance' }
		});
	}

	return new Response(null, { status: 503, headers });
}
