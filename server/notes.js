import express from "express";
import Note from "../models/Note.js";

const router = express.Router();

// The main server.js file now handles authentication with ClerkExpressWithAuth.
// All routes in this file will have a `req.auth.userId` available.
router.use((req, res, next) => {
	if (!req.auth.userId) {
		return res.status(401).json({ message: "Unauthenticated" });
	}
	req.userId = req.auth.userId;
	next();
});

// GET /api/notes/search - Search notes for the authenticated user
router.get("/search", async (req, res) => {
	try {
		const { query, tag } = req.query;
		const filter = { userId: req.userId }; // <-- IMPORTANT: Secure the query

		if (query) filter.title = { $regex: query, $options: "i" };
		if (tag) filter.tags = tag;

		const notes = await Note.find(filter).sort({ updatedAt: -1 });
		res.json(notes);
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

// GET the most recent note for the authenticated user
router.get("/latest", async (req, res) => {
	try {
		const latestNote = await Note.findOne({ userId: req.userId }).sort({
			updatedAt: -1,
		});
		if (!latestNote) {
			// It's not an error if the user has no notes, just return not found.
			return res.status(404).json({ message: "No notes found" });
		}
		res.json(latestNote);
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

// GET all notes for the authenticated user
router.get("/", async (req, res) => {
	try {
		const notes = await Note.find({ userId: req.userId }).sort({
			updatedAt: -1,
		});
		res.json(notes);
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

// GET a single note
router.get("/:id", async (req, res) => {
	try {
		const note = await Note.findOne({ _id: req.params.id, userId: req.userId });
		if (!note) return res.status(404).json({ message: "Note not found" });
		res.json(note);
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

// POST a new note
router.post("/", async (req, res) => {
	const { title, content, tags, sourceUrl, color, starred } = req.body;

	const newNote = new Note({
		userId: req.userId, // Add the user ID from the auth middleware
		title,
		content,
		tags,
		sourceUrl,
		color,
		starred,
	});

	try {
		const savedNote = await newNote.save();
		res.status(201).json(savedNote);
	} catch (err) {
		res.status(400).json({ message: err.message });
	}
});

// PUT update a note
router.put("/:id", async (req, res) => {
	try {
		// Explicitly pull fields from the body to prevent mass assignment vulnerabilities
		const { title, content, tags, sourceUrl, color, starred } = req.body;
		const updateData = { title, content, tags, sourceUrl, color, starred };

		const updatedNote = await Note.findOneAndUpdate(
			{ _id: req.params.id, userId: req.userId },
			updateData,
			{ new: true, runValidators: true }
		);
		if (!updatedNote)
			return res.status(404).json({ message: "Note not found" });
		res.json(updatedNote);
	} catch (err) {
		res.status(400).json({ message: err.message });
	}
});

// DELETE a note
router.delete("/:id", async (req, res) => {
	try {
		const note = await Note.findOneAndDelete({
			_id: req.params.id,
			userId: req.userId,
		});
		if (!note) return res.status(404).json({ message: "Note not found" });
		res.json({ message: "Note deleted successfully" });
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

export default router;
