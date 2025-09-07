// background/background.js

// Create context menu on startup and on install.
chrome.runtime.onStartup.addListener(createContextMenu);
chrome.runtime.onInstalled.addListener(createContextMenu);

function createContextMenu() {
	// In an event-driven background script, we can't rely on in-memory variables
	// to track whether the menu exists. The best practice is to remove any
	// existing menus and recreate them on startup.
	chrome.contextMenus.removeAll(() => {
		chrome.contextMenus.create({
			id: "save-as-note",
			title: "Draft as QuickNote",
			contexts: ["selection"],
		});
	});
}

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
	if (info.menuItemId === "save-as-note" && info.selectionText) {
		const note = {
			title:
				info.selectionText.substring(0, 30) +
				(info.selectionText.length > 30 ? "..." : ""),
			content: info.selectionText,
			tags: [],
			sourceUrl: tab.url,
		};

		// Save the pending note to local storage for the popup to pick up
		await chrome.storage.local.set({ pendingNote: note });

		// Update the badge to notify the user to open the popup
		chrome.action.setBadgeText({ text: "...", tabId: tab.id });
		chrome.action.setBadgeBackgroundColor({ color: "#007bff", tabId: tab.id });
		setTimeout(() => {
			chrome.action.setBadgeText({ text: "", tabId: tab.id });
		}, 5000); // Keep the badge for 5 seconds
	}
});
