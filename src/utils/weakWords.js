const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'to',
  'of',
  'in',
  'on',
  'for',
  'and',
  'or',
  'sb',
  'sth',
  "one's",
]);

export const TOEIC_CONFUSABLE_PAIRS = [
  {
    terms: ['affect', 'effect'],
    tip: 'affect (v: tác động) ≠ effect (n: kết quả, ảnh hưởng)',
  },
  {
    terms: ['confirm', 'conform'],
    tip: 'confirm (xác nhận lại) ≠ conform (tuân theo quy chuẩn)',
  },
  {
    terms: ['compliment', 'complement'],
    tip: 'compliment (khen ngợi) ≠ complement (bổ sung hoàn thiện)',
  },
  {
    terms: ['economic', 'economical'],
    tip: 'economic (thuộc kinh tế) ≠ economical (tiết kiệm chi phí)',
  },
  {
    terms: ['ensure', 'assure', 'insure'],
    tip: 'ensure (đảm bảo việc gì) · assure (trấn an ai) · insure (bảo hiểm)',
  },
  {
    terms: ['adopt', 'adapt'],
    tip: 'adopt (áp dụng / nhận nuôi) ≠ adapt (thích nghi / điều chỉnh)',
  },
  {
    terms: ['accept', 'except'],
    tip: 'accept (chấp nhận) ≠ except (ngoại trừ)',
  },
  {
    terms: ['efficient', 'effective'],
    tip: 'efficient (tốn ít công sức/thời gian) ≠ effective (đạt kết quả mong muốn)',
  },
  {
    terms: ['principal', 'principle'],
    tip: 'principal (chính / hiệu trưởng / tiền gốc) ≠ principle (nguyên tắc)',
  },
  {
    terms: ['personnel', 'personal'],
    tip: 'personnel (nhân sự công ty) ≠ personal (cá nhân riêng tư)',
  },
  {
    terms: ['stationary', 'stationery'],
    tip: 'stationary (đứng yên) ≠ stationery (văn phòng phẩm)',
  },
  {
    terms: ['rise', 'raise'],
    tip: 'rise (tự tăng, không tân ngữ) ≠ raise (nâng lên/tăng lương, có tân ngữ)',
  },
  {
    terms: ['borrow', 'lend'],
    tip: 'borrow (mượn từ ai) ≠ lend (cho ai mượn)',
  },
  {
    terms: ['lose', 'loose'],
    tip: 'lose (đánh mất / thua) ≠ loose (lỏng lẻo)',
  },
  {
    terms: ['advice', 'advise'],
    tip: 'advice (danh từ: lời khuyên) ≠ advise (động từ: khuyên bảo)',
  },
  {
    terms: ['considerate', 'considerable'],
    tip: 'considerate (chu đáo) ≠ considerable (đáng kể, lớn)',
  },
  {
    terms: ['sensitive', 'sensible'],
    tip: 'sensitive (nhạy cảm) ≠ sensible (hợp lý, biết điều)',
  },
  {
    terms: ['expand', 'expend'],
    tip: 'expand (mở rộng quy mô) ≠ expend (chi tiêu, tiêu tốn)',
  },
  {
    terms: ['continuous', 'continual'],
    tip: 'continuous (liên tục không ngừng) ≠ continual (lặp đi lặp lại có ngắt quãng)',
  },
  {
    terms: ['former', 'formal'],
    tip: 'former (trước đây / cái trước) ≠ formal (trang trọng / chính thức)',
  },
  {
    terms: ['cost-effective', 'hefty'],
    tip: 'cost-effective (hiệu quả chi phí) ≠ hefty (đắt đỏ / nặng ký)',
  },
  {
    terms: ['career', 'progression', 'prospects'],
    tip: 'career progression (lộ trình thăng tiến hiện tại) ≠ career prospects (triển vọng nghề nghiệp tương lai)',
  },
  {
    terms: ['satisfaction', 'security'],
    tip: 'job satisfaction (hài lòng công việc) ≠ job security (độ ổn định việc làm)',
  },
  {
    terms: ['stability', 'income', 'burden'],
    tip: 'phân biệt nhóm tài chính (financial stability ổn định ≠ financial burden gánh nặng ≠ disposable income thu nhập khả dụng)',
  },
  {
    terms: ['spending', 'expenditure', 'behaviour', 'behavior'],
    tip: 'consumer spending (chi tiêu người tiêu dùng) ≠ public expenditure (chi tiêu công)',
  },
  {
    terms: ['access', 'excess'],
    tip: 'access (quyền truy cập / tiếp cận) ≠ excess (sự dư thừa / vượt mức)',
  },
  {
    terms: ['proceed', 'precede'],
    tip: 'proceed (tiếp tục tiến hành) ≠ precede (xảy ra / đi trước)',
  },
  {
    terms: ['eligible', 'illegible'],
    tip: 'eligible (đủ điều kiện) ≠ illegible (khó đọc, chữ viết mờ)',
  },
];

export function isWeakWord(wordState) {
  return Boolean((wordState?.weakScore || 0) > 0);
}

export function isRepeatedlyMissed(wordState) {
  return Boolean((wordState?.wrongCount || 0) >= 2 && (wordState?.weakScore || 0) > 0);
}

function normalizePhrase(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\//g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTokens(text, splitHyphen = true) {
  const normalized = normalizePhrase(text);
  if (!normalized) return [];
  const pattern = splitHyphen ? /[\s/-]+/ : /[\s/]+/;
  return normalized
    .split(pattern)
    .map(t => t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
    .filter(Boolean);
}

function getWordTokenInfo(text) {
  const phrase = normalizePhrase(text);
  const spaceTokens = extractTokens(text, false);
  const splitTokens = extractTokens(text, true);
  const allMatchKeys = new Set([phrase, ...spaceTokens, ...splitTokens].filter(Boolean));
  const contentTokens = new Set(
    splitTokens.filter(t => t.length >= 2 && !STOP_WORDS.has(t))
  );
  return { phrase, splitTokens, allMatchKeys, contentTokens };
}

function getBigrams(str) {
  const bigrams = new Map();
  if (!str || str.length < 2) return bigrams;
  for (let i = 0; i < str.length - 1; i++) {
    const bg = str.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
  }
  return bigrams;
}

function diceBigramSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigramsA = getBigrams(a);
  const bigramsB = getBigrams(b);
  let intersection = 0;
  for (const [bg, countA] of bigramsA.entries()) {
    const countB = bigramsB.get(bg) || 0;
    intersection += Math.min(countA, countB);
  }
  const total = (a.length - 1) + (b.length - 1);
  return total > 0 ? (2 * intersection) / total : 0;
}

function findMatchingConfusableEntries(tokenInfo) {
  const matches = [];
  for (let i = 0; i < TOEIC_CONFUSABLE_PAIRS.length; i++) {
    const entry = TOEIC_CONFUSABLE_PAIRS[i];
    if (entry.terms.some(term => tokenInfo.allMatchKeys.has(term))) {
      matches.push({ index: i, entry });
    }
  }
  return matches;
}

function shuffleCopy(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function findConfusableTip(targetWord, allWords = []) {
  if (!targetWord?.word || !String(targetWord.word).trim()) return null;

  const targetInfo = getWordTokenInfo(targetWord.word);
  if (!targetInfo.phrase) return null;

  const toeicMatches = findMatchingConfusableEntries(targetInfo);
  if (toeicMatches.length > 0) {
    return { type: 'toeic', tip: toeicMatches[0].entry.tip };
  }

  let best = null;
  let bestScore = 0;
  const isTargetShort = targetInfo.splitTokens.length <= 3;

  for (const candidate of allWords || []) {
    if (!candidate || candidate.id === targetWord.id || !candidate.word) continue;
    const candInfo = getWordTokenInfo(candidate.word);
    if (!candInfo.phrase || candInfo.phrase === targetInfo.phrase) continue;

    let sharedCount = 0;
    for (const token of targetInfo.contentTokens) {
      if (candInfo.contentTokens.has(token)) {
        sharedCount += 1;
      }
    }

    const bigramSim = diceBigramSimilarity(targetInfo.phrase, candInfo.phrase);
    const isShortPair = isTargetShort && candInfo.splitTokens.length <= 3;

    let score = sharedCount * 4;
    if (isShortPair && bigramSim >= 0.45) {
      score += 3 + bigramSim;
    } else {
      score += bigramSim * 2;
    }

    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  if (best && bestScore >= 3) {
    return {
      type: 'deck',
      siblingWord: best.word,
      siblingVi: best.vi || '',
      tip: `Dễ nhầm với "${best.word}" (${best.vi || ''})`,
    };
  }

  return null;
}

export function selectSmartDistractors(
  targetWord,
  allWords = [],
  count = 3,
  prioritizeConfusable = false
) {
  const others = (allWords || []).filter(w => w && w.id !== targetWord?.id);
  if (others.length === 0 || count <= 0) return [];

  if (!prioritizeConfusable || !targetWord?.word) {
    return shuffleCopy(others).slice(0, count);
  }

  const targetInfo = getWordTokenInfo(targetWord.word);
  const targetGroupIndices = new Set(
    findMatchingConfusableEntries(targetInfo).map(m => m.index)
  );

  const scored = others.map(candidate => {
    const candInfo = getWordTokenInfo(candidate.word);
    let score = 0;

    if (targetGroupIndices.size > 0) {
      const candMatches = findMatchingConfusableEntries(candInfo);
      if (candMatches.some(m => targetGroupIndices.has(m.index))) {
        score += 5;
      }
    }

    let sharedCount = 0;
    for (const token of targetInfo.contentTokens) {
      if (candInfo.contentTokens.has(token)) {
        sharedCount += 1;
      }
    }
    score += sharedCount * 4;

    if (targetWord.topic && candidate.topic === targetWord.topic) {
      score += 3;
    }

    score += diceBigramSimilarity(targetInfo.phrase, candInfo.phrase) * 3;

    return { word: candidate, score, tie: Math.random() };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.tie - b.tie;
  });

  const poolSize = Math.min(others.length, Math.max(count * 2, count));
  const pool = scored.slice(0, poolSize).map(item => item.word);
  return shuffleCopy(pool).slice(0, count);
}
