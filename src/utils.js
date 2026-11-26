// Date as "YYYY-MM-DD" in Indian time (not UTC, so late-night entries get the right day)
export function isoDate(d = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export const today = () => isoDate();
export const yesterday = () => isoDate(new Date(Date.now() - 86400000));

export const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

export function dayTitle(date) {
  const d = new Date(date + 'T00:00');
  const text = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  if (date === today()) return 'Today · ' + text;
  if (date === yesterday()) return 'Yesterday · ' + text;
  return text;
}

const c = (id, label, hi) => ({ id, label, hi });

export const PROJECT_TYPES = {
  construction: { label: 'House construction', hi: 'मकान निर्माण', categories: [c('material', 'Material', 'सामग्री'), c('labour', 'Labour', 'मज़दूरी'), c('contractor', 'Contractor', 'ठेकेदार'), c('transport', 'Transport', 'ढुलाई'), c('tools', 'Tools / rent', 'औज़ार / किराया'), c('fees', 'Fees / permits', 'फ़ीस / परमिट'), c('other', 'Other', 'अन्य')] },
  renovation:   { label: 'Renovation / interiors', hi: 'मरम्मत / इंटीरियर', categories: [c('material', 'Material', 'सामग्री'), c('labour', 'Labour', 'मज़दूरी'), c('furniture', 'Furniture', 'फ़र्नीचर'), c('fittings', 'Fittings & electricals', 'फ़िटिंग व बिजली'), c('transport', 'Transport', 'ढुलाई'), c('other', 'Other', 'अन्य')] },
  wedding:      { label: 'Wedding', hi: 'शादी', categories: [c('venue', 'Venue', 'स्थान'), c('catering', 'Catering', 'खानपान'), c('decor', 'Decor & tent', 'सजावट व टेंट'), c('clothes', 'Clothes & jewellery', 'कपड़े व गहने'), c('gifts', 'Gifts', 'उपहार'), c('travel', 'Travel & stay', 'यात्रा व ठहरना'), c('other', 'Other', 'अन्य')] },
  event:        { label: 'Event / function', hi: 'कार्यक्रम / समारोह', categories: [c('venue', 'Venue', 'स्थान'), c('food', 'Food', 'भोजन'), c('decor', 'Decor', 'सजावट'), c('sound', 'Sound & lights', 'साउंड व लाइट'), c('printing', 'Printing', 'छपाई'), c('other', 'Other', 'अन्य')] },
  business:     { label: 'Shop / business setup', hi: 'दुकान / व्यापार', categories: [c('rent', 'Rent & deposit', 'किराया व जमा'), c('interiors', 'Interiors', 'इंटीरियर'), c('equipment', 'Equipment', 'उपकरण'), c('stock', 'Stock', 'माल'), c('licence', 'Licences', 'लाइसेंस'), c('staff', 'Staff', 'कर्मचारी'), c('other', 'Other', 'अन्य')] },
  trip:         { label: 'Trip', hi: 'यात्रा', categories: [c('travel', 'Travel', 'यात्रा'), c('stay', 'Stay', 'ठहरना'), c('food', 'Food', 'खाना'), c('tickets', 'Tickets', 'टिकट'), c('shopping', 'Shopping', 'खरीदारी'), c('other', 'Other', 'अन्य')] },
  other:        { label: 'Other', hi: 'अन्य', categories: [c('general', 'General', 'सामान्य'), c('supplies', 'Supplies', 'सामान'), c('services', 'Services', 'सेवाएँ'), c('food', 'Food', 'खाना'), c('travel', 'Travel', 'यात्रा'), c('other', 'Other', 'अन्य')] },
};

export const categoriesFor = (type) => (PROJECT_TYPES[type] || PROJECT_TYPES.other).categories;

const ALL_CATEGORIES = Object.values(PROJECT_TYPES).flatMap((t) => t.categories);
export const categoryLabel = (id) => ALL_CATEGORIES.find((x) => x.id === id)?.label || 'Other';
export const categoryHi = (id) => ALL_CATEGORIES.find((x) => x.id === id)?.hi || 'अन्य';

// stable colour tone (1–7) for a category, so the same category always looks the same
export function categoryTone(id) {
  const order = ['material', 'venue', 'travel', 'labour', 'catering', 'food', 'contractor', 'decor', 'stay', 'transport', 'clothes', 'rent', 'tools', 'gifts', 'interiors', 'fees', 'furniture', 'equipment', 'fittings', 'sound', 'stock', 'printing', 'licence', 'staff', 'tickets', 'shopping', 'general', 'supplies', 'services'];
  const i = order.indexOf(id);
  return i === -1 ? 7 : (i % 6) + 1;
}

export const TYPE_TONE = { construction: 2, renovation: 5, wedding: 4, event: 1, business: 3, trip: 6, other: 7 };

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function shortDate(date) {
  if (!date) return '';
  if (date === today()) return 'today';
  if (date === yesterday()) return 'yesterday';
  return new Date(date + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const TYPE_ICON = {
  construction: 'home', renovation: 'brush', wedding: 'heart', event: 'sparkle',
  business: 'store', trip: 'plane', other: 'folder',
};
