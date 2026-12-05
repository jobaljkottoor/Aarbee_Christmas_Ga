/**
 * Central Campaign & Backend Configuration
 * Edit INVITATION_CONFIG in one place to update the Christmas invitation details
 * or point officialPosterUrl to an approved image file inside public/.
 */

export const BACKEND_CONFIG = {
  // Paste your deployed Google Apps Script Web App URL here (or set VITE_APPS_SCRIPT_URL at build time):
  // Example: 'https://script.google.com/macros/s/AKfycb.../exec'
  appsScriptUrl: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APPS_SCRIPT_URL) || '',
  requestTimeoutMs: 12000,
};

export const INVITATION_CONFIG = {
  companyName: 'Aarbee Structures',
  eventName: 'Aarbee Structures Christmas Celebration 2026',
  eventDate: 'December 23, 2026 (Placeholder)',
  eventTime: '5:00 PM onwards (Placeholder)',
  venue: 'Aarbee Structures Headquarters / Celebration Hall (Placeholder)',
  rsvp: 'Please RSVP with HR / Events Team by Dec 18 (Placeholder)',
  blessingQuote:
    'Ho Ho Ho! You made it! Congratulations, Christmas Champion! You successfully guided Santa to Aarbee Structures. May your Christmas be filled with happiness, joy, teamwork and success.',
  // Set to './assets/official-poster.png' when supplying a pre-designed image poster,
  // or leave empty to render the built-in high-resolution pixel-art invitation poster!
  officialPosterUrl: '',
};
