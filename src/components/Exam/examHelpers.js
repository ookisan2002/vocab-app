/**
 * Shared TOEIC & Work Exam helpers
 */

export const ALLOWED_EXAM_TYPES = ['fill_blank', 'typed_recall', 'translate'];

export function filterExamTypes(enabledTypes) {
  const raw = Array.isArray(enabledTypes) ? enabledTypes : [];
  return Array.from(new Set(raw.filter((t) => ALLOWED_EXAM_TYPES.includes(t))));
}

export function sanitizeExamTypes(enabledTypes) {
  const filtered = filterExamTypes(enabledTypes);
  return filtered.length > 0 ? filtered : [...ALLOWED_EXAM_TYPES];
}

export function buildProgressiveWordHint(targetWord) {
  const tokens = String(targetWord || '').trim().split(/\s+/).filter(Boolean);
  return tokens
    .map((token) => {
      if (token.length <= 1) return token;
      if (token.length === 2) return `${token[0]} _`;
      return `${token[0]} ${'_ '.repeat(token.length - 2)}${token[token.length - 1]}`.trim();
    })
    .join('   ');
}

export function estimateToeicLevel(accuracyPct) {
  if (accuracyPct >= 90) {
    return {
      label: 'TOEIC 850+',
      level: 'Xuất sắc (Thành thạo giao tiếp công việc)',
      color: '#2ed573',
    };
  }
  if (accuracyPct >= 80) {
    return {
      label: 'TOEIC 750+',
      level: 'Tốt (Tự tin giao tiếp nơi công sở)',
      color: '#7c6af7',
    };
  }
  if (accuracyPct >= 65) {
    return {
      label: 'TOEIC 650+',
      level: 'Khá (Đáp ứng tốt công việc hằng ngày)',
      color: '#1e90ff',
    };
  }
  if (accuracyPct >= 50) {
    return {
      label: 'TOEIC 500+',
      level: 'Trung bình (Nắm được ý chính cơ bản)',
      color: '#f5a623',
    };
  }
  return {
    label: 'Cần ôn thêm',
    level: 'Cần ôn lại nghĩa và cách dùng các từ vừa thi',
    color: '#f05252',
  };
}

export function formatEstimatedLevel(estimatedBand) {
  if (!estimatedBand) return 'TOEIC 650+';
  const val = String(estimatedBand).trim();
  if (!val) return 'TOEIC 650+';
  if (val.toUpperCase().includes('TOEIC') || val === 'Cần ôn thêm') {
    return val;
  }
  if (/^\d/.test(val)) {
    return `Band ${val}`;
  }
  return val;
}
