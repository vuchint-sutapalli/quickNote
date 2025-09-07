// popup/services/auth.js

let clerk = null;

// This function initializes Clerk and handles the UI changes based on auth state.
export async function initializeClerk(onAuthStateChange) {
	// The Clerk script is loaded in popup.html and initializes a singleton on window.Clerk
	clerk = window.Clerk;
	if (!clerk) {
		console.error("Clerk.js not loaded or initialized.");
		return;
	}
	await clerk.load();

	// Listen for changes in authentication state
	clerk.addListener(({ user }) => {
		onAuthStateChange(user);
	});

	// Initial check
	onAuthStateChange(clerk.user);

	return clerk;
}

export async function getToken() {
	if (!clerk || !clerk.session) {
		return null;
	}
	return await clerk.session.getToken();
}

export function signIn() {
	if (clerk) clerk.openSignIn();
}

export async function signOut() {
	if (clerk) await clerk.signOut();
}
