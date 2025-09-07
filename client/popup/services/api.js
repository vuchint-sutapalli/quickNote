// popup/services/api.js

import { API_BASE_URL } from "./config.js";
import { getToken } from "./googleAuth.js";
const apiUrl = `${API_BASE_URL}/notes`;

async function fetchWithAuth(url, options = {}) {
	const token = await getToken();
	const headers = {
		"Content-Type": "application/json",
		...options.headers,
	};

	console.log(`token id ${token}`);

	if (token) {
		headers["Authorization"] = `Bearer ${token}`;
	}

	return fetch(url, { ...options, headers });
}

export async function saveNoteToServer(note) {
	try {
		const isNewNote = !note._id;
		const url = isNewNote ? apiUrl : `${apiUrl}/${note._id}`;
		const method = isNewNote ? "POST" : "PUT";

		const response = await fetchWithAuth(url, {
			method: method,
			body: JSON.stringify(note),
		});

		if (!response.ok) {
			throw new Error("Failed to save note to the server.");
		}
		return await response.json();
	} catch (error) {
		console.error("API error:", error);
		throw error;
	}
}

export async function toggleStarOnServer(noteId, isStarred) {
	try {
		const response = await fetchWithAuth(`${apiUrl}/${noteId}`, {
			method: "PUT",
			body: JSON.stringify({ starred: isStarred }),
		});
		if (!response.ok) {
			throw new Error("Failed to update star status.");
		}
		return await response.json();
	} catch (error) {
		console.error("API error:", error);
		throw error;
	}
}

export async function getLastNoteFromServer() {
	console.log("hhhhhhhhhhhhhhhhhhhhhhhh");

	try {
		const response = await fetchWithAuth(`${apiUrl}/latest`);
		if (response.status === 404) {
			return null; // No notes found, not an error.
		}
		if (!response.ok) {
			throw new Error("Failed to fetch the last note.");
		}
		return await response.json();
	} catch (error) {
		console.error("API error:", error);
		throw error;
	}
}
// You can add more API-related functions here (e.g., fetchAllNotes)
