/**
 * Central Campaign & Backend Configuration
 * Edit INVITATION_CONFIG in one place to update the Christmas invitation details
 * or point officialPosterUrl to an approved image file inside public/.
 */

export const BACKEND_CONFIG = {
  // Deployed Google Apps Script Web App URL (overrideable via VITE_APPS_SCRIPT_URL):
  appsScriptUrl:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APPS_SCRIPT_URL) ||
    'https://script.google.com/macros/s/AKfycby3GWOd6P4FnJ5NOfHBgb28ie-rqHChw9neHnBX2AjAeQOC3cjvg0py9xTeNebym9RhEg/exec',
  requestTimeoutMs: 12000,
};

export const INVITATION_CONFIG = {
  companyName: 'Aarbee Structures',
  eventName: 'Aarbee Structures Christmas Celebration',
  eventDate: '22 December 2026',
  eventTime: 'Main Celebration Day',
  secretSantaTask: 'Secret Santa Task: Starts 15 December 2026 (1 Week Prior)',
  venue: 'Aarbee Structures Campus (Venue details announced by HR)',
  rsvp: 'Join the Secret Santa week starting 15 Dec ahead of our 22 Dec Christmas Celebration!',
  blessingQuote:
    'Ho Ho Ho! Aarbee Structures, you have saved Christmas! My sleigh is ready, my toy factory is complete, and children around the world will receive their gifts. But I have one more gift for you! You are invited to celebrate Christmas with us!',
  // Set to './assets/official-poster.png' when supplying an external poster image,
  // or leave empty to render the built-in pixel-art invitation poster!
  officialPosterUrl: '',
};
