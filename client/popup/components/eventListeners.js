// popup/components/eventListeners.js

export function setupEventListeners(app) {
	// Auth buttons
	document.getElementById("signInBtn").addEventListener("click", () => {
		app.handleSignIn();
	});
	document.getElementById("signOutBtn").addEventListener("click", () => {
		app.handleSignOut();
	});

	// Theme toggle
	document.getElementById("themeToggle").addEventListener("click", () => {
		app.toggleTheme();
	});

	// Form inputs
	document.getElementById("noteTitle").addEventListener("input", (e) => {
		app.noteManager.currentNote.title = e.target.value;
		app.noteManager.updatePreview();
		app.noteManager.validateForm();
	});
	document.getElementById("noteContent").addEventListener("input", (e) => {
		app.noteManager.currentNote.content = e.target.value;
		app.noteManager.updatePreview();
	});
	document.getElementById("noteTags").addEventListener("input", (e) => {
		app.noteManager.currentNote.tags = e.target.value
			.split(",")
			.map((tag) => tag.trim())
			.filter((tag) => tag);
	});
	document.getElementById("noteSource").addEventListener("input", (e) => {
		app.noteManager.currentNote.sourceUrl = e.target.value;
	});

	// Content textarea focus/blur for formatting toolbar
	const contentInput = document.getElementById("noteContent");
	const toolbar = document.querySelector(".formatting-toolbar");

	contentInput.addEventListener("focus", () => {
		toolbar.classList.remove("hidden");
	});
	contentInput.addEventListener("blur", (e) => {
		setTimeout(() => {
			if (!toolbar.contains(document.activeElement)) {
				toolbar.classList.add("hidden");
			}
		}, 100);
	});

	// Formatting buttons
	document.querySelectorAll(".format-btn").forEach((btn) => {
		btn.addEventListener("click", (e) => {
			e.preventDefault();
			const format = btn.getAttribute("data-format");
			app.noteManager.applyFormatting(format);
		});
	});

	// Voice button
	document.getElementById("voiceBtn").addEventListener("click", () => {
		app.toggleVoiceRecording();
	});

	// Color palette
	document.querySelectorAll(".color-btn").forEach((btn) => {
		btn.addEventListener("click", () => {
			document
				.querySelectorAll(".color-btn")
				.forEach((b) => b.classList.remove("active"));
			btn.classList.add("active");
			app.noteManager.currentNote.color = btn.getAttribute("data-color");
			app.noteManager.updatePreview();
		});
	});

	// Star toggle
	document.getElementById("starToggle").addEventListener("click", () => {
		app.noteManager.currentNote.starred = !app.noteManager.currentNote.starred;
		app.noteManager.updateStarButton();
	});

	// Action buttons
	document.getElementById("clearBtn").addEventListener("click", () => {
		app.noteManager.clearForm();
	});
	document.getElementById("saveBtn").addEventListener("click", async () => {
		const savedNote = await app.noteManager.saveNote();
		if (savedNote) {
			app.lastSavedNote = savedNote;
			app.noteManager.displayLastSavedNote(savedNote);
		}
	});

	// Last saved note actions (using event delegation for robustness)
	document
		.getElementById("lastNoteSection")
		.addEventListener("click", async (e) => {
			if (!app.lastSavedNote) return;

			if (e.target.closest(".star-btn")) {
				const updatedNote = await app.noteManager.toggleLastNoteStar(
					app.lastSavedNote
				);
				if (updatedNote) {
					app.lastSavedNote = updatedNote;
					app.noteManager.displayLastSavedNote(updatedNote);
				}
			} else if (e.target.closest(".edit-btn")) {
				app.noteManager.editLastNote(app.lastSavedNote);
			}
		});

	app.noteManager.fillCurrentTabUrl();
}
