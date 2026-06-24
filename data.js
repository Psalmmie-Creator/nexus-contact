// ============================================================
// SEED DATA
// ============================================================

const AVATAR_PALETTES = [
  ['#FF5A36', '#FF8A65'], // coral
  ['#2D5F4C', '#5C9C81'], // forest
  ['#C98A2C', '#E0B25C'], // ochre
  ['#2C7A7B', '#5FAEAE'], // teal
  ['#7A4FB5', '#A98BD6'], // plum
  ['#2563A8', '#6FA3D8'], // denim
];

function paletteForName(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

function initialsForName(first, last) {
  return ((first?.[0] || '') + (last?.[0] || '')).toUpperCase() || '?';
}

const SEED_CONTACTS = [
  { firstName: 'Adaeze', lastName: 'Nwosu', phone: '+234 802 555 0142', email: 'adaeze.nwosu@gmail.com', city: 'Enugu', state: 'Enugu State', country: 'Nigeria', favorite: true, addedDaysAgo: 1 },
  { firstName: 'Tunde', lastName: 'Bakare', phone: '+234 705 555 0198', email: 'tunde.b@outlook.com', city: 'Lagos', state: 'Lagos State', country: 'Nigeria', favorite: true, addedDaysAgo: 1 },
  { firstName: 'Chiamaka', lastName: 'Okeke', phone: '+234 813 555 0277', email: 'chiamaka.okeke@yahoo.com', city: 'Onitsha', state: 'Anambra State', country: 'Nigeria', favorite: false, addedDaysAgo: 2 },
  { firstName: 'Bashir', middleName: 'Lawal', lastName: 'Suleiman', phone: '+234 906 555 0310', email: 'b.suleiman@mail.com', city: 'Kano', state: 'Kano State', country: 'Nigeria', favorite: false, addedDaysAgo: 3 },
  { firstName: 'Funmilayo', lastName: 'Adeyemi', phone: '+234 701 555 0455', altPhone: '+234 802 555 0456', email: 'funmi.adeyemi@gmail.com', city: 'Ibadan', state: 'Oyo State', country: 'Nigeria', favorite: true, addedDaysAgo: 4 },
  { firstName: 'Emeka', lastName: 'Eze', phone: '+234 815 555 0521', email: 'emeka.eze@gmail.com', city: 'Enugu', state: 'Enugu State', country: 'Nigeria', favorite: false, addedDaysAgo: 6 },
  { firstName: 'Aisha', lastName: 'Mohammed', phone: '+234 909 555 0633', email: 'aisha.m@hotmail.com', city: 'Abuja', state: 'FCT', country: 'Nigeria', favorite: true, addedDaysAgo: 7 },
  { firstName: 'Obinna', lastName: 'Chukwu', phone: '+234 803 555 0744', email: 'obinna.chukwu@gmail.com', city: 'Port Harcourt', state: 'Rivers State', country: 'Nigeria', favorite: false, addedDaysAgo: 9 },
  { firstName: 'Ngozi', lastName: 'Eze', phone: '+234 706 555 0855', email: 'ngozi.eze@gmail.com', city: 'Awka', state: 'Anambra State', country: 'Nigeria', favorite: false, addedDaysAgo: 11 },
  { firstName: 'Yusuf', lastName: 'Garba', phone: '+234 814 555 0966', email: 'yusuf.garba@gmail.com', city: 'Kaduna', state: 'Kaduna State', country: 'Nigeria', favorite: false, addedDaysAgo: 14 },
  { firstName: 'Blessing', lastName: 'Okonkwo', phone: '+234 902 555 1077', email: 'blessing.ok@gmail.com', city: 'Enugu', state: 'Enugu State', country: 'Nigeria', favorite: true, addedDaysAgo: 16 },
  { firstName: 'Ifeanyi', lastName: 'Obi', phone: '+234 805 555 1188', email: 'ifeanyi.obi@gmail.com', city: 'Owerri', state: 'Imo State', country: 'Nigeria', favorite: false, addedDaysAgo: 20 },
  { firstName: 'Halima', lastName: 'Bello', phone: '+234 708 555 1299', email: 'halima.bello@gmail.com', city: 'Sokoto', state: 'Sokoto State', country: 'Nigeria', favorite: false, addedDaysAgo: 24 },
  { firstName: 'Chinedu', lastName: 'Okafor', phone: '+234 816 555 1410', email: 'chinedu.okafor@gmail.com', city: 'Enugu', state: 'Enugu State', country: 'Nigeria', favorite: true, addedDaysAgo: 30 },
  { firstName: 'Zainab', lastName: 'Ibrahim', phone: '+234 903 555 1521', email: 'zainab.ibrahim@gmail.com', city: 'Abuja', state: 'FCT', country: 'Nigeria', favorite: false, addedDaysAgo: 38 },
];

function loadContacts() {
  try {
    const raw = localStorageShim.get('rolodex_contacts');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  const now = Date.now();
  return SEED_CONTACTS.map((c, i) => ({
    id: 'c_' + i,
    firstName: c.firstName,
    middleName: c.middleName || '',
    lastName: c.lastName,
    gender: c.gender || '',
    phone: c.phone,
    altPhone: c.altPhone || '',
    email: c.email || '',
    address: c.address || '',
    city: c.city || '',
    state: c.state || '',
    country: c.country || '',
    favorite: !!c.favorite,
    photo: null,
    createdAt: now - c.addedDaysAgo * 86400000,
  }));
}

// In-memory shim (artifacts/sandbox can't rely on persistent localStorage across reloads reliably,
// but within a single session this keeps state consistent without external storage).
const localStorageShim = {
  _mem: {},
  get(k) { return this._mem[k] || null; },
  set(k, v) { this._mem[k] = v; },
};

function saveContacts(contacts) {
  localStorageShim.set('rolodex_contacts', JSON.stringify(contacts));
}