import { browser } from '$app/environment';

const DEMO_STORAGE_KEY = 'hs-demo';

export function isDemoMode(): boolean {
	if (import.meta.env.VITE_DEMO === '1' || import.meta.env.VITE_DEMO === 'true') {
		return true;
	}

	if (!browser) {
		return false;
	}

	try {
		const params = new URLSearchParams(window.location.search);
		if (params.get('demo') === '1' || params.get('demo') === 'true') {
			window.sessionStorage.setItem(DEMO_STORAGE_KEY, '1');
			return true;
		}

		if (window.sessionStorage.getItem(DEMO_STORAGE_KEY) === '1') {
			return true;
		}
	} catch {
		return false;
	}

	return false;
}
