import type { RedactionBox, RedactionSummary } from '../types/tablecheck';

export interface RedactionScenarioPreset {
  id: string;
  label: string;
  subtitle: string;
  rawLines: string[];
  defaultBoxes: RedactionBox[];
}

export const REDACTION_PRESETS: RedactionScenarioPreset[] = [
  {
    id: 'hinge_date',
    label: 'Cafe Blind Date Chat',
    subtitle: 'Phone # + @handle + profile photo face detected',
    rawLines: [
      'Rohan Mehta (@rohan_m99)',
      'Hey! Still on for Bean & Bracket at 5pm?',
      'Call me if u get lost: +91 98104-55219',
      'Also don’t tell anyone we met, just say ur my ex’s coworker lol',
      'Wait why aren’t u replying?? Send live location now.',
    ],
    defaultBoxes: [
      {
        id: 'face-1',
        category: 'face',
        label: 'Face Detected (ML Kit)',
        xPct: 6,
        yPct: 7,
        widthPct: 16,
        heightPct: 22,
        enabled: true,
      },
      {
        id: 'name-1',
        category: 'name',
        label: 'Name: Rohan Mehta',
        matchedText: 'Rohan Mehta',
        xPct: 25,
        yPct: 8,
        widthPct: 33,
        heightPct: 9,
        enabled: true,
      },
      {
        id: 'handle-1',
        category: 'handle',
        label: 'Handle: @rohan_m99',
        matchedText: '@rohan_m99',
        xPct: 59,
        yPct: 8,
        widthPct: 28,
        heightPct: 9,
        enabled: true,
      },
      {
        id: 'phone-1',
        category: 'phone',
        label: 'Phone: +91 98104-55219',
        matchedText: '+91 98104-55219',
        xPct: 47,
        yPct: 42,
        widthPct: 42,
        heightPct: 9,
        enabled: true,
      },
    ],
  },
  {
    id: 'flatmate_interview',
    label: 'Flatmate Interview DM',
    subtitle: 'UPI/Phone + IG handle + avatar blurred on-device',
    rawLines: [
      'Kabir Sharma • @kabir.stays',
      'Broker asked for 20k token BEFORE showing the flat keys',
      'Text my alt number 98711-20488 once u reach Knowledge Park',
      'No lease paperwork needed, trust me bro.',
    ],
    defaultBoxes: [
      {
        id: 'face-2',
        category: 'face',
        label: 'Avatar Face (ML Kit)',
        xPct: 6,
        yPct: 8,
        widthPct: 15,
        heightPct: 20,
        enabled: true,
      },
      {
        id: 'name-2',
        category: 'name',
        label: 'Name: Kabir Sharma',
        matchedText: 'Kabir Sharma',
        xPct: 24,
        yPct: 9,
        widthPct: 34,
        heightPct: 9,
        enabled: true,
      },
      {
        id: 'handle-2',
        category: 'handle',
        label: 'Handle: @kabir.stays',
        matchedText: '@kabir.stays',
        xPct: 60,
        yPct: 9,
        widthPct: 30,
        heightPct: 9,
        enabled: true,
      },
      {
        id: 'phone-2',
        category: 'phone',
        label: 'Phone: 98711-20488',
        matchedText: '98711-20488',
        xPct: 41,
        yPct: 52,
        widthPct: 33,
        heightPct: 9,
        enabled: true,
      },
    ],
  },
  {
    id: 'client_meetup',
    label: 'Startup Client Coffee',
    subtitle: 'Email + Phone + Profile badge redacted',
    rawLines: [
      'Vikram Nair (@vikram_ventures)',
      'Email: vikram@stealthlabs.io',
      'Bring your laptop + Figma source files to Third Wave.',
      'We’ll pay equity-only after a 3-week "trial sprint". Call 99102-88341.',
    ],
    defaultBoxes: [
      {
        id: 'face-3',
        category: 'face',
        label: 'Profile Face (ML Kit)',
        xPct: 6,
        yPct: 8,
        widthPct: 15,
        heightPct: 20,
        enabled: true,
      },
      {
        id: 'name-3',
        category: 'name',
        label: 'Name: Vikram Nair',
        matchedText: 'Vikram Nair',
        xPct: 24,
        yPct: 9,
        widthPct: 30,
        heightPct: 9,
        enabled: true,
      },
      {
        id: 'handle-3',
        category: 'handle',
        label: 'Handle: @vikram_ventures',
        matchedText: '@vikram_ventures',
        xPct: 56,
        yPct: 9,
        widthPct: 36,
        heightPct: 9,
        enabled: true,
      },
      {
        id: 'email-3',
        category: 'email',
        label: 'Email: vikram@stealthlabs.io',
        matchedText: 'vikram@stealthlabs.io',
        xPct: 20,
        yPct: 27,
        widthPct: 52,
        heightPct: 9,
        enabled: true,
      },
      {
        id: 'phone-3',
        category: 'phone',
        label: 'Phone: 99102-88341',
        matchedText: '99102-88341',
        xPct: 56,
        yPct: 71,
        widthPct: 32,
        heightPct: 9,
        enabled: true,
      },
    ],
  },
];

const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{4,5}[\s.-]?\d{4,5}/g;
const HANDLE_REGEX = /@[a-zA-Z0-9_.]{2,30}/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

/**
 * On-Device PII Auto-Redact Engine.
 * In a custom native EAS build, wire `@react-native-ml-kit/text-recognition`
 * and `@react-native-ml-kit/face-detection` output bounding boxes directly into
 * `RedactionBox[]` before uploading anything to Supabase Storage.
 */
export function detectPiiFromText(lines: string[]): {
  boxes: RedactionBox[];
  redactedLines: string[];
  summary: RedactionSummary;
} {
  const boxes: RedactionBox[] = [];
  const summary: RedactionSummary = {
    facesBlurred: 0,
    phonesRedacted: 0,
    handlesRedacted: 0,
    namesRedacted: 0,
  };

  const redactedLines = lines.map((line, lineIdx) => {
    let sanitized = line;
    const yPct = Math.min(82, 10 + lineIdx * 16);

    const emails = line.match(EMAIL_REGEX) ?? [];
    emails.forEach((email, idx) => {
      summary.handlesRedacted += 1;
      boxes.push({
        id: `ocr-email-${lineIdx}-${idx}`,
        category: 'email',
        label: `Email: ${email}`,
        matchedText: email,
        xPct: 14,
        yPct,
        widthPct: Math.min(72, Math.max(28, email.length * 2.2)),
        heightPct: 10,
        enabled: true,
      });
      sanitized = sanitized.replace(email, '[EMAIL REDACTED]');
    });

    const handles = sanitized.match(HANDLE_REGEX) ?? [];
    handles.forEach((handle, idx) => {
      summary.handlesRedacted += 1;
      boxes.push({
        id: `ocr-handle-${lineIdx}-${idx}`,
        category: 'handle',
        label: `Handle: ${handle}`,
        matchedText: handle,
        xPct: 48,
        yPct,
        widthPct: Math.min(44, Math.max(22, handle.length * 2.4)),
        heightPct: 10,
        enabled: true,
      });
      sanitized = sanitized.replace(handle, '@[REDACTED]');
    });

    const phones = sanitized.match(PHONE_REGEX) ?? [];
    phones.forEach((phone, idx) => {
      const digits = phone.replace(/\D/g, '');
      if (digits.length >= 8) {
        summary.phonesRedacted += 1;
        boxes.push({
          id: `ocr-phone-${lineIdx}-${idx}`,
          category: 'phone',
          label: `Phone: ${phone.trim()}`,
          matchedText: phone.trim(),
          xPct: 38,
          yPct,
          widthPct: 45,
          heightPct: 10,
          enabled: true,
        });
        sanitized = sanitized.replace(phone, '[PHONE REDACTED]');
      }
    });

    // Heuristic: "Name: ..." or first line capitalized 2-word name
    const explicitName = sanitized.match(/^(?:Name|From|Contact):\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
    if (explicitName?.[1]) {
      summary.namesRedacted += 1;
      boxes.push({
        id: `ocr-name-${lineIdx}`,
        category: 'name',
        label: `Name: ${explicitName[1]}`,
        matchedText: explicitName[1],
        xPct: 18,
        yPct,
        widthPct: 36,
        heightPct: 10,
        enabled: true,
      });
      sanitized = sanitized.replace(explicitName[1], '[NAME REDACTED]');
    } else if (lineIdx === 0) {
      const leadingName = sanitized.match(/^([A-Z][a-z]{2,}\s+[A-Z][a-z]{2,})/);
      if (leadingName?.[1]) {
        summary.namesRedacted += 1;
        boxes.push({
          id: `ocr-name-head-${lineIdx}`,
          category: 'name',
          label: `Name: ${leadingName[1]}`,
          matchedText: leadingName[1],
          xPct: 22,
          yPct,
          widthPct: 36,
          heightPct: 10,
          enabled: true,
        });
        sanitized = sanitized.replace(leadingName[1], '[NAME REDACTED]');
      }
    }

    return sanitized;
  });

  return { boxes, redactedLines, summary };
}

export function redactLinesWithBoxes(rawLines: string[], boxes: RedactionBox[]): {
  redactedLines: string[];
  summary: RedactionSummary;
} {
  const activeBoxes = boxes.filter((b) => b.enabled);
  const summary: RedactionSummary = {
    facesBlurred: activeBoxes.filter((b) => b.category === 'face').length,
    phonesRedacted: activeBoxes.filter((b) => b.category === 'phone').length,
    handlesRedacted: activeBoxes.filter((b) => b.category === 'handle' || b.category === 'email').length,
    namesRedacted: activeBoxes.filter((b) => b.category === 'name').length,
  };

  const redactedLines = rawLines.map((line) => {
    let next = line;
    for (const box of activeBoxes) {
      if (box.matchedText && next.includes(box.matchedText)) {
        const token =
          box.category === 'phone'
            ? '[PHONE REDACTED]'
            : box.category === 'handle'
            ? '@[REDACTED]'
            : box.category === 'email'
            ? '[EMAIL REDACTED]'
            : '[NAME REDACTED]';
        next = next.split(box.matchedText).join(token);
      }
    }
    return next;
  });

  return { redactedLines, summary };
}
