// FESTIVAL REPUBLIC UK - business configuration (single source of truth)
// Currency: TZS. All amounts are whole numbers.

export const INVEST_CYCLE_DAYS = 30;

// VIWANGO VYA UWEKEZAJI: MTAJI -> FAIDA (faida ya kila siku kwa mzunguko wa siku 30)
export const INVEST_PACKAGES = [
  { id: 'FR-25K', name: 'Starter 25K', capital: 25000, profit: 1500 },
  { id: 'FR-54500', name: 'Bronze 54.5K', capital: 54500, profit: 1750 },
  { id: 'FR-100K', name: 'Silver 100K', capital: 100000, profit: 4000 },
  { id: 'FR-175K', name: 'Gold 175K', capital: 175000, profit: 5800 },
  { id: 'FR-200K', name: 'Platinum 200K', capital: 200000, profit: 6800 },
  { id: 'FR-400K', name: 'Diamond 400K', capital: 400000, profit: 10000 },
  { id: 'FR-600K', name: 'Emerald 600K', capital: 600000, profit: 20000 },
  { id: 'FR-700K', name: 'Sapphire 700K', capital: 700000, profit: 25000 },
  { id: 'FR-900K', name: 'Ruby 900K', capital: 900000, profit: 28000 },
  { id: 'FR-1M', name: 'Royal 1M', capital: 1000000, profit: 35000 },
  { id: 'FR-2M', name: 'Crown 2M', capital: 2000000, profit: 70000 },
  { id: 'FR-4M', name: 'Monarch 4M', capital: 4000000, profit: 140000 },
];

// VIWANGO VYA STAKING: MTAJI -> FAIDA kwa SIKU (benki)
export const STAKING_PLANS = [
  { id: 'ST-CRDB', bank: 'CRDB', capital: 10000, profit: 5000, days: 5 },
  { id: 'ST-NMB', bank: 'NMB', capital: 20000, profit: 10000, days: 10 },
  { id: 'ST-PAO', bank: 'PAO', capital: 40000, profit: 20000, days: 20 },
  { id: 'ST-NBC', bank: 'NBC', capital: 80000, profit: 40000, days: 65 },
  { id: 'ST-DRAME', bank: 'DRAME', capital: 160000, profit: 80000, days: 70 },
  { id: 'ST-DGP', bank: 'DGP', capital: 1000000, profit: 500000, days: 75 },
  { id: 'ST-TIME', bank: 'TIME', capital: 2000000, profit: 1000000, days: 80 },
  { id: 'ST-DORO', bank: 'DORO', capital: 4000000, profit: 2000000, days: 85 },
];

// Levo za VIP: kila levo ina idadi ya nyimbo/video za sekunde 10 kwa siku na malipo kwa kila kipande
export const VIP_LEVELS = [
  { level: 1, clips: 1, perClip: 200, upgradeCost: 0 },
  { level: 2, clips: 2, perClip: 300, upgradeCost: 40000 },
  { level: 3, clips: 3, perClip: 400, upgradeCost: 60000 },
  { level: 4, clips: 4, perClip: 550, upgradeCost: 90000 },
  { level: 5, clips: 4, perClip: 700, upgradeCost: 130000 },
  { level: 6, clips: 4, perClip: 900, upgradeCost: 180000 },
  { level: 7, clips: 5, perClip: 1100, upgradeCost: 250000 },
  { level: 8, clips: 8, perClip: 1350, upgradeCost: 350000 },
  { level: 9, clips: 8, perClip: 1600, upgradeCost: 480000 },
  { level: 10, clips: 8, perClip: 1900, upgradeCost: 650000 },
  { level: 11, clips: 8, perClip: 2200, upgradeCost: 900000 },
  { level: 12, clips: 9, perClip: 2600, upgradeCost: 1200000 },
];

export const VIP_BY_LEVEL = Object.fromEntries(VIP_LEVELS.map((v) => [v.level, v]));

// Bonasi ya team (A, B, C, D) kwa asilimia ya deposit iliyoidhinishwa ya mwanachama wa chini
export const TEAM_COMMISSION = [
  { tier: 'A', rate: 0.1 },
  { tier: 'B', rate: 0.05 },
  { tier: 'C', rate: 0.03 },
  { tier: 'D', rate: 0.02 },
];

// Mishahara ya magroup (kwa mwezi)
export const SALARY_GROUPS = [
  { id: 'A', members: 15, salary: 150000 },
  { id: 'B', members: 30, salary: 300000 },
  { id: 'C', members: 100, salary: 700000 },
  { id: 'D', members: 200, salary: 1400000 },
  { id: 'ABCD', members: 500, salary: 2000000 },
];

// Mitandao ya deposit
export const DEPOSIT_NETWORKS = [
  { id: 'mpesa', name: 'M-Pesa', number: process.env.PAY_NUMBER_MPESA || '0754000001' },
  { id: 'tigopesa', name: 'Tigo Pesa', number: process.env.PAY_NUMBER_TIGO || '0714000002' },
  { id: 'airtel', name: 'Airtel Money', number: process.env.PAY_NUMBER_AIRTEL || '0744000003' },
  { id: 'halopesa', name: 'Halopesa', number: process.env.PAY_NUMBER_HALO || '0624000004' },
];

// Mitandao ya wallet (uondoaji) - haiwezi kubadilishwa baada ya kufungua
export const WALLET_NETWORKS = ['M-Pesa', 'Tigo Pesa', 'Airtel Money', 'Halopesa'];

// Sheria za uondoaji
export const WITHDRAW_RULES = {
  min: 5000,
  feeRate: 0.08,
  openHour: 11, // 11:00 asubuhi (EAT)
  closeHour: 18, // 6:00 jioni (EAT)
  openDays: [1, 2, 3, 4, 5], // Jumatatu - Ijumaa
};

// Muda wa kusikiliza/kuangalia kipande (sekunde)
export const CLIP_SECONDS = 10;

// Nyimbo na video za wasanii wa Uingereza (kipande cha sekunde 10)
export const CLIPS = [
  { id: 'uk-01', kind: 'audio', artist: 'The Thames Collective', title: 'London Lights', city: 'London', src: '/media/audio-1.mp3', poster: '/media/poster-1.svg', seconds: 10 },
  { id: 'uk-02', kind: 'video', artist: 'Albion Beats', title: 'Camden Nights', city: 'Camden', src: '/media/video-1.mp4', poster: '/media/poster-2.svg', seconds: 10 },
  { id: 'uk-03', kind: 'audio', artist: 'Manchester Groove', title: 'Northern Soul', city: 'Manchester', src: '/media/audio-2.mp3', poster: '/media/poster-3.svg', seconds: 10 },
  { id: 'uk-04', kind: 'video', artist: 'Bristol Waves', title: 'Harbour Flow', city: 'Bristol', src: '/media/video-2.mp4', poster: '/media/poster-4.svg', seconds: 10 },
  { id: 'uk-05', kind: 'audio', artist: 'Camden Echo', title: 'Regent Street', city: 'London', src: '/media/audio-3.mp3', poster: '/media/poster-5.svg', seconds: 10 },
  { id: 'uk-06', kind: 'video', artist: 'Liverpool Sound', title: 'Mersey Beat', city: 'Liverpool', src: '/media/video-3.mp4', poster: '/media/poster-6.svg', seconds: 10 },
  { id: 'uk-07', kind: 'audio', artist: 'Yorkshire Rhymes', title: 'Moors & Rain', city: 'Leeds', src: '/media/audio-4.mp3', poster: '/media/poster-7.svg', seconds: 10 },
  { id: 'uk-08', kind: 'video', artist: 'Brighton Pulse', title: 'Pier Sunset', city: 'Brighton', src: '/media/video-4.mp4', poster: '/media/poster-8.svg', seconds: 10 },
  { id: 'uk-09', kind: 'audio', artist: 'Glasgow Fires', title: 'Highland Wind', city: 'Glasgow', src: '/media/audio-5.mp3', poster: '/media/poster-9.svg', seconds: 10 },
  { id: 'uk-10', kind: 'video', artist: 'Oxford Strings', title: 'Dreaming Spires', city: 'Oxford', src: '/media/video-5.mp4', poster: '/media/poster-10.svg', seconds: 10 },
  { id: 'uk-11', kind: 'audio', artist: 'Sheffield Steel', title: 'Anvil Song', city: 'Sheffield', src: '/media/audio-6.mp3', poster: '/media/poster-11.svg', seconds: 10 },
  { id: 'uk-12', kind: 'video', artist: 'Welsh Dragons', title: 'Cardiff Roar', city: 'Cardiff', src: '/media/video-6.mp4', poster: '/media/poster-12.svg', seconds: 10 },
];

export const CLIP_BY_ID = Object.fromEntries(CLIPS.map((c) => [c.id, c]));

// Slideshow: picha za bendera za Uingereza + wasanii kwenye ukurasa wa mwanzo
export const SLIDES = [
  { id: 's1', image: '/media/flag-1.svg', titleEn: 'Festival Republic UK', titleSw: 'Festival Republic UK', textEn: 'British music, British artists, British pride.', textSw: 'Muziki wa Uingereza, wasanii wa Uingereza, fahari ya Uingereza.' },
  { id: 's2', image: '/media/artist-1.svg', titleEn: 'The Thames Collective', titleSw: 'The Thames Collective', textEn: 'London Lights - 10 second clip', textSw: 'London Lights - kipande cha sekunde 10' },
  { id: 's3', image: '/media/flag-2.svg', titleEn: 'Union Jack Stage', titleSw: 'Jukwaa la Union Jack', textEn: 'Every member earns from British clips.', textSw: 'Kila mwanachama anapata faida kutoka vipande vya Uingereza.' },
  { id: 's4', image: '/media/artist-2.svg', titleEn: 'Albion Beats', titleSw: 'Albion Beats', textEn: 'Camden Nights - 10 second video', textSw: 'Camden Nights - video ya sekunde 10' },
  { id: 's5', image: '/media/flag-3.svg', titleEn: 'Royal Guarantee', titleSw: 'Dhamana ya Kifalme', textEn: 'Fast withdrawals, Monday to Friday.', textSw: 'Uondoaji wa haraka, Jumatatu hadi Ijumaa.' },
  { id: 's6', image: '/media/artist-3.svg', titleEn: 'Manchester Groove', titleSw: 'Manchester Groove', textEn: 'Northern Soul - 10 second clip', textSw: 'Northern Soul - kipande cha sekunde 10' },
  { id: 's7', image: '/media/flag-4.svg', titleEn: 'Festival Republic UK', titleSw: 'Festival Republic UK', textEn: 'VIP levels 1 to 12 - earn more every day.', textSw: 'Levo za VIP 1 hadi 12 - pata zaidi kila siku.' },
  { id: 's8', image: '/media/artist-4.svg', titleEn: 'Bristol Waves', titleSw: 'Bristol Waves', textEn: 'Harbour Flow - 10 second video', textSw: 'Harbour Flow - video ya sekunde 10' },
];

// History ya kampuni
export const COMPANY_HISTORY = [
  { year: '2018', en: 'Festival Republic UK is founded in London as an independent British music promotion house for grassroots artists.', sw: 'Festival Republic UK ilianzishwa London kama kampuni huru ya kukuza muziki wa wasanii chipukizi wa Uingereza.' },
  { year: '2020', en: 'First digital stage launched: British artists publish 10 second clips for fans across the Commonwealth.', sw: 'Jukwaa la kwanza la kidijitali lilizinduliwa: wasanii wa Uingereza wakachapisha vipande vya sekunde 10 kwa mashabiki duniani.' },
  { year: '2022', en: 'The member reward programme starts. Members earn daily from listening to British clips and sharing the platform with friends.', sw: 'Programu ya faida kwa wanachama ilianza. Wanachama wanapata faida ya kila siku kwa kusikiliza vipande vya Uingereza na kuhamasisha marafiki.' },
  { year: '2023', en: 'Partnerships signed with local staking banks: CRDB, NMB, PAO, NBC, DRAME, DGP, TIME and DORO.', sw: 'Ushirikiano ulisainiwa na benki za staking: CRDB, NMB, PAO, NBC, DRAME, DGP, TIME na DORO.' },
  { year: '2024', en: 'VIP levels 1 to 12 introduced together with team bonuses (A 10%, B 5%, C 3%, D 2%) and monthly group salaries.', sw: 'Levo za VIP 1 hadi 12 zilianzishwa pamoja na bonasi za team (A 10%, B 5%, C 3%, D 2%) na mishahara ya magroup ya kila mwezi.' },
  { year: '2025', en: 'Expansion to Tanzania: M-Pesa, Tigo Pesa, Airtel Money and Halopesa deposits enabled, withdrawals Monday to Friday 11:00-18:00.', sw: 'Upanuzi hadi Tanzania: deposit kupitia M-Pesa, Tigo Pesa, Airtel Money na Halopesa, uondoaji Jumatatu hadi Ijumaa 11:00-18:00.' },
  { year: '2026', en: 'Festival Republic UK today serves thousands of members who earn from British music and video clips every working day.', sw: 'Festival Republic UK leo inahudumia maelfu ya wanachama wanaopata faida kutoka muziki na video za Uingereza kila siku ya kazi.' },
];

export const SYSTEM_REG_CODES = [
  { code: (process.env.MASTER_REG_CODE || 'FRUK2026').toUpperCase(), maxUses: 100000, note: 'Official registration code' },
  { code: 'REPUBLICUK', maxUses: 100000, note: 'Official partner code' },
];

export const DEMO_GIFT_CODES = [
  { code: 'FRUKGIFT500', amount: 500, maxUses: 10000 },
  { code: 'LONDON2026', amount: 1000, maxUses: 10000 },
];

export const SEED_PAYOUTS = [
  { name: 'Juma M.', network: 'M-Pesa', amount: 85000, minutesAgo: 12 },
  { name: 'Amina S.', network: 'Tigo Pesa', amount: 42000, minutesAgo: 34 },
  { name: 'Peter K.', network: 'Airtel Money', amount: 156000, minutesAgo: 55 },
  { name: 'Grace N.', network: 'Halopesa', amount: 27500, minutesAgo: 81 },
  { name: 'David O.', network: 'M-Pesa', amount: 320000, minutesAgo: 121 },
  { name: 'Neema R.', network: 'Tigo Pesa', amount: 64000, minutesAgo: 155 },
  { name: 'Samuel T.', network: 'Airtel Money', amount: 120000, minutesAgo: 190 },
  { name: 'Joyce W.', network: 'M-Pesa', amount: 91000, minutesAgo: 240 },
  { name: 'Ibrahim H.', network: 'Halopesa', amount: 37500, minutesAgo: 300 },
  { name: 'Christina B.', network: 'M-Pesa', amount: 485000, minutesAgo: 355 },
];
