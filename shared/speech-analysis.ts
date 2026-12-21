export interface SpeechDeliveryMetrics {
  wordCount: number;
  durationSeconds: number;
  wordsPerMinute: number;
  paceLabel: 'too_slow' | 'ideal' | 'too_fast';
  paceAdvice: string;
  fillerCount: number;
  fillerBreakdown: Array<{ phrase: string; count: number }>;
  iCount: number;
  weCount: number;
  ownershipRatio: number; // 0..100 share of "I" vs ("I"+"we")
  hedgeCount: number;
  hedgesFound: string[];
  starSignals: {
    situation: boolean;
    task: boolean;
    action: boolean;
    result: boolean;
  };
  starScore: number; // 0..4
  concisenessLabel: 'too_brief' | 'ideal' | 'long';
}

const FILLER_PHRASES = [
  'you know',
  'i mean',
  'sort of',
  'kind of',
  'basically',
  'literally',
  'actually',
  'um',
  'uh',
  'er',
  'ah',
  'like',
];

const HEDGE_PHRASES = [
  'maybe',
  'probably',
  'i guess',
  'not sure',
  'i think maybe',
  'just tried',
  'a little bit',
  'somewhat',
];

/**
 * Pure, transparent speech-transcript analyzer for HR voice coaching.
 * Analyzes ONLY objective text/timing signals — never facial expression or vocal emotion.
 */
export function analyzeSpeechTranscript(
  transcript: string,
  durationSeconds: number
): SpeechDeliveryMetrics {
  const cleaned = transcript.trim();
  const lower = cleaned.toLowerCase();
  const words = cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const safeDuration = Math.max(1, Math.round(durationSeconds || (wordCount / 2.2)));
  const wordsPerMinute = wordCount > 0 ? Math.round((wordCount / safeDuration) * 60) : 0;

  let paceLabel: SpeechDeliveryMetrics['paceLabel'] = 'ideal';
  let paceAdvice = 'Balanced, easy-to-follow HR speaking pace (~115–155 WPM).';
  if (wordsPerMinute > 165) {
    paceLabel = 'too_fast';
    paceAdvice = 'Slightly fast — pause briefly after key points so the interviewer can absorb your answer.';
  } else if (wordsPerMinute > 0 && wordsPerMinute < 105) {
    paceLabel = 'too_slow';
    paceAdvice = 'Measured pace — slightly smoother flow between points can help keep energy up.';
  } else if (wordsPerMinute === 0) {
    paceLabel = 'too_slow';
    paceAdvice = 'No spoken words detected yet.';
  }

  // Filler counting
  const fillerBreakdown: Array<{ phrase: string; count: number }> = [];
  let fillerCount = 0;
  for (const phrase of FILLER_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    const matches = lower.match(regex);
    if (matches && matches.length > 0) {
      fillerCount += matches.length;
      fillerBreakdown.push({ phrase, count: matches.length });
    }
  }
  fillerBreakdown.sort((a, b) => b.count - a.count);

  // Ownership ratio ("I" vs "we")
  const iMatches = lower.match(/\b(i|i'm|i've|i'd|my|myself)\b/g) || [];
  const weMatches = lower.match(/\b(we|we're|we've|our|ours)\b/g) || [];
  const iCount = iMatches.length;
  const weCount = weMatches.length;
  const ownershipRatio =
    iCount + weCount > 0 ? Math.round((iCount / (iCount + weCount)) * 100) : 50;

  // Hedge phrasing
  const hedgesFound = HEDGE_PHRASES.filter((h) =>
    new RegExp(`\\b${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower)
  );

  // STAR structure cues
  const starSignals = {
    situation: /\b(when|during|at|in my|while|project|internship|semester|college|team|last year|situation|time)\b/i.test(lower),
    task: /\b(needed|goal|responsibility|assigned|task|challenge|problem|deadline|issue|expected|had to)\b/i.test(lower),
    action: /\b(i\s+(built|created|fixed|led|organized|designed|debugged|suggested|coordinated|implemented|asked|reviewed|tested|decided|spoke|planned)|action|first|then|step)\b/i.test(lower),
    result: /\b(result|outcome|learned|improved|resolved|finished|delivered|completed|succeeded|feedback|helped|reduced|now i)\b/i.test(lower),
  };
  const starScore = Object.values(starSignals).filter(Boolean).length;

  let concisenessLabel: SpeechDeliveryMetrics['concisenessLabel'] = 'ideal';
  if (safeDuration < 20 || wordCount < 35) concisenessLabel = 'too_brief';
  else if (safeDuration > 110 || wordCount > 240) concisenessLabel = 'long';

  return {
    wordCount,
    durationSeconds: safeDuration,
    wordsPerMinute,
    paceLabel,
    paceAdvice,
    fillerCount,
    fillerBreakdown,
    iCount,
    weCount,
    ownershipRatio,
    hedgeCount: hedgesFound.length,
    hedgesFound,
    starSignals,
    starScore,
    concisenessLabel,
  };
}
