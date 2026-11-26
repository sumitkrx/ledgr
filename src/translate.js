import { updateDoc } from 'firebase/firestore';
import { expenseDoc } from './firebase';

// true if the text contains Devanagari (Hindi) letters
const hasHindi = (text) => /[\u0900-\u097F]/.test(text);

// Google Translate's free web endpoint (main)
async function google(text, from, to) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Google Translate failed: ' + res.status);
  const data = await res.json();
  return data[0].map((part) => part[0]).join(''); // long text comes back in pieces
}

// MyMemory free API (backup)
async function myMemory(text, from, to) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.responseStatus !== 200) throw new Error('MyMemory failed: ' + data.responseDetails);
  return data.responseData.translatedText;
}

async function translate(text, from, to) {
  try {
    return await google(text, from, to);
  } catch (e) {
    console.warn('Google failed, trying MyMemory', e);
    return await myMemory(text, from, to);
  }
}

// Returns both languages for one piece of text: { hi, en }
export async function hindiAndEnglish(text) {
  text = (text || '').trim();
  if (!text) return { hi: '', en: '' };
  if (hasHindi(text)) return { hi: text, en: await translate(text, 'hi', 'en') };
  return { hi: await translate(text, 'en', 'hi'), en: text };
}

export async function translateExpense(projectId, id, x) {
  const [desc, party, note] = await Promise.all([
    hindiAndEnglish(x.desc),
    hindiAndEnglish(x.party),
    hindiAndEnglish(x.note),
  ]);
  await updateDoc(expenseDoc(projectId, id), {
    descHi: desc.hi, descEn: desc.en, partyHi: party.hi, noteHi: note.hi, translated: true,
  });
}
