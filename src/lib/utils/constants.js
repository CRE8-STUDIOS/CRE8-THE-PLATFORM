export const AGENDA_TYPES = ['meeting', 'work', 'shoot', 'deadline', 'rest', 'task', 'errand']
export const ENERGY_TYPES = ['creative', 'admin', 'other']
export const PROJECT_STATUSES = ['draft', 'active', 'done', 'archived']
export const TIME_CATEGORIES = ['client_work', 'admin', 'acquisition', 'training']
export const VAT_TREATMENTS = ['standard', 'kor', 'reverse_charge', 'outside_eu']
export const VAT_RATES = [21, 9, 0]
export const WEEKDAYS = [
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday'
]
export const WORKING_HOURS_KINDS = ['work', 'creative', 'meetings']
export const BUSINESS_TYPES = ['eenmanszaak', 'bv', 'not_registered', 'abroad']
export const MOODBOARD_ITEM_TYPES = ['image', 'color', 'text', 'link']
export const CLOCK_IN_MODES = ['ask', 'auto', 'off']
export const CLOCK_START_SOURCES = ['manual', 'prompt', 'auto']
export const CLOCK_STOP_REASONS = ['manual', 'switch', 'no_answer', 'inactive']
/** @type {import('#lib/database.types.js').Enums<'assistant_color'>[]} */
export const ASSISTANT_COLORS = ['ink', 'pink', 'blue', 'green', 'orange', 'lilac']
/** @type {import('#lib/database.types.js').Enums<'assistant_shape'>[]} */
export const ASSISTANT_SHAPES = ['splat', 'bubble', 'star', 'cloud', 'flower']
export const ASSISTANT_NAME_MAX = 40
export const ASSISTANT_DEFAULT_NAME = 'John Doe'

export const EU_COUNTRIES = [
	'AT',
	'BE',
	'BG',
	'HR',
	'CY',
	'CZ',
	'DK',
	'EE',
	'FI',
	'FR',
	'DE',
	'GR',
	'HU',
	'IE',
	'IT',
	'LV',
	'LT',
	'LU',
	'MT',
	'PL',
	'PT',
	'RO',
	'SK',
	'SI',
	'ES',
	'SE'
]

export const toOptions = (/** @type {readonly (string | number)[]} */ values) =>
	values.map((value) => ({ value: String(value), label: String(value).replaceAll('_', ' ') }))

/** Preset project colours. A freelancer can also pick their own. */
export const PROJECT_COLORS = [
	{ name: 'Ink', hex: '#141414' },
	{ name: 'Tomato', hex: '#e2553d' },
	{ name: 'Sun', hex: '#e8a70a' },
	{ name: 'Grass', hex: '#3e9b5f' },
	{ name: 'Sky', hex: '#3b7dd8' },
	{ name: 'Lilac', hex: '#9b7bd4' },
	{ name: 'Pink', hex: '#e58bb0' },
	{ name: 'Stone', hex: '#8c8577' }
]
export const PROJECT_TYPES = ['client', 'collab', 'personal']
export const PRICE_TYPES = ['fixed', 'hourly', 'undecided']
export const PROJECT_DESCRIPTION_MAX = 240
