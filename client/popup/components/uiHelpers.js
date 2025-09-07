// popup/components/uiHelpers.js

export function showToast(message, type = "success") {
	const toastContainer = document.getElementById("toastContainer");
	const toast = document.createElement("div");
	toast.className = `toast toast-${type}`;
	toast.textContent = message;

	toastContainer.appendChild(toast);

	requestAnimationFrame(() => {
		toast.classList.add("show");
	});

	setTimeout(() => {
		toast.classList.remove("show");
		toast.addEventListener("transitionend", () => {
			toast.remove();
		});
	}, 3000);
}

export function markdownToHtml(markdown) {
	// Use the built-in markdown parser from EasyMDE for a robust preview.
	if (window.easyMDE) {
		return window.easyMDE.markdown(markdown);
	}
	return markdown; // Fallback
}

// Add other UI-related helpers here (e.g., clearForm, updateStarButton)
