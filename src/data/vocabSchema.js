import { parseRelationList, formatRelationList } from '../utils/wordRelations.js';

/**
 * Single Source of Truth for vocabulary item fields, parser aliases,
 * bulk pipe format, spreadsheet columns, AI prompts, and form controls.
 */
export const VOCAB_FIELDS = [
  {
    key: 'word',
    type: 'string',
    required: true,
    aliases: ['word', 'từ', 'tu', 'từ vựng', 'tu vung', 'từ tiếng anh', 'english'],
    bulk: {
      order: 0,
      token: 'từ',
      promptDesc: 'từ hoặc cụm từ tiếng Anh',
      sampleValues: ['confirm', 'reimburse'],
    },
    spreadsheet: { required: true },
    contextLabel: 'Từ / cụm từ',
    form: {
      order: 1,
      span: 'half',
      inputType: 'input',
      label: 'Từ vựng / Collocation tiếng Anh',
      placeholder: 'e.g. critical thinking…',
      requiredMessage: 'Vui lòng nhập từ tiếng Anh',
    },
  },
  {
    key: 'phonetic',
    type: 'string',
    required: false,
    aliases: ['phonetic', 'ipa', 'phiên âm', 'phien am'],
    bulk: {
      order: 1,
      token: '/IPA/',
      promptDesc: 'phiên âm IPA dạng /.../',
      optionalWhenMissing: true,
      sampleValues: ['/kənˈfɜːrm/', '/ˌriːɪmˈbɜːrs/'],
    },
    spreadsheet: { required: false },
    contextLabel: 'Phiên âm IPA',
    form: {
      order: 2,
      span: 'half',
      inputType: 'input',
      label: 'Phiên âm IPA',
      placeholder: 'e.g. /ˈkrɪtɪkəl ˈθɪŋkɪŋ/…',
    },
  },
  {
    key: 'topic',
    type: 'string',
    required: false,
    aliases: ['topic', 'chủ đề', 'chu de'],
    bulk: null,
    spreadsheet: { required: false },
    contextLabel: 'Chủ đề',
    form: {
      order: 3,
      span: 'half',
      inputType: 'topic',
      label: 'Chủ đề (Topic)',
      placeholder: 'Chọn hoặc gõ chủ đề mới…',
    },
  },
  {
    key: 'vi',
    type: 'string',
    required: true,
    aliases: ['vi', 'nghĩa', 'nghia', 'nghĩa việt', 'nghia viet', 'nghĩa tiếng việt', 'vietnamese'],
    bulk: {
      order: 2,
      token: 'nghĩa Việt',
      promptDesc: 'nghĩa tiếng Việt ngắn gọn',
      sampleValues: ['xác nhận', 'hoàn tiền'],
    },
    spreadsheet: { required: true },
    contextLabel: 'Nghĩa tiếng Việt',
    form: {
      order: 4,
      span: 'half',
      inputType: 'input',
      label: 'Nghĩa tiếng Việt',
      placeholder: 'e.g. tư duy phản biện…',
      requiredMessage: 'Vui lòng nhập nghĩa tiếng Việt',
    },
  },
  {
    key: 'en',
    type: 'string',
    required: false,
    aliases: ['en', 'def', 'definition', 'english definition', 'định nghĩa', 'dinh nghia'],
    bulk: {
      order: 3,
      token: 'định nghĩa Anh',
      promptDesc: 'giải nghĩa tiếng Anh ngắn',
      sampleValues: ['to verify a time, booking, or plan', 'to pay back money spent for business'],
    },
    spreadsheet: { required: false },
    contextLabel: null,
    form: {
      order: 5,
      span: 'full',
      inputType: 'textarea',
      rows: 2,
      label: 'Định nghĩa tiếng Anh (English Definition)',
      placeholder: 'e.g. the objective analysis and evaluation of an issue…',
    },
  },
  {
    key: 'example',
    type: 'string',
    required: false,
    aliases: ['example', 'ví dụ', 'vi du', 'câu ví dụ', 'sentence'],
    bulk: {
      order: 4,
      token: 'ví dụ',
      promptDesc: 'câu ví dụ công sở thực tế',
      sampleValues: [
        'Please confirm your attendance by Friday.',
        'The company will reimburse your travel expenses.',
      ],
    },
    spreadsheet: { required: false },
    contextLabel: 'Ví dụ mẫu',
    form: {
      order: 6,
      span: 'full',
      inputType: 'textarea',
      rows: 2,
      label: 'Câu ví dụ tiếng Anh (Example sentence)',
      placeholder: 'e.g. She uses critical thinking to solve complex problems…',
    },
  },
  {
    key: 'exampleVi',
    type: 'string',
    required: false,
    aliases: ['examplevi', 'example_vi', 'dịch', 'dich', 'dịch ví dụ', 'dich vi du', 'câu ví dụ tiếng việt'],
    bulk: {
      order: 5,
      token: 'dịch ví dụ',
      promptDesc: 'bản dịch tiếng Việt',
      sampleValues: [
        'Vui lòng xác nhận tham dự trước thứ Sáu.',
        'Công ty sẽ hoàn trả chi phí đi lại của bạn.',
      ],
    },
    spreadsheet: { required: false },
    contextLabel: null,
    form: {
      order: 7,
      span: 'full',
      inputType: 'textarea',
      rows: 2,
      label: 'Dịch nghĩa câu ví dụ (Example translation)',
      placeholder: 'e.g. Cô ấy áp dụng tư duy phản biện để giải quyết các vấn đề phức tạp…',
    },
  },
  {
    key: 'synonyms',
    type: 'list',
    required: false,
    aliases: ['synonyms', 'synonym', 'syn', 'syns', 'đồng nghĩa', 'dong nghia'],
    bulk: {
      order: 6,
      token: 'đồng nghĩa',
      emptyMarker: '-',
      promptDesc: '1–3 từ đồng nghĩa cách nhau dấu phẩy (điền - nếu thiếu)',
      sampleValues: ['verify, validate', 'refund, compensate'],
    },
    spreadsheet: { required: false },
    contextLabel: 'Đồng nghĩa',
    form: {
      order: 8,
      span: 'half',
      inputType: 'input',
      label: 'Từ đồng nghĩa (cách nhau dấu phẩy)',
      placeholder: 'e.g. verify, validate…',
    },
  },
  {
    key: 'antonyms',
    type: 'list',
    required: false,
    aliases: ['antonyms', 'antonym', 'ant', 'ants', 'trái nghĩa', 'trai nghia'],
    bulk: {
      order: 7,
      token: 'trái nghĩa',
      emptyMarker: '-',
      promptDesc: '1–3 từ trái nghĩa cách nhau dấu phẩy (điền - nếu thiếu)',
      sampleValues: ['cancel, deny', 'charge, withhold'],
    },
    spreadsheet: { required: false },
    contextLabel: 'Trái nghĩa',
    form: {
      order: 9,
      span: 'half',
      inputType: 'input',
      label: 'Từ trái nghĩa (cách nhau dấu phẩy)',
      placeholder: 'e.g. cancel, deny…',
    },
  },
  {
    key: 'note',
    type: 'string',
    required: false,
    aliases: ['note', 'notes', 'chú thích', 'chu thich', 'ghi chú', 'ghi chu'],
    bulk: {
      order: 8,
      token: 'chú thích',
      emptyMarker: '-',
      promptDesc:
        'chú thích không bắt buộc về sắc thái, phân biệt với từ gần nghĩa/dễ nhầm (vd: undergo khác go through, experience), hoặc collocation/bẫy TOEIC — nối các ý trên cùng 1 dòng bằng "; ", điền - nếu không cần',
      sampleValues: [
        'confirm + attendance/booking; khác conform (to): tuân theo quy định',
        'reimburse sb for sth (chi phí đã ứng); khác refund (hoàn tiền khách hàng)',
      ],
    },
    spreadsheet: { required: false },
    contextLabel: 'Chú thích',
    form: {
      order: 10,
      span: 'full',
      inputType: 'textarea',
      rows: 2,
      autoSize: { minRows: 2, maxRows: 4 },
      label: 'Chú thích / Phân biệt sắc thái (không bắt buộc)',
      placeholder:
        'e.g. undergo: trang trọng, chịu thay đổi/đào tạo (training, surgery); go through: trải qua quá trình dài/khó khăn; experience: trung tính…',
    },
  },
];

export const BULK_PIPE_FIELDS = VOCAB_FIELDS.filter(f => f.bulk).sort(
  (a, b) => a.bulk.order - b.bulk.order
);

export const BULK_COLUMN_COUNT = BULK_PIPE_FIELDS.length;

export const BULK_PIPE_SEPARATOR_COUNT = BULK_COLUMN_COUNT - 1;

export const SPREADSHEET_FIELDS = VOCAB_FIELDS.filter(f => f.spreadsheet);

export const FORM_FIELDS = VOCAB_FIELDS.filter(f => f.form).sort(
  (a, b) => a.form.order - b.form.order
);

/**
 * Build the pipe-separated header/template line from BULK_PIPE_FIELDS.
 *
 * @returns {string}
 */
export function getBulkTemplateLine() {
  return BULK_PIPE_FIELDS.map(f => f.bulk.token).join(' | ');
}

/**
 * Build the canonical multi-line bulk import example block.
 *
 * @param {string} [topic='Business & Office']
 * @returns {string}
 */
export function getBulkExampleBlock(topic = 'Business & Office') {
  const sampleCount = Math.min(
    ...BULK_PIPE_FIELDS.map(f => (Array.isArray(f.bulk?.sampleValues) ? f.bulk.sampleValues.length : 0))
  );
  const sampleLines = Array.from({ length: sampleCount }, (_, idx) =>
    BULK_PIPE_FIELDS.map(f => f.bulk.sampleValues[idx]).join(' | ')
  );
  return `### ${topic}\n${sampleLines.join('\n')}`;
}

/**
 * Derive required and optional column keys for CSV / Google Sheets import hints.
 *
 * @returns {{ requiredKeys: string[], optionalKeys: string[] }}
 */
export function getSpreadsheetHelpText() {
  const requiredKeys = SPREADSHEET_FIELDS.filter(f => f.spreadsheet.required).map(f => f.key);
  const optionalKeys = SPREADSHEET_FIELDS.filter(f => !f.spreadsheet.required).map(f => f.key);
  return { requiredKeys, optionalKeys };
}

function formatBannedPrefix(token) {
  const clean = String(token || '').replace(/^\/|\/$/g, '').trim();
  if (!clean) return '';
  return `${clean.charAt(0).toUpperCase()}${clean.slice(1)}:`;
}

/**
 * Build dynamic Vietnamese specification lines describing the bulk pipe schema for AI prompts.
 *
 * @returns {string}
 */
export function buildBulkAiSpecLines() {
  const emptyMarkerFields = BULK_PIPE_FIELDS.filter(f => f.bulk?.emptyMarker);
  const emptyMarkerNames = emptyMarkerFields.map(f => f.bulk.token).join(', ');
  const emptyMarkerChar = emptyMarkerFields[0]?.bulk?.emptyMarker || '-';

  const bannedPrefixes = BULK_PIPE_FIELDS
    .filter(f => f.key !== 'word')
    .map(f => `\`${formatBannedPrefix(f.bulk.token)}\``)
    .join(', ');

  const fieldSpecs = BULK_PIPE_FIELDS
    .map((f, idx) => `  + Cột ${idx + 1} (\`${f.bulk.token}\`): ${f.bulk.promptDesc}.`)
    .join('\n');

  return `- Cấu trúc nhóm chủ đề: Bắt đầu bằng dòng "### Tên chủ đề" (Ví dụ: ### Business & Office).
- Cấu trúc chuẩn của mỗi dòng từ vựng (${BULK_COLUMN_COUNT} cột ngăn cách bởi ĐÚNG ${BULK_PIPE_SEPARATOR_COUNT} dấu "|"):
  ${getBulkTemplateLine()}
- Chi tiết ${BULK_COLUMN_COUNT} cột:
${fieldSpecs}
- TUYỆT ĐỐI KHÔNG ghi nhãn tiền tố trong các cột (CẤM ghi ${bannedPrefixes}).
- BẮT BUỘC mỗi dòng từ vựng nằm trên ĐÚNG 1 dòng duy nhất và có ĐÚNG ${BULK_PIPE_SEPARATOR_COUNT} dấu \`|\` (${BULK_COLUMN_COUNT} cột). Nếu thiếu thông tin ở các cột tùy chọn (${emptyMarkerNames}), điền dấu \`${emptyMarkerChar}\` (không bỏ trống làm thiếu dấu \`|\`; nếu \`chú thích\` có nhiều ý so sánh thì nối trên cùng 1 dòng bằng dấu \`; \`).
- Ví dụ mẫu chuẩn 100%:
\`\`\`text
${getBulkExampleBlock()}
\`\`\``;
}

/**
 * Build a strict Vietnamese prompt asking AI to generate 5 TOEIC/workplace words
 * in the canonical bulk pipe format for a topic.
 *
 * @param {string} [topicName='Workplace Communication']
 * @returns {string}
 */
export function buildFormatWordsPrompt(topicName = 'Workplace Communication') {
  const topic = String(topicName || '').trim() || 'Workplace Communication';
  const emptyMarkerFields = BULK_PIPE_FIELDS.filter(f => f.bulk?.emptyMarker);
  const emptyMarkerNames = emptyMarkerFields.map(f => f.bulk.token).join(', ');
  const emptyMarkerChar = emptyMarkerFields[0]?.bulk?.emptyMarker || '-';

  return `Hãy gợi ý 5 từ vựng TOEIC & giao tiếp công sở về chủ đề "${topic}" đặt trong DUY NHẤT 1 khối mã \`\`\`text ... \`\`\` theo đúng chuẩn ${BULK_COLUMN_COUNT} cột ngăn cách bởi ĐÚNG ${BULK_PIPE_SEPARATOR_COUNT} dấu |:
### ${topic}
${getBulkTemplateLine()}

Yêu cầu nghiêm ngặt: KHÔNG gạch đầu dòng, KHÔNG đánh số thứ tự, KHÔNG dùng **in đậm**, KHÔNG ghi nhãn tiền tố cột, mỗi từ nằm gọn trên 1 dòng (trong cột chú thích có thể phân biệt ngắn với từ gần nghĩa và nối nhiều ý bằng \`; \`), dùng dấu \`${emptyMarkerChar}\` nếu thiếu ${emptyMarkerNames || 'thông tin tùy chọn'}. Đi thẳng vào khối mã, không chào hỏi, không dạo đầu hay kết luận.`;
}

/**
 * Build the current-word context block injected into AI Tutor system prompts.
 *
 * @param {string | object | null | undefined} currentWord
 * @param {(wordObj: object) => Record<string, string[]>} [getRelationsFn]
 * @returns {string}
 */
export function buildWordContextBlock(currentWord, getRelationsFn) {
  const isStringInput = typeof currentWord === 'string';
  const wordText = (isStringInput ? currentWord : currentWord?.word || '').trim();
  if (!wordText) return '';

  const resolvedRelations =
    !isStringInput && currentWord && typeof getRelationsFn === 'function'
      ? getRelationsFn(currentWord) || {}
      : {};

  const contextLines = [];
  for (const field of VOCAB_FIELDS) {
    if (!field.contextLabel) continue;

    if (field.type === 'list') {
      const list =
        resolvedRelations[field.key] ??
        parseRelationList(!isStringInput ? currentWord?.[field.key] : undefined);
      const formatted = formatRelationList(list);
      if (formatted) {
        contextLines.push(`- ${field.contextLabel}: ${formatted}`);
      }
      continue;
    }

    const rawVal = isStringInput
      ? field.key === 'word'
        ? wordText
        : ''
      : currentWord?.[field.key];
    const val = typeof rawVal === 'string' ? rawVal.trim() : String(rawVal ?? '').trim();
    if (val) {
      contextLines.push(`- ${field.contextLabel}: "${val}"`);
    }
  }

  return `[TỪ VỰNG HỌC VIÊN ĐANG XEM TRÊN MÀN HÌNH]:
${contextLines.join('\n')}

*LƯU Ý: Phân tích trực tiếp từ vựng này chuẩn TOEIC & Giao tiếp công việc, đi thẳng vào trọng tâm, tuyệt đối không chào hỏi hay giới thiệu rườm rà.*`;
}

/**
 * Normalize raw form/input values into a clean vocabulary entry object.
 *
 * @param {Record<string, unknown>} [rawValues={}]
 * @param {{ defaultTopic?: string, id?: string }} [options={}]
 * @returns {Record<string, unknown>}
 */
export function normalizeWordValues(rawValues = {}, { defaultTopic = 'Từ tự thêm', id } = {}) {
  const source = rawValues && typeof rawValues === 'object' ? rawValues : {};
  const normalized = id ? { id } : {};

  for (const field of VOCAB_FIELDS) {
    const raw = source[field.key];
    if (field.type === 'list') {
      normalized[field.key] = parseRelationList(raw);
    } else if (field.key === 'topic') {
      const trimmed = typeof raw === 'string' ? raw.trim() : String(raw ?? '').trim();
      normalized.topic = trimmed || defaultTopic;
    } else {
      normalized[field.key] = typeof raw === 'string' ? raw.trim() : String(raw ?? '').trim();
    }
  }

  return normalized;
}

/**
 * Build plain string initial values for vocabulary add/edit forms.
 *
 * @param {object | null | undefined} word
 * @param {(wordObj: object) => Record<string, string[]>} [getRelationsFn]
 * @returns {Record<string, string>}
 */
export function buildWordInitialValues(word, getRelationsFn) {
  const relations =
    word && typeof getRelationsFn === 'function' ? getRelationsFn(word) || {} : {};
  const initial = {};

  for (const field of VOCAB_FIELDS) {
    if (field.type === 'list') {
      initial[field.key] = formatRelationList(
        relations[field.key] ?? parseRelationList(word?.[field.key])
      );
    } else {
      initial[field.key] = word?.[field.key] || '';
    }
  }

  return initial;
}
