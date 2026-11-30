// Moldrivo AI Configuration
// NOTE: The Gemini API key now lives ONLY in the backend's .env file.
// The frontend never sees it. Chat requests go through the Express proxy.
const CONFIG = {
    // Backend chat endpoint (same-origin, served by Express)
    API_ENDPOINT: "/api/chat",

    // URLs for actions
    URLS: {
        booking: "contact.html#contact-form",
        whatsapp: "https://wa.me/923249230352",
        email: "mailto:moldrivo123@gmail.com"
    }
};