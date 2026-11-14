import { describe, expect, it } from 'vite-plus/test';
import { maintenanceResponse } from '../maintenance-response.js';

describe('maintenance responses', () => {
	it.each(['GET', 'HEAD'])('redirects %s page requests to maintenance', (method) => {
		const response = maintenanceResponse('/courses', method);
		expect(response.status).toBe(307);
		expect(response.headers.get('location')).toBe('/maintenance');
		expect(response.headers.get('cache-control')).toBe('no-store');
	});

	it.each([
		['/api/behavior/events', 'POST'],
		['/api/products', 'GET'],
		['/api', 'HEAD'],
		['/checkout', 'POST']
	])('returns 503 without redirecting %s %s', (path, method) => {
		const response = maintenanceResponse(path, method);
		expect(response.status).toBe(503);
		expect(response.headers.get('location')).toBeNull();
		expect(response.headers.get('cache-control')).toBe('no-store');
	});
});
