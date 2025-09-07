// popup/components/noteManager.js

import {
	saveNoteToServer,
	toggleStarOnServer,
	getLastNoteFromServer,
} from "../services/api.js";
import { showToast, markdownToHtml } from "./uiHelpers.js";

const ICONS = {
	star: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.007z" clip-rule="evenodd"></path></svg>`,
	edit: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21.731 2.269a2.625 2.625 0 00-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 000-3.712zM19.513 8.199l-3.712-3.712-8.4 8.4a5.25 5.25 0 00-1.32 2.214l-.8 2.685a.75.75 0 00.933.933l2.685-.8a5.25 5.25 0 002.214-1.32l8.4-8.4z"></path><path d="M5.25 5.25a3 3 0 00-3 3v10.5a3 3 0 003 3h10.5a3 3 0 003-3V13.5a.75.75 0 00-1.5 0v5.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5V8.25a1.5 1.5 0 011.5-1.5h5.25a.75.75 0 000-1.5H5.25z"></path></svg>`,
	mic: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5a5.25 5.25 0 00-5.25 5.25v6a5.25 5.25 0 0010.5 0v-6A5.25 5.25 0 0012 1.5z" /><path d="M19.5 12.75a.75.75 0 01-.75.75H5.25a.75.75 0 010-1.5h13.5a.75.75 0 01.75.75z" /><path d="M12 15.75a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0v-2.25a.75.75 0 01.75-.75z" /><path d="M8.25 19.5a.75.75 0 01.75-.75h6a.75.75 0 010 1.5h-6a.75.75 0 01-.75-.75z" /></svg>`,
};

// The core logic of note handling would go here,
// using the imported functions.
// For example:
export class NoteManager {
	constructor(app) {
		this.app = app;
		this.currentNote = {
			title: "",
			content: "",
			tags: [],
			sourceUrl: "",
			color: "default",
			starred: false,
		};

		// Set initial icons
		document.getElementById("starToggle").innerHTML = ICONS.star;
		document.getElementById("voiceBtn").innerHTML = ICONS.mic;
	}

	updatePreview() {
		const previewContent = document.getElementById("previewContent");
		const livePreview = document.getElementById("livePreview");

		// Remove all previous color classes to ensure only one is active
		livePreview.className = "note-preview";

		// Add the new color class based on the currentNote.color
		if (this.currentNote.color !== "default") {
			livePreview.classList.add(`note-${this.currentNote.color}`);
		} else {
			livePreview.classList.add("note-default");
		}

		if (this.currentNote.content.trim() === "") {
			livePreview.classList.add("hidden");
			return;
		}
		livePreview.classList.remove("hidden");

		const markdownText = this.currentNote.content;
		const formattedHtml = markdownToHtml(markdownText);
		previewContent.innerHTML = formattedHtml;
	}

	updateStarButton() {
		const starToggle = document.getElementById("starToggle");
		starToggle.classList.toggle("active", this.currentNote.starred); // CSS will handle the color
	}

	validateForm() {
		const saveBtn = document.getElementById("saveBtn");
		saveBtn.disabled = this.currentNote.title.trim() === "";
	}
	async fillCurrentTabUrl() {
		try {
			const [tab] = await chrome.tabs.query({
				active: true,
				currentWindow: true,
			});
			if (tab && tab.url && !tab.url.startsWith("chrome://")) {
				document.getElementById("noteSource").value = tab.url;
				this.currentNote.sourceUrl = tab.url;
			}
		} catch (error) {
			console.error("Error getting current tab URL:", error);
		}
	}

	async saveNote() {
		if (!this.currentNote.title) {
			showToast("Note title is required!", "error");
			return null;
		}
		// ✅ Grab latest content directly from EasyMDE
		this.currentNote.content = window.easyMDE?.value() || "";

		try {
			const savedNote = await saveNoteToServer(this.currentNote);
			showToast("Note saved successfully!");
			this.clearForm();
			return savedNote;
		} catch (error) {
			showToast("Error saving note.", "error");
			return null;
		}
	}
	async toggleLastNoteStar(lastSavedNote) {
		if (!lastSavedNote || !lastSavedNote._id) return;
		try {
			const updatedNote = await toggleStarOnServer(
				lastSavedNote._id,
				!lastSavedNote.starred
			);
			showToast(updatedNote.starred ? "Note starred!" : "Note unstarred!");
			return updatedNote;
		} catch (error) {
			showToast("Error updating note.", "error");
			return null;
		}
	}
	displayLastSavedNote(lastSavedNote) {
		if (!lastSavedNote) return;

		const section = document.getElementById("lastNoteSection");
		const preview = document.getElementById("lastNotePreview");

		const titleEl = preview.querySelector(".note-title");
		const contentEl = preview.querySelector(".note-content");
		const tagsEl = preview.querySelector(".note-tags");
		const timeEl = preview.querySelector(".note-time");
		const starBtn = preview.querySelector(".star-btn");
		const editBtn = preview.querySelector(".edit-btn");
		const notePreviewEl = document.getElementById("lastNotePreview");

		// Clear previous color classes
		notePreviewEl.className = "note-preview";
		if (lastSavedNote.color !== "default") {
			notePreviewEl.classList.add(`note-${lastSavedNote.color}`);
		}

		titleEl.textContent = lastSavedNote.title;
		contentEl.textContent =
			lastSavedNote.content.substring(0, 100) +
			(lastSavedNote.content.length > 100 ? "..." : "");
		tagsEl.textContent =
			lastSavedNote.tags.length > 0
				? `Tags: ${lastSavedNote.tags.join(", ")}`
				: "";
		timeEl.textContent = new Date(lastSavedNote.updatedAt).toLocaleTimeString();

		// Update icons
		starBtn.innerHTML = ICONS.star;
		editBtn.innerHTML = ICONS.edit;
		starBtn.classList.toggle("active", lastSavedNote.starred);

		section.classList.remove("hidden");
	}
	loadNoteIntoForm(note) {
		if (!note) return;

		document.getElementById("noteTitle").value = note.title;
		window.easyMDE?.value(note.content);
		document.getElementById("noteTags").value = (note.tags || []).join(", ");
		document.getElementById("noteSource").value = note.sourceUrl || "";

		this.currentNote = {
			_id: note._id, // Will be undefined for new notes from context menu
			title: note.title,
			content: note.content,
			tags: note.tags || [],
			sourceUrl: note.sourceUrl || "",
			color: note.color || "default",
			starred: note.starred || false,
		};

		document
			.querySelectorAll(".color-btn")
			.forEach((btn) => btn.classList.remove("active"));
		document
			.querySelector(`.color-btn[data-color="${this.currentNote.color}"]`)
			?.classList.add("active");

		this.updateStarButton();
		this.updatePreview();
		this.validateForm();

		document.getElementById("noteTitle").focus();
	}
	editLastNote(lastSavedNote) {
		// This now just becomes a wrapper around the more generic loadNoteIntoForm
		this.loadNoteIntoForm(lastSavedNote);
	}
	clearForm() {
		document.getElementById("noteTitle").value = "";
		window.easyMDE?.value("");
		document.getElementById("noteTags").value = "";
		document.getElementById("noteSource").value = "";
		this.currentNote = {
			title: "",
			content: "",
			tags: [],
			sourceUrl: "",
			color: "default",
			starred: false,
		};

		document
			.querySelectorAll(".color-btn")
			.forEach((btn) => btn.classList.remove("active"));
		document
			.querySelector('.color-btn[data-color="default"]')
			.classList.add("active");
		this.updateStarButton();
		this.updatePreview();
		this.validateForm();
	}

	async loadPendingNote() {
		const result = await chrome.storage.local.get(["pendingNote"]);
		if (result.pendingNote) {
			// Use a method on noteManager to populate the form
			this.loadNoteIntoForm(result.pendingNote);

			// Clear the pending note from storage so it's not loaded again
			await chrome.storage.local.remove("pendingNote");

			// Clear the badge text that was set by the background script
			await chrome.action.setBadgeText({ text: "" });

			return true; // Indicate that a pending note was handled
		}
		return false; // No pending note
	}

	async loadLastSavedNote() {
		try {
			const lastNote = await getLastNoteFromServer();
			if (lastNote) {
				this.app.lastSavedNote = lastNote;
				this.displayLastSavedNote(lastNote);
			}
		} catch (error) {
			console.error("Error loading last saved note:", error);
			// showToast('Could not load last note.', 'error');
		}
	}

	clearLastSavedNote() {
		document.getElementById("lastNoteSection").classList.add("hidden");
		this.app.lastSavedNote = null;
	}

	applyFormatting(format) {
		if (!window.easyMDE) return;

		const actions = {
			bold: () => window.easyMDE.toggleBold(),
			italic: () => window.easyMDE.toggleItalic(),
			code: () => window.easyMDE.toggleCodeBlock(),
			list: () => window.easyMDE.toggleUnorderedList(),
		};

		if (actions[format]) {
			actions[format]();
			window.easyMDE.codemirror.focus();
		}
	}

	//... other note-related methods
}
