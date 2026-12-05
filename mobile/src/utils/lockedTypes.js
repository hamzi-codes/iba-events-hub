// Event types that need extra fields (speaker or thesis). They cannot be renamed or removed in
// Configuration (C-06, D37). The same two lists live on the server in services/eventRules.js.
export const SPEAKER_TYPES = ['Guest Speaker Session', 'Faculty Talk', 'Faculty Research Presentation', 'Book Launch'];
export const THESIS_TYPES = ['Thesis Defence', 'PhD Presentation'];
export const LOCKED_EVENT_TYPES = [...SPEAKER_TYPES, ...THESIS_TYPES];
