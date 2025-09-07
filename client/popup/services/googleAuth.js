// services/googleAuth.js

/**
 * Gets an OAuth2 token for the user.
 * @param {boolean} interactive - If true, will prompt the user to sign in.
 * @returns {Promise<string|null>} The auth token, or null if an error occurred.
 */
function getAuthToken(interactive) {
	return new Promise((resolve, reject) => {
		chrome.identity.getAuthToken({ interactive }, (token) => {
			if (chrome.runtime.lastError) {
				// This can happen if the user denies the permission prompt.
				console.warn("getAuthToken failed:", chrome.runtime.lastError.message);
				reject(chrome.runtime.lastError);
				return;
			}
			resolve(token);
		});
	});
}

/**
 * Fetches user info from Google using the token.
 * @param {string} token - The OAuth2 token.
 * @returns {Promise<object|null>} User profile information.
 */
export async function getUserInfo(token) {
	if (!token) return null;
	try {
		const response = await fetch(
			"https://www.googleapis.com/oauth2/v3/userinfo",
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		);
		if (!response.ok) {
			console.error("Failed to fetch user info:", response.statusText);
			// The token might be expired, let's remove it from the cache
			chrome.identity.removeCachedAuthToken({ token }, () => {});
			return null;
		}
		return await response.json();
	} catch (error) {
		console.error("Error fetching user info:", error);
		return null;
	}
}

/**
 * Signs the user in, gets a token, and fetches their profile.
 * @returns {Promise<{user: object, token: string}|null>}
 */
export async function signIn() {
	try {
		const token = await getAuthToken(true);
		if (!token) return null;
		const user = await getUserInfo(token);
		return { user, token };
	} catch (error) {
		return null;
	}
}

/**
 * Signs the user out by removing the cached token.
 * @param {string} token - The token to revoke.
 * @returns {Promise<void>}
 */
export function signOut(token) {
	return new Promise((resolve) => {
		if (!token) {
			resolve();
			return;
		}
		// This removes the token from the cache. The user will be prompted to sign in again next time.
		chrome.identity.removeCachedAuthToken({ token }, () => {
			console.log("Token revoked and removed from cache.");
			resolve();
		});
	});
}

/**
 * A utility to get the current token without an interactive prompt.
 * Useful for API calls when the user is already signed in.
 * @returns {Promise<string|null>}
 */
export async function getToken() {
	try {
		return await getAuthToken(false);
	} catch (error) {
		return null;
	}
}
