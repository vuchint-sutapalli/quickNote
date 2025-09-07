// popup/popup.js

import { NoteManager } from "./components/noteManager.js";
import { setupEventListeners } from "./components/eventListeners.js"; // You'd create this file
import { getLastNoteFromServer } from "./services/api.js";
import * as googleAuth from "./services/googleAuth.js";

import {
	setupSpeechRecognition,
	requestMicrophonePermission,
} from "./services/speech.js";
import { showToast } from "./components/uiHelpers.js";

const ICONS = {
	sun: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.106a.75.75 0 010 1.06l-1.591 1.59a.75.75 0 11-1.06-1.06l1.59-1.59a.75.75 0 011.06 0zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.894 17.894a.75.75 0 01-1.06 0l-1.59-1.591a.75.75 0 111.06-1.06l1.59 1.59a.75.75 0 010 1.06zM12 21a.75.75 0 01-.75-.75v-2.25a.75.75 0 011.5 0V20.25a.75.75 0 01-.75.75zM5.106 17.894a.75.75 0 010-1.06l1.59-1.59a.75.75 0 111.06 1.06l-1.59 1.59a.75.75 0 01-1.06 0zM3 12a.75.75 0 01.75-.75h2.25a.75.75 0 010 1.5H3.75A.75.75 0 013 12zM6.106 6.106a.75.75 0 011.06 0l1.591 1.59a.75.75 0 01-1.06 1.06l-1.59-1.591a.75.75 0 010-1.06z"></path></svg>`,
	moon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 004.463-.948a.75.75 0 01.819.162l.324.324a.75.75 0 01-.02.106a11.25 11.25 0 01-5.482 5.482.75.75 0 01-1.06-.02l-.324-.324a.75.75 0 01.162-.819A8.97 8.97 0 0015 15a9 9 0 00-9-9 8.97 8.97 0 00-.948 4.463a.75.75 0 01-.819.162l-.324-.324a.75.75 0 01.02-1.06A11.25 11.25 0 019.528 1.718z" clip-rule="evenodd"></path></svg>`,
};

// const easyMDE = new EasyMDE();
window.easyMDE = new EasyMDE({
	element: document.getElementById("noteContent"),
	spellChecker: false,
	placeholder: "Type or format your note...",
	status: false,
	toolbar: ["bold", "italic", "code", "unordered-list", "preview"],
});

class QuickNoteX {
	constructor() {
		this.noteManager = new NoteManager(this);
		this.user = null;
		this.isRecording = false;
		this.recognition = setupSpeechRecognition(
			this.handleRecognitionResult.bind(this),
			this.handleRecognitionStart.bind(this),
			this.handleRecognitionEnd.bind(this),
			this.handleRecognitionError.bind(this)
		);

		this.init();
	}

	async init() {
		this.loadTheme();
		setupEventListeners(this);

		window.easyMDE.codemirror.on("change", () => {
			this.noteManager.currentNote.content = window.easyMDE.value();
			this.noteManager.updatePreview();
		});

		// Check if we're already signed in on launch
		const token = await googleAuth.getToken();
		console.log(`Token on init: ${token}`);

		if (token) {
			const user = await googleAuth.getUserInfo(token);
			if (user) {
				this.updateUIBasedOnAuth(user);
				this.loadNotesForUser();
			} else {
				// Token might be stale/invalid
				this.updateUIBasedOnAuth(null);
			}
		} else {
			this.updateUIBasedOnAuth(null);
		}
	}

	async loadNotesForUser() {
		const pendingNoteHandled = await this.noteManager.loadPendingNote();
		if (!pendingNoteHandled) {
			await this.noteManager.loadLastSavedNote();
		}
	}

	updateUIBasedOnAuth(user) {
		const userProfile = document.getElementById("user-profile");
		const signInBtn = document.getElementById("signInBtn");
		const mainContent = document.querySelector(".main-content");

		if (user) {
			this.user = user;
			userProfile.classList.remove("hidden");
			signInBtn.classList.add("hidden");
			mainContent.classList.remove("hidden");
			document.getElementById("user-avatar").src = user.picture;
			document.getElementById("user-avatar").title = user.email;
		} else {
			this.user = null;
			userProfile.classList.add("hidden");
			signInBtn.classList.remove("hidden");
			mainContent.classList.add("hidden");
		}
	}

	async handleSignIn() {
		const authResult = await googleAuth.signIn();
		if (authResult) {
			this.updateUIBasedOnAuth(authResult.user);
			this.loadNotesForUser();
			showToast(`Signed in as ${authResult.user.name}`, "success");
		} else {
			showToast(
				"Sign-in failed. Google permission is required to continue.",
				"error"
			);
		}
	}

	async handleSignOut() {
		const token = await googleAuth.getToken();
		if (token) {
			await googleAuth.signOut(token);
		}
		this.updateUIBasedOnAuth(null);
		this.noteManager.clearForm();
		this.noteManager.clearLastSavedNote();
		showToast("Signed out", "info");
	}

	async loadTheme() {
		const result = await chrome.storage.local.get(["darkMode"]);
		const isDark = result.darkMode || false;
		document.documentElement.setAttribute(
			"data-theme",
			isDark ? "dark" : "light"
		);
		document.getElementById("themeToggle").innerHTML = isDark
			? ICONS.sun
			: ICONS.moon;
	}
	toggleTheme() {
		const htmlElement = document.documentElement;
		const isDark = htmlElement.getAttribute("data-theme") === "dark";
		htmlElement.setAttribute("data-theme", isDark ? "light" : "dark");
		document.getElementById("themeToggle").innerHTML = isDark
			? ICONS.moon
			: ICONS.sun;
		chrome.storage.local.set({
			darkMode: !isDark,
		});
	}

	// New handlers for speech recognition callbacks
	handleRecognitionResult(transcript) {
		const currentContent = window.easyMDE.value();
		const newContent = currentContent
			? currentContent + " " + transcript
			: transcript;
		window.easyMDE.value(newContent);
		// The "change" event will automatically trigger updatePreview
	}
	handleRecognitionStart() {
		this.isRecording = true;
		document.getElementById("voiceBtn").classList.add("recording");
		showToast("Listening...", "info");
	}
	handleRecognitionEnd() {
		this.isRecording = false;
		document.getElementById("voiceBtn").classList.remove("recording");
		showToast("Done.", "success");
	}
	handleRecognitionError(event) {
		this.isRecording = false;
		document.getElementById("voiceBtn").classList.remove("recording");
		if (event.error === "not-allowed") {
			showToast("Microphone access denied...", "error");
		} else {
			showToast("Voice input error...", "error");
		}
	}

	async toggleVoiceRecording() {
		if (this.isRecording) {
			this.recognition.stop();
			return;
		}

		try {
			const hasPermission = await requestMicrophonePermission();
			if (hasPermission) {
				this.recognition.start();
			} else {
				showToast("Microphone access denied...", "error");
			}
		} catch (error) {
			showToast("Could not access microphone.", "error");
		}
	}
}

document.addEventListener("DOMContentLoaded", () => {
	new QuickNoteX();
});
