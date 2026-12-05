/**
 * Central Campaign & Backend Configuration
 * Edit INVITATION_CONFIG in one place to update the Christmas invitation details
 * or point officialPosterUrl to an approved image file inside public/.
 *
 * NOTE: Date, time, and venue remain explicit placeholders until the official
 * Aarbee Structures celebration details or poster image are supplied.
 */

export const BACKEND_CONFIG = {
  // Paste your deployed Google Apps Script Web App URL here (or set VITE_APPS_SCRIPT_URL at build time):
  // Example: 'https://script.google.com/macros/s/AKfycb.../exec'
  appsScriptUrl: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APPS_SCRIPT_URL) || '',
  requestTimeoutMs: 12000,
};

export const INVITATION_CONFIG = {
  companyName: 'Aarbee Structures',
  eventName: 'Aarbee Structures Christmas Celebration',
  eventDate: 'Date TBA (Placeholder – Update in src/core/config.js)',
  eventTime: 'Time TBA (Placeholder)',
  venue: 'Aarbee Structures Celebration Venue (Placeholder)',
  rsvp: 'Official invitation poster & RSVP details will be revealed here',
  blessingQuote:
    'Ho Ho Ho! Aarbee Structures, you have saved Christmas! My sleigh is ready, my toy factory is complete, and children around the world will receive their gifts. But I have one more gift for you! You are invited to celebrate Christmas with us!',
  // Set to './assets/official-poster.png' when supplying a pre-designed image poster,
  // or leave empty to render the built-in temporary pixel-art invitation placeholder!
  officialPosterUrl: '',
};
