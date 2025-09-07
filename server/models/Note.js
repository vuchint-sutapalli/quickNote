import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
	{
		userId: {
			type: String,
			required: true,
			index: true, // Index for faster queries by user
		},
		title: {
			type: String,
			required: [true, "A title is required."],
			trim: true,
		},
		content: {
			type: String,
			trim: true,
		},
		tags: [String],
		sourceUrl: { type: String, trim: true },
		color: { type: String, default: "default" },
		starred: { type: Boolean, default: false },
	},
	{
		timestamps: true, // Automatically adds createdAt and updatedAt
	}
);

export default mongoose.model("Note", noteSchema);
