/**
 * Utilities for parsing, formatting, and retrieving word synonyms & antonyms.
 */

export const EMPTY_VALUES = new Set([
  '-',
  'none',
  'n/a',
  'na',
  'null',
  'không',
  'không có',
  'khong co',
]);

const RELATION_PREFIX_RE = /^(?:syn(?:onyms?)?|đồng\s*nghĩa|dong\s*nghia|ant(?:onyms?)?|trái\s*nghĩa|trai\s*nghia)\s*:\s*/i;

function cleanRelationToken(raw) {
  if (typeof raw !== 'string') return '';
  let s = raw.trim().replace(RELATION_PREFIX_RE, '').trim();

  let prev;
  do {
    prev = s;
    s = s.replace(/^\*\*(.+)\*\*$/, '$1').trim();
    s = s.replace(/^`(.+)`$/, '$1').trim();
    s = s.replace(/^["'“”‘’](.+)["'“”‘’]$/, '$1').trim();
  } while (s !== prev);

  return s;
}

/**
 * Parse a synonym/antonym list from an array or comma/semicolon-separated string.
 * Strips optional relation prefixes, markdown wrappers, quotes, and empty placeholders,
 * and deduplicates case-insensitively while preserving order.
 *
 * @param {string | string[] | null | undefined} value
 * @returns {string[]}
 */
export function parseRelationList(value) {
  if (!value) return [];

  const rawChunks = Array.isArray(value)
    ? value.flatMap((item) =>
        typeof item === 'string'
          ? item.replace(RELATION_PREFIX_RE, '').split(/[,;]/)
          : []
      )
    : typeof value === 'string'
      ? value.trim().replace(RELATION_PREFIX_RE, '').split(/[,;]/)
      : [];

  const result = [];
  const seen = new Set();

  for (const chunk of rawChunks) {
    const cleaned = cleanRelationToken(chunk);
    if (!cleaned) continue;

    const lower = cleaned.toLowerCase();
    if (EMPTY_VALUES.has(lower) || seen.has(lower)) continue;

    seen.add(lower);
    result.push(cleaned);
  }

  return result;
}

/**
 * Format an array of relation terms into a comma-separated display string.
 *
 * @param {string[] | null | undefined} list
 * @returns {string}
 */
export function formatRelationList(list) {
  return Array.isArray(list) ? list.filter(Boolean).join(', ') : '';
}

/**
 * Curated synonyms and antonyms mapped by DEFAULT_VOCAB document ID.
 */
export const DEFAULT_WORD_RELATIONS = {
  // Education
  doc_1: {
    synonyms: ['scholastic achievement', 'educational attainment'],
    antonyms: ['academic failure', 'poor grades'],
  },
  doc_2: {
    synonyms: ['holistic education', 'comprehensive schooling'],
    antonyms: ['narrow specialisation', 'one-sided schooling'],
  },
  doc_3: {
    synonyms: ['cultivate analytical skills', 'encourage independent thought'],
    antonyms: ['promote rote memorisation', 'discourage questioning'],
  },
  doc_4: {
    synonyms: ['continuous education', 'ongoing self-improvement'],
    antonyms: ['intellectual stagnation', 'halting learning'],
  },
  doc_5: {
    synonyms: ['high-pressure schooling', 'intense scholarly rivalry'],
    antonyms: ['relaxed learning atmosphere', 'non-competitive schooling'],
  },
  doc_6: {
    synonyms: ['cultivate patriotism', 'instill civic pride'],
    antonyms: ['erode national identity', 'breed cynicism'],
  },
  doc_7: {
    synonyms: ['collective gratitude', 'public reverence for veterans'],
    antonyms: ['historical amnesia', 'public indifference'],
  },
  doc_8: {
    synonyms: ['honour', 'commemorate'],
    antonyms: ['disrespect', 'disregard'],
  },
  doc_9: {
    synonyms: ['feasible option', 'practical substitute'],
    antonyms: ['unworkable option', 'impractical choice'],
  },
  doc_10: {
    synonyms: ['enhance self-esteem', 'build self-assurance'],
    antonyms: ['undermine confidence', 'erode self-belief'],
  },
  doc_15: {
    synonyms: ['show diplomacy', 'act discreetly'],
    antonyms: ['be blunt', 'act tactlessly'],
  },
  doc_16: {
    synonyms: ['touchy subject', 'controversial issue'],
    antonyms: ['trivial matter', 'uncontroversial subject'],
  },
  doc_21: {
    synonyms: ['compassionate', 'benevolent', 'warm-hearted'],
    antonyms: ['cruel', 'callous', 'mean-spirited'],
  },
  doc_22: {
    synonyms: ['supportive and humble', 'obliging and unpretentious'],
    antonyms: ['arrogant and aloof', 'unhelpful and pretentious'],
  },
  doc_23: {
    synonyms: ['tolerant and accessible', 'understanding and friendly'],
    antonyms: ['impatient and intimidating', 'irritable and distant'],
  },

  // Work
  doc_34: {
    synonyms: ['workplace contentment', 'career fulfillment'],
    antonyms: ['job dissatisfaction', 'workplace burnout'],
  },
  doc_35: {
    synonyms: ['professional advancement', 'upward mobility'],
    antonyms: ['career stagnation', 'demotion'],
  },
  doc_36: {
    synonyms: ['personal-professional equilibrium', 'healthy schedule balance'],
    antonyms: ['overwork', 'workaholism'],
  },
  doc_37: {
    synonyms: ['vocational reward', 'sense of purpose at work'],
    antonyms: ['professional disillusionment', 'workplace alienation'],
  },
  doc_38: {
    synonyms: ['heavy responsibilities', 'gruelling schedule'],
    antonyms: ['manageable duties', 'light workload'],
  },
  doc_39: {
    synonyms: ['face a surge of applicants', 'see a flood of candidates'],
    antonyms: ['suffer a labour shortage', 'face talent scarcity'],
  },
  doc_40: {
    synonyms: ['significant overseas capital', 'major FDI'],
    antonyms: ['capital flight', 'foreign disinvestment'],
  },
  doc_41: {
    synonyms: ['access high-paying roles', 'unlock profitable careers'],
    antonyms: ['settle for low-wage work', 'miss career prospects'],
  },

  // Technology & Social Media
  doc_42: {
    synonyms: ['digital innovation', 'technical progress'],
    antonyms: ['technological stagnation', 'obsolescence'],
  },
  doc_43: {
    synonyms: ['tech fluency', 'computer proficiency'],
    antonyms: ['digital illiteracy', 'technophobia'],
  },
  doc_44: {
    synonyms: ['simplify a workflow', 'optimise an operation'],
    antonyms: ['complicate a procedure', 'add red tape'],
  },
  doc_45: {
    synonyms: ['tech dependence', 'over-reliance on digital tools'],
    antonyms: ['self-sufficiency', 'manual independence'],
  },
  doc_46: {
    synonyms: ['technology gap', 'unequal internet access'],
    antonyms: ['universal connectivity', 'digital equity'],
  },
  doc_47: {
    synonyms: ['digital footprint', 'web visibility'],
    antonyms: ['offline anonymity', 'digital absence'],
  },
  doc_48: {
    synonyms: ['audience interaction', 'online participation'],
    antonyms: ['user apathy', 'digital disengagement'],
  },
  doc_49: {
    synonyms: ['crave approval', 'fish for compliments'],
    antonyms: ['be self-assured', 'remain indifferent to praise'],
  },
  doc_50: {
    synonyms: ['selectively edited posts', 'filtered media'],
    antonyms: ['raw footage', 'unfiltered reality'],
  },
  doc_51: {
    synonyms: ['disseminate falsehoods', 'propagate fake news'],
    antonyms: ['verify facts', 'promote accuracy'],
  },
  doc_52: {
    synonyms: ['data intrusion', 'breach of confidentiality'],
    antonyms: ['data protection', 'respect for privacy'],
  },
  doc_53: {
    synonyms: ['build a huge audience', 'amass loyal subscribers'],
    antonyms: ['lose followers', 'remain obscure'],
  },
  doc_54: {
    synonyms: ['spark widespread interest', 'draw the spotlight'],
    antonyms: ['go unnoticed', 'fail to resonate'],
  },

  // Environment & Health
  doc_55: {
    synonyms: ['ecological deterioration', 'habitat destruction'],
    antonyms: ['environmental restoration', 'ecological recovery'],
  },
  doc_56: {
    synonyms: ['eco-friendly growth', 'green progress'],
    antonyms: ['unsustainable exploitation', 'reckless depletion'],
  },
  doc_57: {
    synonyms: ['greenhouse gas emissions', 'carbon output'],
    antonyms: ['carbon neutrality', 'net-zero impact'],
  },
  doc_58: {
    synonyms: ['clean power', 'sustainable energy'],
    antonyms: ['fossil fuels', 'non-renewable resources'],
  },
  doc_59: {
    synonyms: ['promote eco-consciousness', 'educate on conservation'],
    antonyms: ['foster ecological apathy', 'ignore climate risks'],
  },
  doc_60: {
    synonyms: ['affordable green transit', 'economical low-emission travel'],
    antonyms: ['costly polluting commute', 'gas-guzzling transport'],
  },
  doc_61: {
    synonyms: ['timber harvesting', 'deforestation'],
    antonyms: ['reforestation', 'forest conservation'],
  },
  doc_62: {
    synonyms: ['inactive routine', 'couch-potato habits'],
    antonyms: ['an active lifestyle', 'vigorous living'],
  },
  doc_63: {
    synonyms: ['proactive medicine', 'early disease screening'],
    antonyms: ['reactive treatment', 'emergency-only care'],
  },
  doc_64: {
    synonyms: ['emotional health', 'mental resilience'],
    antonyms: ['psychological distress', 'mental exhaustion'],
  },
  doc_65: {
    synonyms: ['lead a balanced life', 'stay fit and well'],
    antonyms: ['neglect personal health', 'adopt harmful habits'],
  },
  doc_66: {
    synonyms: ['community medical issues', 'epidemic risks'],
    antonyms: ['population wellness', 'public health security'],
  },
  doc_67: {
    synonyms: ['older adults', 'retirees', 'pensioners'],
    antonyms: ['youth', 'juveniles', 'youngsters'],
  },
  doc_68: {
    synonyms: ['holistic treatment', 'all-round medical support'],
    antonyms: ['fragmented care', 'minimal attention'],
  },
  doc_69: {
    synonyms: ['adopt wholesome routines', 'build good practices'],
    antonyms: ['develop bad habits', 'fall into unhealthy patterns'],
  },
  doc_70: {
    synonyms: ['enhance quality of life', 'improve holistic health'],
    antonyms: ['impair vitality', 'diminish wellness'],
  },
  doc_71: {
    synonyms: ['work out consistently', 'stay physically active'],
    antonyms: ['avoid physical exertion', 'remain sedentary'],
  },
  doc_72: {
    synonyms: ['struggle to do something', 'find it hard to do'],
    antonyms: ['accomplish effortlessly', 'handle with ease'],
  },
  doc_73: {
    synonyms: ['enhance focus', 'improve cognitive sharpness'],
    antonyms: ['cloud judgment', 'cause brain fog'],
  },
  doc_74: {
    synonyms: ['enhance brain performance', 'improve memory and reasoning'],
    antonyms: ['impair mental capacity', 'accelerate cognitive decline'],
  },
  doc_75: {
    synonyms: ['graphic illustrations', 'instructional visuals'],
    antonyms: ['text-only materials', 'verbal-only lectures'],
  },
  doc_76: {
    synonyms: ['unwind and restore focus', 'decompress and recover'],
    antonyms: ['burn out', 'accumulate tension'],
  },
  doc_77: {
    synonyms: ['cultivate tranquility', 'nurture calm'],
    antonyms: ['provoke anxiety', 'stir inner turmoil'],
  },
  doc_78: {
    synonyms: ['persistent anxiety', 'long-term strain'],
    antonyms: ['lasting calm', 'emotional serenity'],
  },

  // Travel & City
  doc_81: {
    synonyms: ['expand perspective', 'widen worldview'],
    antonyms: ["narrow one's outlook", 'remain parochial'],
  },
  doc_82: {
    synonyms: ['deep local engagement', 'authentic cultural experience'],
    antonyms: ['superficial sightseeing', 'cultural isolation'],
  },
  doc_83: {
    synonyms: ['hidden gems', 'remote uncrowded spots'],
    antonyms: ['tourist traps', 'overcrowded hotspots'],
  },
  doc_84: {
    synonyms: ['unforgettable journey', 'lasting travel memory'],
    antonyms: ['forgettable trip', 'unremarkable outing'],
  },
  doc_85: {
    synonyms: ['acquire direct exposure', 'learn through practice'],
    antonyms: ['rely on hearsay', 'gain secondhand knowledge'],
  },
  doc_86: {
    synonyms: ['sustainable travel', 'nature-friendly excursions'],
    antonyms: ['mass commercial tourism', 'exploitative travel'],
  },
  doc_87: {
    synonyms: ['immerse in the outdoors', 'return to the natural world'],
    antonyms: ['remain cooped up indoors', 'stay glued to screens'],
  },
  doc_88: {
    synonyms: ['reassurance', 'mental tranquility'],
    antonyms: ['constant worry', 'apprehension'],
  },
  doc_89: {
    synonyms: ['urbanites', 'metropolitan residents'],
    antonyms: ['rural villagers', 'countryside inhabitants'],
  },
  doc_90: {
    synonyms: ['fast city expansion', 'accelerated urban growth'],
    antonyms: ['counter-urbanisation', 'rural repopulation'],
  },
  doc_91: {
    synonyms: ['vibrant metropolis', 'lively downtown hub'],
    antonyms: ['sleepy hamlet', 'quiet backwater'],
  },
  doc_92: {
    synonyms: ['tightly bonded neighbourhood', 'supportive local network'],
    antonyms: ['alienated society', 'fragmented neighbourhood'],
  },
  doc_93: {
    synonyms: ['municipal utilities and transit', 'city public works'],
    antonyms: ['undeveloped terrain', 'lacking public facilities'],
  },
  doc_94: {
    synonyms: ['steep living expenses', 'expensive lifestyle overhead'],
    antonyms: ['affordable living', 'low living expenses'],
  },
  doc_95: {
    synonyms: ['protect historic character', 'conserve classic facades'],
    antonyms: ['demolish heritage buildings', 'replace with sterile concrete'],
  },
  doc_96: {
    synonyms: ['deep cultural legacy', 'storied history'],
    antonyms: ['cultural rootlessness', 'historical poverty'],
  },
  doc_97: {
    synonyms: ['stimulate regional commerce', 'revitalise local business'],
    antonyms: ['depress local trade', 'trigger economic downturn'],
  },
  doc_98: {
    synonyms: ['patronise neighbourhood shops', 'buy local'],
    antonyms: ['boycott local vendors', 'favour only foreign chains'],
  },
  doc_99: {
    synonyms: ['attract visitors', 'promote travel demand'],
    antonyms: ['deter tourists', 'curb travel inflows'],
  },
  doc_100: {
    synonyms: ['run-down buildings', 'crumbling edifices'],
    antonyms: ['well-maintained buildings', 'newly restored landmarks'],
  },
  doc_102: {
    synonyms: ['metropolis', 'conurbation', 'municipality'],
    antonyms: ['countryside', 'rural village'],
  },
  doc_104: {
    synonyms: ['make ends meet', 'support oneself financially'],
    antonyms: ['live off handouts', 'remain unemployed'],
  },
  doc_105: {
    synonyms: ['quality of life', 'material well-being'],
    antonyms: ['deprivation', 'poverty'],
  },
  doc_106: {
    synonyms: ['commotion', 'fast-paced activity'],
    antonyms: ['serenity', 'peace and quiet'],
  },
  doc_107: {
    synonyms: ['yearn deeply for home', 'feel acute nostalgia'],
    antonyms: ['adapt effortlessly', 'feel right at home'],
  },
  doc_110: {
    synonyms: ['green city design', 'eco-conscious zoning'],
    antonyms: ['unplanned urban sprawl', 'chaotic development'],
  },

  // Family & Friends
  doc_112: {
    synonyms: ['kinship ties', 'domestic affection'],
    antonyms: ['family estrangement', 'domestic alienation'],
  },
  doc_113: {
    synonyms: ['meaningful moments together', 'undivided attention'],
    antonyms: ['distracted interaction', 'neglect'],
  },
  doc_114: {
    synonyms: ['devoted to kin', 'home-centred'],
    antonyms: ['self-centred', 'career-obsessed'],
  },
  doc_115: {
    synonyms: ['generation gap', 'cross-generational divide'],
    antonyms: ['intergenerational harmony', 'shared generational outlook'],
  },
  doc_116: {
    synonyms: ['offer comfort', 'stand by someone'],
    antonyms: ['withhold empathy', 'leave emotionally isolated'],
  },
  doc_117: {
    synonyms: ['forge genuine relationships', 'cultivate deep ties'],
    antonyms: ['keep superficial acquaintances', 'stay socially detached'],
  },
  doc_121: {
    synonyms: ['reliable safety net', 'trusted circle'],
    antonyms: ['social isolation', 'lack of backup'],
  },
  doc_122: {
    synonyms: ['authentic companionship', 'true camaraderie'],
    antonyms: ['fair-weather friendship', 'superficial acquaintance'],
  },
  doc_123: {
    synonyms: ['shared empathy', 'reciprocal insight'],
    antonyms: ['miscommunication', 'mutual distrust'],
  },
  doc_124: {
    synonyms: ['common hobbies', 'mutual passions'],
    antonyms: ['divergent tastes', 'clashing preferences'],
  },
  doc_125: {
    synonyms: ['sustain a bond', 'keep in touch'],
    antonyms: ['drift apart', 'sever ties'],
  },
  doc_128: {
    synonyms: ['establish trust', 'connect warmly'],
    antonyms: ['create friction', 'alienate someone'],
  },
  doc_129: {
    synonyms: ['steep cost', 'exorbitant price'],
    antonyms: ['bargain price', 'affordable rate'],
  },
  doc_130: {
    synonyms: ['emotional worth', 'personal significance'],
    antonyms: ['purely monetary value', 'disposable worth'],
  },

  // Money, Shopping & Food
  doc_134: {
    synonyms: ['economic security', 'fiscal soundness'],
    antonyms: ['financial instability', 'insolvency'],
  },
  doc_135: {
    synonyms: ['discretionary earnings', 'after-tax spare cash'],
    antonyms: ['fixed living costs', 'financial deficit'],
  },
  doc_136: {
    synonyms: ['budget prudently', 'avoid overspending'],
    antonyms: ["live beyond one's means", 'splurge recklessly'],
  },
  doc_137: {
    synonyms: ['monetary strain', 'economic hardship'],
    antonyms: ['financial relief', 'economic surplus'],
  },
  doc_138: {
    synonyms: ['household expenditure', 'retail demand'],
    antonyms: ['consumer frugality', 'spending freeze'],
  },
  doc_139: {
    synonyms: ['shopping habits', 'purchasing patterns'],
    antonyms: ['producer strategy', 'supply-side policy'],
  },
  doc_140: {
    synonyms: ['spontaneous shopping', 'unplanned purchasing'],
    antonyms: ['deliberate budgeting', 'planned purchasing'],
  },
  doc_141: {
    synonyms: ['cost-effectiveness', 'good bang for the buck'],
    antonyms: ['rip-off', 'poor return on cost'],
  },
  doc_142: {
    synonyms: ['customer retention', 'brand devotion'],
    antonyms: ['brand switching', 'customer churn'],
  },
  doc_143: {
    synonyms: ['e-commerce', 'digital shopping'],
    antonyms: ['brick-and-mortar retail', 'in-store shopping'],
  },
  doc_144: {
    synonyms: ['nutritious eating plan', 'well-proportioned nutrition'],
    antonyms: ['malnutrition', 'junk-food diet'],
  },
  doc_145: {
    synonyms: ['packaged convenience food', 'ultra-processed fare'],
    antonyms: ['whole foods', 'fresh organic produce'],
  },
  doc_146: {
    synonyms: ['eating patterns', 'nutritional routines'],
    antonyms: ['erratic fasting', 'unstructured eating'],
  },
  doc_147: {
    synonyms: ['homemade dishes', 'freshly prepared food'],
    antonyms: ['takeaway fast food', 'ready-made meals'],
  },
  doc_148: {
    synonyms: ['rising dietary consciousness', 'increased health literacy'],
    antonyms: ['nutritional ignorance', 'dietary apathy'],
  },

  // Culture, Crime, Government, Media, Art, Books, Sports, Advertising, Jobs & Globalisation
  doc_149: {
    synonyms: ['ancestral legacy', 'traditional patrimony'],
    antonyms: ['cultural erasure', 'modern uniformity'],
  },
  doc_150: {
    synonyms: ['uphold ancestral customs', 'safeguard heritage norms'],
    antonyms: ['abandon traditions', 'erode cultural norms'],
  },
  doc_151: {
    synonyms: ['ethnic distinctiveness', 'collective heritage sense'],
    antonyms: ['cultural assimilation', 'loss of identity'],
  },
  doc_153: {
    synonyms: ['multiculturalism', 'cultural pluralism'],
    antonyms: ['cultural homogeneity', 'monoculture'],
  },
  doc_154: {
    synonyms: ['heritage festival', 'traditional festivity'],
    antonyms: ['secular routine', 'cultural suppression'],
  },
  doc_155: {
    synonyms: ['unite communities', 'foster solidarity'],
    antonyms: ['divide people', 'sow discord'],
  },
  doc_156: {
    synonyms: ['honour a milestone', 'observe a historic event'],
    antonyms: ['overlook a milestone', 'forget history'],
  },
  doc_157: {
    synonyms: ['time-honoured custom', 'age-old practice'],
    antonyms: ['fleeting fad', 'modern novelty'],
  },
  doc_159: {
    synonyms: ['offence deterrence', 'public safety measures'],
    antonyms: ['lawlessness', 'criminal neglect'],
  },
  doc_160: {
    synonyms: ['policing', 'justice authorities'],
    antonyms: ['vigilantism', 'anarchy'],
  },
  doc_161: {
    synonyms: ['youth offending', 'underage crime'],
    antonyms: ['law-abiding youth', 'civic compliance'],
  },
  doc_162: {
    synonyms: ['reform criminals', 'reintegrate former inmates'],
    antonyms: ['ostracise ex-convicts', 'neglect reform'],
  },
  doc_163: {
    synonyms: ['preventive impact', 'discouraging influence'],
    antonyms: ['encouragement', 'incentive to offend'],
  },
  doc_165: {
    synonyms: ['state regulation', 'policy interference'],
    antonyms: ['laissez-faire', 'market deregulation'],
  },
  doc_166: {
    synonyms: ['government spending', 'state outlay'],
    antonyms: ['fiscal austerity', 'budget cuts'],
  },
  doc_167: {
    synonyms: ['distribute funds', 'apportion assets'],
    antonyms: ['withhold funding', 'misappropriate resources'],
  },
  doc_168: {
    synonyms: ['enforce sound measures', 'execute impactful reforms'],
    antonyms: ['stall legislation', 'enact flawed rules'],
  },
  doc_169: {
    synonyms: ['public assistance', 'social safety net'],
    antonyms: ['social neglect', 'unregulated poverty'],
  },
  doc_170: {
    synonyms: ['mainstream press', 'broadcast communications'],
    antonyms: ['private correspondence', 'word-of-mouth'],
  },
  doc_171: {
    synonyms: ['press reporting', 'news exposure'],
    antonyms: ['media blackout', 'censorship'],
  },
  doc_172: {
    synonyms: ['popular opinion', 'collective viewpoint'],
    antonyms: ['private conviction', 'verified fact'],
  },
  doc_173: {
    synonyms: ['exaggerate headlines', 'dramatise news'],
    antonyms: ['report objectively', 'understate facts'],
  },
  doc_174: {
    synonyms: ['media independence', 'editorial liberty'],
    antonyms: ['state censorship', 'press suppression'],
  },
  doc_175: {
    synonyms: ['creative outlet', 'aesthetic representation'],
    antonyms: ['creative censorship', 'artistic conformity'],
  },
  doc_176: {
    synonyms: ['symbolic importance', 'heritage value'],
    antonyms: ['cultural irrelevance', 'triviality'],
  },
  doc_178: {
    synonyms: ['modern visual art', 'avant-garde works'],
    antonyms: ['classical art', 'traditional antiquity'],
  },
  doc_179: {
    synonyms: ['spark creativity', 'inspire original thought'],
    antonyms: ['stifle creativity', 'dull the mind'],
  },
  doc_180: {
    synonyms: ['cultivate regular reading', 'embrace literature'],
    antonyms: ['neglect books', 'avoid reading'],
  },
  doc_181: {
    synonyms: ['broaden expertise', 'deepen intellectual grasp'],
    antonyms: ['remain ignorant', 'stagnate intellectually'],
  },
  doc_183: {
    synonyms: ['written classics', 'published literature'],
    antonyms: ['oral folklore', 'ephemeral tabloids'],
  },
  doc_184: {
    synonyms: ['seek escapism', 'unwind from daily stress'],
    antonyms: ['confront harsh facts', 'stay grounded'],
  },
  doc_185: {
    synonyms: ['athletic conditioning', 'bodily stamina'],
    antonyms: ['physical frailty', 'deconditioning'],
  },
  doc_186: {
    synonyms: ['camaraderie', 'collective morale'],
    antonyms: ['selfish rivalry', 'internal discord'],
  },
  doc_187: {
    synonyms: ['organised athletics', 'tournament competition'],
    antonyms: ['casual recreation', 'non-competitive leisure'],
  },
  doc_189: {
    synonyms: ['cultivate grit', 'strengthen adaptability'],
    antonyms: ['become fragile', 'crumble under pressure'],
  },
  doc_190: {
    synonyms: ['buyer literacy', 'informed purchasing'],
    antonyms: ['consumer gullibility', 'buyer ignorance'],
  },
  doc_191: {
    synonyms: ['intended demographic', 'key market segment'],
    antonyms: ['general public', 'non-target group'],
  },
  doc_192: {
    synonyms: ['sway buyer choices', 'drive consumer demand'],
    antonyms: ['fail to persuade', 'deter buyers'],
  },
  doc_193: {
    synonyms: ['brand recall', 'market visibility'],
    antonyms: ['brand obscurity', 'anonymity'],
  },
  doc_194: {
    synonyms: ['deceptive marketing', 'false claims'],
    antonyms: ['transparent marketing', 'truthful promotion'],
  },
  doc_195: {
    synonyms: ['income prospects', 'salary ceiling'],
    antonyms: ['wage stagnation', 'limited income scope'],
  },
  doc_196: {
    synonyms: ['monetary reward', 'cash bonus'],
    antonyms: ['financial penalty', 'unpaid obligation'],
  },
  doc_197: {
    synonyms: ['job outlook', 'advancement opportunities'],
    antonyms: ['dead-end path', 'bleak employment outlook'],
  },
  doc_198: {
    synonyms: ['employment stability', 'tenure'],
    antonyms: ['job precarity', 'layoff risk'],
  },
  doc_199: {
    synonyms: ['financial self-reliance', 'fiscal autonomy'],
    antonyms: ['financial dependency', 'economic reliance'],
  },
  doc_200: {
    synonyms: ['intercultural dialogue', 'global cultural sharing'],
    antonyms: ['cultural insularity', 'xenophobia'],
  },
  doc_201: {
    synonyms: ['global commerce', 'cross-border exchange'],
    antonyms: ['protectionism', 'economic autarky'],
  },
  doc_202: {
    synonyms: ['worldwide market interdependence', 'economic globalisation'],
    antonyms: ['economic isolationism', 'market fragmentation'],
  },
};

/**
 * Retrieve resolved synonyms and antonyms for a vocabulary entry.
 * Uses user-provided/custom fields when explicitly defined on the object,
 * otherwise falls back to curated DEFAULT_WORD_RELATIONS by id.
 *
 * @param {object | null | undefined} wordObj
 * @returns {{ synonyms: string[], antonyms: string[] }}
 */
export function getWordRelations(wordObj) {
  if (!wordObj) {
    return { synonyms: [], antonyms: [] };
  }

  const defaults = DEFAULT_WORD_RELATIONS[wordObj.id];

  const synonyms =
    wordObj.synonyms !== undefined
      ? parseRelationList(wordObj.synonyms)
      : defaults?.synonyms || [];

  const antonyms =
    wordObj.antonyms !== undefined
      ? parseRelationList(wordObj.antonyms)
      : defaults?.antonyms || [];

  return { synonyms, antonyms };
}
