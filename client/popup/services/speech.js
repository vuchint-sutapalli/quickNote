// popup/services/speech.js

export function setupSpeechRecognition(onResult, onStart, onEnd, onError) {
	if ("SpeechRecognition" in window || "webkitSpeechRecognition" in window) {
		const SpeechRecognition =
			window.SpeechRecognition || window.webkitSpeechRecognition;
		const recognition = new SpeechRecognition();
		recognition.continuous = false;
		recognition.lang = "en-US";
		recognition.interimResults = false;

		recognition.onstart = onStart;
		recognition.onresult = (event) => onResult(event.results[0][0].transcript);
		recognition.onend = onEnd;
		recognition.onerror = onError;

		return recognition;
	} else {
		console.warn("Speech recognition not supported in this browser.");
		return null;
	}
}

export async function requestMicrophonePermission() {
	try {
		// First, try a quiet request. If permission is already granted, this will succeed.
		// If it's 'prompt', it will fail in the popup context, which we'll catch.
		const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		// If we get here, permission is already granted. Stop the track and return.
		stream.getTracks().forEach((track) => track.stop());
		return true;
	} catch (error) {
		// This error is expected if the user hasn't granted permission yet in the popup.
		if (error.name === "NotAllowedError" || error.name === "NotFoundError") {
			// Open a dedicated tab to request permission from the user.
			await new Promise((resolve, reject) => {
				chrome.tabs.create({
					url: chrome.runtime.getURL("permissions/permissions.html"),
					active: true,
				});

				// Listen for the response from our permissions tab.
				const messageListener = (message) => {
					if (message.type === "permission-granted") {
						chrome.runtime.onMessage.removeListener(messageListener);
						resolve();
					} else if (message.type === "permission-denied") {
						chrome.runtime.onMessage.removeListener(messageListener);
						reject(new Error("Permission denied by user."));
					}
				};
				chrome.runtime.onMessage.addListener(messageListener);
			});
			// If the promise above resolves, it means permission was granted.
			return true;
		}
		// Re-throw other unexpected errors.
		throw error; // e.g., if the user has no microphone.
	}
}
