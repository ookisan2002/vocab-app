import { EMPTY_VALUES, parseRelationList } from './wordRelations.js';
import {
  VOCAB_FIELDS,
  BULK_PIPE_FIELDS,
  SPREADSHEET_FIELDS,
  getBulkExampleBlock,
} from '../data/vocabSchema.js';

/**
 * Canonical 3-line TOEIC bulk import example matching the current pipe schema.
 */
export const CANONICAL_BULK_EXAMPLE = getBulkExampleBlock();

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function aliasesToPattern(aliases) {
  return [...aliases]
    .sort((a, b) => b.length - a.length)
    .map(alias => escapeRegex(alias).replace(/\s+/g, '\\s*'))
    .join('|');
}

function getSchemaField(key) {
  return VOCAB_FIELDS.find(f => f.key === key);
}

const WORD_FIELD = getSchemaField('word');
const PHONETIC_FIELD = getSchemaField('phonetic');
const TOPIC_FIELD = getSchemaField('topic');
const VI_FIELD = getSchemaField('vi');

const IPA_LABEL_RE = new RegExp(`^(?:${aliasesToPattern(PHONETIC_FIELD.aliases)})\\s*:\\s*`, 'i');
const WORD_LABEL_RE = new RegExp(`^(?:${aliasesToPattern(WORD_FIELD.aliases)})\\s*:\\s*`, 'i');
const TOPIC_HEADING_PREFIX_RE = new RegExp(
  `^(?:${aliasesToPattern(TOPIC_FIELD.aliases)})\\s*:\\s*`,
  'i'
);

const NON_WORD_ALIASES = VOCAB_FIELDS.filter(f => f.key !== 'word').flatMap(f => f.aliases || []);
const FIELD_LABEL_RE = new RegExp(`^(?:${aliasesToPattern(NON_WORD_ALIASES)})\\s*:\\s*`, 'i');

const WORD_HEADER_RE = new RegExp(`^(?:${aliasesToPattern(WORD_FIELD.aliases)})$`, 'i');
const SECOND_COL_HEADER_RE = new RegExp(
  `^(?:\\/?(?:${aliasesToPattern([...PHONETIC_FIELD.aliases, ...VI_FIELD.aliases])})\\/?)$`,
  'i'
);

/**
 * Generate a unique custom word ID.
 *
 * @param {number} [seedIndex=0]
 * @returns {string}
 */
export function createWordId(seedIndex = 0) {
  return `c${Date.now()}_${seedIndex}_${Math.random().toString(36).slice(2, 6)}`;
}

function unwrapMarkdown(text) {
  if (typeof text !== 'string') return '';
  let s = text.trim();
  let prev;
  do {
    prev = s;
    s = s.replace(/^\*\*(.+)\*\*$/, '$1').trim();
    s = s.replace(/^`(.+)`$/, '$1').trim();
  } while (s !== prev);
  return s;
}

function stripFieldPrefix(raw) {
  if (typeof raw !== 'string') return { text: '', hadIpaLabel: false };
  const trimmed = raw.trim();
  const hadIpaLabel = IPA_LABEL_RE.test(trimmed);
  const stripped = trimmed.replace(FIELD_LABEL_RE, '').trim();
  return { text: stripped, hadIpaLabel };
}

function cleanOptionalValue(value) {
  const trimmed = (value || '').trim();
  if (!trimmed || EMPTY_VALUES.has(trimmed.toLowerCase())) return '';
  return trimmed;
}

function matchExplicitSeparator(line) {
  return line.match(/^(.+?)\s*(?:—|–|=|:)\s*(.+)$/) || line.match(/^(.+?)\s+-\s+(.+)$/);
}

function looksLikeIpa(value, hadIpaLabel) {
  if (hadIpaLabel) return true;
  return /^\/.*\/$/.test(value) || /^\[.*\]$/.test(value);
}

function buildWordEntryFromFields(fieldPairs, currentTopic, seedIndex) {
  const entry = {};
  for (const field of VOCAB_FIELDS) {
    entry[field.key] = field.type === 'list' ? [] : '';
  }
  entry.topic = currentTopic;

  for (const { field, cleanedText, rawText } of fieldPairs) {
    if (!field) continue;
    if (field.key === 'word') {
      entry.word = unwrapMarkdown(cleanedText || '');
    } else if (field.type === 'list') {
      entry[field.key] = parseRelationList(rawText || '');
    } else {
      entry[field.key] = cleanOptionalValue(cleanedText);
    }
  }

  const missingRequired = VOCAB_FIELDS.some(f => f.required && !entry[f.key]);
  if (missingRequired) return null;

  return {
    id: createWordId(seedIndex),
    ...entry,
  };
}

function parseLegacyLine(line, currentTopic, seedIndex) {
  const cleanedLine = line.replace(WORD_LABEL_RE, '').trim();
  const sepMatch = matchExplicitSeparator(cleanedLine);
  if (!sepMatch) return null;

  const word = unwrapMarkdown(sepMatch[1]);
  let rest = sepMatch[2].trim();
  let phonetic = '';

  const restNoIpaLabel = rest.replace(IPA_LABEL_RE, '').trim();
  const ipaMatch = restNoIpaLabel.match(/^(\/[^/]+\/|\[[^\]]+\])\s*(?:—|–|\||:|-)\s*(.+)$/);
  if (ipaMatch) {
    phonetic = ipaMatch[1].trim();
    rest = ipaMatch[2].trim();
  }

  const rawParts = rest.split('|').map(cell => cell.trim());
  const parts = rawParts.map(cell => stripFieldPrefix(cell).text);

  const trailingFields = BULK_PIPE_FIELDS.filter(
    f => f.key !== 'word' && f.key !== 'phonetic' && f.key !== 'vi'
  );

  const fieldPairs = [
    { field: WORD_FIELD, cleanedText: word, rawText: word },
    { field: PHONETIC_FIELD, cleanedText: phonetic, rawText: phonetic },
    { field: VI_FIELD, cleanedText: parts[0] || '', rawText: rawParts[0] || '' },
    ...trailingFields.map((field, idx) => ({
      field,
      cleanedText: parts[idx + 1] || '',
      rawText: rawParts[idx + 1] || '',
    })),
  ];

  return buildWordEntryFromFields(fieldPairs, currentTopic, seedIndex);
}

/**
 * Parse bulk vocabulary text into normalized word entries.
 * Supports the canonical pipe schema (with optional IPA column and optional trailing fields)
 * as well as legacy `word — vi | ...` separator formats.
 *
 * @param {string} text
 * @param {string} [defaultTopic='Từ tự thêm']
 * @returns {Array<object>}
 */
export function parseBulkVocabText(text, defaultTopic = 'Từ tự thêm') {
  if (!text || typeof text !== 'string' || !text.trim()) return [];

  const lines = text.split(/\r?\n/);
  const words = [];
  let currentTopic = defaultTopic;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('```')) continue;

    if (/^#{1,6}\s+/.test(trimmed)) {
      currentTopic =
        trimmed.replace(/^#+\s*/, '').replace(TOPIC_HEADING_PREFIX_RE, '').trim() || defaultTopic;
      continue;
    }

    const line = trimmed.replace(/^(?:[-*•]\s+|\d+[.)]\s+)/, '').trim();
    if (!line) continue;

    let entry = null;

    if (line.includes('|')) {
      const normalizedPipeLine = line.replace(/^\|+\s*|\s*\|+$/g, '').trim();
      if (!normalizedPipeLine || /^[\s|:-]+$/.test(normalizedPipeLine)) continue;

      const rawCells = normalizedPipeLine.split('|').map(c => c.trim());
      const firstCellNoWordLabel = rawCells[0].replace(WORD_LABEL_RE, '').trim();

      if (matchExplicitSeparator(firstCellNoWordLabel)) {
        entry = parseLegacyLine(line, currentTopic, words.length);
      } else {
        const cleanedCells = rawCells.map((cell, idx) =>
          idx === 0 ? { text: firstCellNoWordLabel, hadIpaLabel: false } : stripFieldPrefix(cell)
        );
        const word = unwrapMarkdown(cleanedCells[0]?.text || '');
        const cell1 = cleanedCells[1] || { text: '', hadIpaLabel: false };
        const isHeaderRow = WORD_HEADER_RE.test(word) && SECOND_COL_HEADER_RE.test(cell1.text);
        if (isHeaderRow) continue;

        const hasIpa = looksLikeIpa(cell1.text, cell1.hadIpaLabel);
        const activeFields = hasIpa
          ? BULK_PIPE_FIELDS
          : BULK_PIPE_FIELDS.filter(f => !f.bulk?.optionalWhenMissing);

        const fieldPairs = activeFields.map((field, idx) => ({
          field,
          cleanedText: cleanedCells[idx]?.text || '',
          rawText: rawCells[idx] || '',
        }));

        entry = buildWordEntryFromFields(fieldPairs, currentTopic, words.length);
      }
    } else {
      entry = parseLegacyLine(line, currentTopic, words.length);
    }

    if (entry) {
      words.push(entry);
    }
  }

  return words;
}

function getNormalizedRowValue(normalized, field) {
  const candidates = [field.key, ...(field.aliases || [])];
  for (const alias of candidates) {
    const val = normalized[alias.toLowerCase()];
    if (val !== undefined && val !== '') return val;
  }
  return '';
}

/**
 * Parse spreadsheet/CSV row objects into normalized word entries.
 *
 * @param {Array<object>} rows
 * @param {string} [defaultTopic='Từ File CSV']
 * @returns {Array<object>}
 */
export function parseSpreadsheetRows(rows, defaultTopic = 'Từ File CSV') {
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const parsed = [];

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row || typeof row !== 'object') continue;

    const normalized = {};
    for (const [key, val] of Object.entries(row)) {
      normalized[key.toLowerCase().trim()] = (val ?? '').toString().trim();
    }

    const entry = {};
    for (const field of VOCAB_FIELDS) {
      entry[field.key] = field.type === 'list' ? [] : '';
    }
    entry.topic = defaultTopic;

    for (const field of SPREADSHEET_FIELDS) {
      const rawVal = getNormalizedRowValue(normalized, field);
      if (field.key === 'word') {
        entry.word = unwrapMarkdown(rawVal);
      } else if (field.key === 'topic') {
        entry.topic = cleanOptionalValue(rawVal) || defaultTopic;
      } else if (field.type === 'list') {
        entry[field.key] = parseRelationList(rawVal);
      } else {
        entry[field.key] = cleanOptionalValue(rawVal);
      }
    }

    const missingRequired = SPREADSHEET_FIELDS.some(
      f => f.spreadsheet?.required && !entry[f.key]
    );
    if (missingRequired) continue;

    parsed.push({
      id: createWordId(parsed.length),
      ...entry,
    });
  }

  return parsed;
}
