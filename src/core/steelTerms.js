/**
 * Steel Detailing Terms introduced naturally during Scene 3 (The Steel World)
 * and Scene 4 (The Fabrication Yard) via visual signposts and non-blocking HUD cards.
 */

export const STEEL_TERMS = [
  {
    id: 'beam',
    name: 'BEAM',
    explanation: 'A horizontal structural steel member (often an I-beam) that carries floor, roof, or sleigh deck loads.',
    svg: `<svg viewBox="0 0 80 48" width="80" height="48">
      <rect x="6" y="10" width="68" height="6" fill="#f59e0b" stroke="#fef08a" stroke-width="1"/>
      <rect x="10" y="16" width="60" height="16" fill="#d97706"/>
      <rect x="6" y="32" width="68" height="6" fill="#f59e0b" stroke="#fef08a" stroke-width="1"/>
      <circle cx="16" cy="24" r="2" fill="#0f172a"/><circle cx="64" cy="24" r="2" fill="#0f172a"/>
    </svg>`,
  },
  {
    id: 'column',
    name: 'COLUMN',
    explanation: 'A vertical structural steel member that transfers roof and beam loads safely down to the foundation.',
    svg: `<svg viewBox="0 0 80 48" width="80" height="48">
      <rect x="26" y="4" width="6" height="40" fill="#94a3b8"/>
      <rect x="32" y="4" width="16" height="40" fill="#64748b"/>
      <rect x="48" y="4" width="6" height="40" fill="#94a3b8"/>
      <rect x="20" y="40" width="40" height="5" fill="#fbbf24"/>
    </svg>`,
  },
  {
    id: 'gusset_plate',
    name: 'GUSSET PLATE',
    explanation: 'A heavy steel plate used to connect diagonal bracing members to main beams and columns.',
    svg: `<svg viewBox="0 0 80 48" width="80" height="48">
      <rect x="8" y="6" width="12" height="36" fill="#64748b"/>
      <rect x="20" y="8" width="50" height="10" fill="#94a3b8"/>
      <polygon points="20,18 52,18 20,40" fill="#fbbf24" stroke="#fef08a" stroke-width="1.5"/>
      <line x1="30" y1="24" x2="66" y2="42" stroke="#38bdf8" stroke-width="6"/>
      <circle cx="27" cy="23" r="2" fill="#0f172a"/><circle cx="36" cy="23" r="2" fill="#0f172a"/><circle cx="27" cy="31" r="2" fill="#0f172a"/>
    </svg>`,
  },
  {
    id: 'bolted_connection',
    name: 'BOLTED CONNECTION',
    explanation: 'High-strength steel bolts and nuts clamping structural members together without field welding.',
    svg: `<svg viewBox="0 0 80 48" width="80" height="48">
      <rect x="10" y="16" width="32" height="16" fill="#64748b" stroke="#cbd5e1"/>
      <rect x="38" y="12" width="32" height="24" fill="#475569" stroke="#cbd5e1"/>
      <rect x="41" y="15" width="8" height="18" fill="#fbbf24"/>
      <circle cx="45" cy="19" r="2.2" fill="#0f172a"/>
      <circle cx="45" cy="29" r="2.2" fill="#0f172a"/>
      <circle cx="56" cy="19" r="2.2" fill="#38bdf8"/>
      <circle cx="56" cy="29" r="2.2" fill="#38bdf8"/>
    </svg>`,
  },
  {
    id: 'bracing',
    name: 'BRACING',
    explanation: 'Diagonal steel members arranged in an X or V pattern to keep a steel frame rigid against wind.',
    svg: `<svg viewBox="0 0 80 48" width="80" height="48">
      <rect x="14" y="6" width="6" height="36" fill="#94a3b8"/>
      <rect x="60" y="6" width="6" height="36" fill="#94a3b8"/>
      <rect x="14" y="6" width="52" height="5" fill="#cbd5e1"/>
      <line x1="20" y1="11" x2="60" y2="40" stroke="#f59e0b" stroke-width="4"/>
      <line x1="60" y1="11" x2="20" y2="40" stroke="#f59e0b" stroke-width="4"/>
    </svg>`,
  },
  {
    id: 'grating',
    name: 'GRATING',
    explanation: 'Open-grid steel bar flooring used on industrial catwalks and fabrication platforms for grip and drainage.',
    svg: `<svg viewBox="0 0 80 48" width="80" height="48">
      <rect x="8" y="16" width="64" height="16" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/>
      <line x1="16" y1="16" x2="16" y2="32" stroke="#94a3b8" stroke-width="2"/>
      <line x1="26" y1="16" x2="26" y2="32" stroke="#94a3b8" stroke-width="2"/>
      <line x1="36" y1="16" x2="36" y2="32" stroke="#94a3b8" stroke-width="2"/>
      <line x1="46" y1="16" x2="46" y2="32" stroke="#94a3b8" stroke-width="2"/>
      <line x1="56" y1="16" x2="56" y2="32" stroke="#94a3b8" stroke-width="2"/>
      <line x1="66" y1="16" x2="66" y2="32" stroke="#94a3b8" stroke-width="2"/>
      <line x1="8" y1="24" x2="72" y2="24" stroke="#f59e0b" stroke-width="2"/>
    </svg>`,
  },
  {
    id: 'ladder',
    name: 'LADDER',
    explanation: 'A fabricated vertical steel access climb connecting workshop floors, crane walkways, and roof trusses.',
    svg: `<svg viewBox="0 0 80 48" width="80" height="48">
      <rect x="26" y="4" width="4" height="40" fill="#94a3b8"/>
      <rect x="50" y="4" width="4" height="40" fill="#94a3b8"/>
      <rect x="26" y="10" width="28" height="3" fill="#fbbf24"/>
      <rect x="26" y="20" width="28" height="3" fill="#fbbf24"/>
      <rect x="26" y="30" width="28" height="3" fill="#fbbf24"/>
      <rect x="26" y="40" width="28" height="3" fill="#fbbf24"/>
    </svg>`,
  },
  {
    id: 'base_plate',
    name: 'BASE PLATE',
    explanation: 'A thick steel plate welded to the bottom of a column and anchored into concrete with anchor bolts.',
    svg: `<svg viewBox="0 0 80 48" width="80" height="48">
      <rect x="30" y="6" width="20" height="24" fill="#64748b" stroke="#cbd5e1"/>
      <rect x="16" y="30" width="48" height="6" fill="#fbbf24" stroke="#fef08a"/>
      <rect x="10" y="36" width="60" height="8" fill="#475569"/>
      <rect x="20" y="26" width="4" height="10" fill="#e2e8f0"/>
      <rect x="56" y="26" width="4" height="10" fill="#e2e8f0"/>
    </svg>`,
  },
];
