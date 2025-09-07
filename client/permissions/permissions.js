// permissions.js
(async () => {
	try {
		// This call will trigger the browser's permission prompt in a stable context.
		const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

		// We don't need the stream, just the permission. Stop the tracks immediately.
		stream.getTracks().forEach((track) => track.stop());

		// Send a message back to the extension to confirm permission was granted.
		chrome.runtime.sendMessage({ type: "permission-granted" });
	} catch (err) {
		// The user likely clicked "Block".
		console.error("Error requesting microphone permission:", err);
		chrome.runtime.sendMessage({ type: "permission-denied" });
	} finally {
		// Close this permissions tab, whether it succeeded or failed.
		window.close();
	}
})();
