// In a real production app, this would be set by a build process.
const isProduction = false; // <-- CHANGE THIS FOR PRODUCTION

export const API_BASE_URL = isProduction
	? "https://your-production-api-url.com/api"
	: "http://localhost:4000/api";
