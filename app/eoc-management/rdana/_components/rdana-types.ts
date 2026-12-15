export type RdanaFormNumber = 1 | 2;

export type RdanaFormStatus = 'submitted' | 'not_created';

export interface RdanaSectionMeta {
  number: number;
  title: string;
  shortTitle: string;
}

export const RDANA_SECTIONS: readonly RdanaSectionMeta[] = [
  { number: 1, title: 'Profile of the Disaster & RDANA Mission', shortTitle: 'Disaster & Mission Profile' },
  { number: 2, title: 'Initial Impact (Demographics)', shortTitle: 'Initial Impact' },
  { number: 3, title: 'Accessibility', shortTitle: 'Accessibility' },
  { number: 4, title: 'Power or Electricity', shortTitle: 'Power / Electricity' },
  { number: 5, title: 'Communications', shortTitle: 'Communications' },
  { number: 6, title: 'Evacuation Center Details', shortTitle: 'Evacuation Centers' },
  { number: 7, title: 'Relief Assistance', shortTitle: 'Relief Assistance' },
  { number: 8, title: 'Search-Rescue-Retrieval', shortTitle: 'Search-Rescue-Retrieval' },
  { number: 9, title: 'Law and Order', shortTitle: 'Law and Order' },
  { number: 10, title: 'Shelter', shortTitle: 'Shelter' },
  { number: 11, title: 'Food Security', shortTitle: 'Food Security' },
  { number: 12, title: 'Water Supply', shortTitle: 'Water Supply' },
  { number: 13, title: 'Sanitation', shortTitle: 'Sanitation' },
  { number: 14, title: 'Health', shortTitle: 'Health' },
  { number: 15, title: 'Nutrition', shortTitle: 'Nutrition' },
  { number: 16, title: 'Protection', shortTitle: 'Protection' },
  { number: 17, title: 'Education', shortTitle: 'Education' },
  { number: 18, title: 'Livelihood / Early Recovery', shortTitle: 'Livelihood & Recovery' },
  { number: 19, title: 'Community Engagement', shortTitle: 'Community Engagement' },
  { number: 20, title: 'Over-all Assessment (Enumerator Observation Only)', shortTitle: 'Over-all Assessment' },
  { number: 21, title: 'Sign-Off (Submitted By)', shortTitle: 'Sign-Off' },
];

export const RDANA_FORM_META: Record<
  RdanaFormNumber,
  {
    title: string;
    subtitle: string;
  }
> = {
  1: {
    title: 'RDANA Form 1',
    subtitle: 'Initial Rapid Damage & Needs Assessment (24-Hour Field Report)',
  },
  2: {
    title: 'RDANA Form 2',
    subtitle: 'Detailed Sectoral Damage & Recovery Needs Assessment',
  },
};

export const RDANA_DISASTER_TYPE_OPTIONS = [
  'Typhoon / Tropical Cyclone',
  'Flooding / Flash Flood',
  'Landslide',
  'Earthquake',
  'Fire',
  'Storm Surge',
  'Volcanic Activity',
  'Other',
] as const;

export const RDANA_REGION_OPTIONS = [
  'Region VII (Central Visayas)',
  'Region VI (Western Visayas)',
  'Region VIII (Eastern Visayas)',
] as const;

export const RDANA_PROVINCE_OPTIONS = [
  'Cebu',
  'Bohol',
  'Negros Oriental',
  'Siquijor',
] as const;

export const RDANA_CEBU_LGU_OPTIONS = [
  'Talisay City',
  'Mandaue City',
  'Lapu-Lapu City',
  'Cebu City',
  'Toledo City',
  'Carcar City',
  'City of Naga',
  'Danao City',
  'Bogo City',
  'Alcantara',
  'Alcoy',
  'Alegria',
  'Aloguinsan',
  'Argao',
  'Asturias',
  'Badian',
  'Balamban',
  'Bantayan',
  'Barili',
  'Boljoon',
  'Borbon',
  'Carmen',
  'Catmon',
  'Compostela',
  'Consolacion',
  'Cordova',
  'Daanbantayan',
  'Dalaguete',
  'Dumanjug',
  'Ginatilan',
  'Liloan',
  'Madridejos',
  'Malabuyoc',
  'Medellin',
  'Minglanilla',
  'Moalboal',
  'Oslob',
  'Pilar',
  'Pinamungajan',
  'Poro',
  'Ronda',
  'Samboan',
  'San Fernando',
  'San Francisco',
  'San Remigio',
  'Santa Fe',
  'Santander',
  'Sibonga',
  'Sogod',
  'Tabogon',
  'Tabuelan',
  'Tuburan',
  'Tudela',
] as const;

export const ACCESS_MODE_OPTIONS = [
  '4x4 Vehicle',
  'Boat / Sea',
  'Foot / Trek',
  'Air / Helicopter',
] as const;

export const COMM_CHANNEL_OPTIONS = [
  'Mobile / Cellular',
  'VHF/UHF Radio',
  'Satellite Phone',
  'Internet / Starlink',
] as const;

export const VULNERABLE_GROUP_OPTIONS = [
  'Women / Children',
  'Elderly',
  'PWDs',
] as const;

export const LIVELIHOOD_OPTIONS = [
  'Agriculture',
  'Fisheries',
  'Small Business',
] as const;

export interface EvacuationCenterRow {
  id: string;
  name: string;
  barangay: string;
  families: number;
  persons: number;
  status: 'Active' | 'Full' | 'Closed';
}

export interface ReliefAssistanceRow {
  id: string;
  assistanceType: string;
  sourceAgency: string;
  quantity: number;
  unit: string;
}

export interface RdanaFormData {
  // Section 1: Profile of the Disaster & RDANA Mission
  operationName: string;
  disasterType: string;
  eventDateTime: string;
  region: string;
  province: string;
  cityMunicipality: string;
  barangay: string;
  sitioPurok: string;
  gpsLatitude: string;
  gpsLongitude: string;
  rdanaDateTime: string;
  intervieweeName: string;
  intervieweeAge: string;
  intervieweeOffice: string;
  intervieweeDesignation: string;
  intervieweePhone: string;
  intervieweeEmail: string;
  summaryDescription: string;

  // Section 2: Initial Impact (Demographics)
  affectedFamilies: number;
  affectedPersons: number;
  displacedInsideEc: number;
  displacedOutsideEc: number;
  casualtiesDead: number;
  casualtiesInjured: number;
  casualtiesMissing: number;

  // Section 3: Accessibility
  landAccessible: '' | 'yes' | 'partial' | 'no';
  accessModes: string[];
  accessibilityRemarks: string;

  // Section 4: Power or Electricity
  powerStatus: '' | 'normal' | 'intermittent' | 'outage';
  percentWithoutPower: string;

  // Section 5: Communications
  commChannels: string[];
  commOtherRemarks: string;

  // Section 6: Evacuation Center Details
  evacuationCenters: EvacuationCenterRow[];

  // Section 7: Relief Assistance
  reliefAssistance: ReliefAssistanceRow[];

  // Section 8: Search-Rescue-Retrieval
  srrNeeded: '' | 'yes' | 'no';
  srrRemarks: string;

  // Section 9: Law and Order
  lawOrderStatus: '' | 'stable' | 'tense';
  lawOrderRemarks: string;

  // Section 10: Shelter
  housesTotallyDamaged: number;
  housesPartiallyDamaged: number;

  // Section 11: Food Security
  foodSufficiency: '' | 'sufficient' | 'critical';
  foodNeeds: string;

  // Section 12: Water Supply
  potableWaterAvailable: '' | 'yes' | 'no';
  waterSourceNeeds: string;

  // Section 13: Sanitation
  functionalToiletsAvailable: '' | 'yes' | 'insufficient';
  washNeeds: string;

  // Section 14: Health
  healthFacilitiesFunctional: '' | 'yes' | 'damaged';
  medicalNeeds: string;

  // Section 15: Nutrition
  iycfSupportNeeded: '' | 'yes' | 'no';
  nutritionRemarks: string;

  // Section 16: Protection
  vulnerableGroups: string[];
  protectionConcerns: string;

  // Section 17: Education
  schoolsAsEvacuationCenters: number;
  schoolsDamaged: number;

  // Section 18: Livelihood / Early Recovery
  livelihoodsAffected: string[];
  earlyRecoveryNeeds: string;

  // Section 19: Community Engagement
  communityFeedbackActive: '' | 'yes' | 'no';
  communityConcerns: string;

  // Section 20: Over-all Assessment
  overallAssessment: string;

  // Section 21: Sign-Off (Submitted By)
  signOffName: string;
  signOffDesignation: string;
  signOffOrganization: string;
  signOffContact: string;
  signOffEmail: string;
}

export interface RdanaFormEntry {
  formNumber: RdanaFormNumber;
  status: RdanaFormStatus;
  updatedAt: string | null;
  data: RdanaFormData | null;
}

export interface RdanaArchiveMeta {
  archived: boolean;
  archivedAt: string | null;
  archivedBy: string | null;
  fileName: string | null;
  snapshotData?: {
    form1: RdanaFormEntry;
    form2: RdanaFormEntry;
  } | null;
}

export interface DisasterRdanaRecord {
  form1: RdanaFormEntry;
  form2: RdanaFormEntry;
  archive: RdanaArchiveMeta;
}

export function createEmptyRdanaFormData(overrides?: {
  operationName?: string;
  disasterType?: string;
  signOffName?: string;
  signOffDesignation?: string;
  signOffContact?: string;
  signOffEmail?: string;
}): RdanaFormData {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const nowInput = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}T${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return {
    operationName: overrides?.operationName ?? '',
    disasterType: overrides?.disasterType ?? 'Typhoon / Tropical Cyclone',
    eventDateTime: nowInput,
    region: 'Region VII (Central Visayas)',
    province: 'Cebu',
    cityMunicipality: '',
    barangay: '',
    sitioPurok: '',
    gpsLatitude: '',
    gpsLongitude: '',
    rdanaDateTime: nowInput,
    intervieweeName: '',
    intervieweeAge: '',
    intervieweeOffice: '',
    intervieweeDesignation: '',
    intervieweePhone: '',
    intervieweeEmail: '',
    summaryDescription: '',

    affectedFamilies: 0,
    affectedPersons: 0,
    displacedInsideEc: 0,
    displacedOutsideEc: 0,
    casualtiesDead: 0,
    casualtiesInjured: 0,
    casualtiesMissing: 0,

    landAccessible: '',
    accessModes: [],
    accessibilityRemarks: '',

    powerStatus: '',
    percentWithoutPower: '',

    commChannels: [],
    commOtherRemarks: '',

    evacuationCenters: [
      {
        id: 'ec-1',
        name: '',
        barangay: '',
        families: 0,
        persons: 0,
        status: 'Active',
      },
    ],
    reliefAssistance: [
      {
        id: 'relief-1',
        assistanceType: '',
        sourceAgency: '',
        quantity: 0,
        unit: '',
      },
    ],

    srrNeeded: '',
    srrRemarks: '',

    lawOrderStatus: '',
    lawOrderRemarks: '',

    housesTotallyDamaged: 0,
    housesPartiallyDamaged: 0,

    foodSufficiency: '',
    foodNeeds: '',

    potableWaterAvailable: '',
    waterSourceNeeds: '',

    functionalToiletsAvailable: '',
    washNeeds: '',

    healthFacilitiesFunctional: '',
    medicalNeeds: '',

    iycfSupportNeeded: '',
    nutritionRemarks: '',

    vulnerableGroups: [],
    protectionConcerns: '',

    schoolsAsEvacuationCenters: 0,
    schoolsDamaged: 0,

    livelihoodsAffected: [],
    earlyRecoveryNeeds: '',

    communityFeedbackActive: '',
    communityConcerns: '',

    overallAssessment: '',

    signOffName: overrides?.signOffName ?? '',
    signOffDesignation: overrides?.signOffDesignation ?? '',
    signOffOrganization: 'Cebu PDRRMO',
    signOffContact: overrides?.signOffContact ?? '',
    signOffEmail: overrides?.signOffEmail ?? '',
  };
}

export function createSampleForm1Data(operationName = 'Typhoon Carina Response'): RdanaFormData {
  return {
    operationName,
    disasterType: 'Typhoon / Tropical Cyclone',
    eventDateTime: '2026-10-24T08:30',
    region: 'Region VII (Central Visayas)',
    province: 'Cebu',
    cityMunicipality: 'Talisay City',
    barangay: 'Biasong',
    sitioPurok: 'Purok Kalabasa',
    gpsLatitude: '10.2447',
    gpsLongitude: '123.8494',
    rdanaDateTime: '2026-10-24T14:00',
    intervieweeName: 'Hon. Roberto M. Reyes',
    intervieweeAge: '52',
    intervieweeOffice: 'Barangay DRRMC Biasong',
    intervieweeDesignation: 'Barangay Captain',
    intervieweePhone: '+63 917 555 0142',
    intervieweeEmail: 'bdrrmc.biasong@talisay.gov.ph',
    summaryDescription:
      'Heavy rainfall and strong coastal winds triggered flash flooding along low-lying coastal sitios. Immediate pre-emptive evacuation was conducted to Talisay Sports Complex with minor road obstructions reported along secondary feeder roads.',

    affectedFamilies: 245,
    affectedPersons: 1120,
    displacedInsideEc: 640,
    displacedOutsideEc: 185,
    casualtiesDead: 0,
    casualtiesInjured: 4,
    casualtiesMissing: 0,

    landAccessible: 'partial',
    accessModes: ['4x4 Vehicle', 'Boat / Sea'],
    accessibilityRemarks: 'Downed electrical posts clearing underway near coastal feeder road.',

    powerStatus: 'intermittent',
    percentWithoutPower: '35',

    commChannels: ['Mobile / Cellular', 'VHF/UHF Radio', 'Internet / Starlink'],
    commOtherRemarks: 'PDRRMO VHF repeater channel 2 operational.',

    evacuationCenters: [
      {
        id: 'ec-seed-1',
        name: 'Talisay City Sports Complex',
        barangay: 'Biasong',
        families: 112,
        persons: 490,
        status: 'Active',
      },
      {
        id: 'ec-seed-2',
        name: 'Biasong Elementary School',
        barangay: 'Biasong',
        families: 34,
        persons: 150,
        status: 'Active',
      },
    ],
    reliefAssistance: [
      {
        id: 'relief-seed-1',
        assistanceType: 'Family Food Packs',
        sourceAgency: 'DSWD / Cebu PDRRMO',
        quantity: 250,
        unit: 'Packs',
      },
      {
        id: 'relief-seed-2',
        assistanceType: 'Hygiene & Sleeping Kits',
        sourceAgency: 'Cebu PDRRMO',
        quantity: 120,
        unit: 'Boxes',
      },
    ],

    srrNeeded: 'no',
    srrRemarks: 'All coastal residents accounted for; standby water rescue team retained.',

    lawOrderStatus: 'stable',
    lawOrderRemarks: 'PNP Talisay and Barangay Tanod patrolling evacuation centers.',

    housesTotallyDamaged: 12,
    housesPartiallyDamaged: 48,

    foodSufficiency: 'sufficient',
    foodNeeds: 'Additional infant formula and ready-to-eat meals for next 48 hours.',

    potableWaterAvailable: 'yes',
    waterSourceNeeds: '1 mobile water filtration unit requested for Biasong Elementary School.',

    functionalToiletsAvailable: 'yes',
    washNeeds: 'Additional portalets and hygiene kits for extended evacuation stay.',

    healthFacilitiesFunctional: 'yes',
    medicalNeeds: 'Doxycycline prophylaxis, basic wound dressing supplies, and BP monitoring.',

    iycfSupportNeeded: 'yes',
    nutritionRemarks: 'Breastfeeding corner established at Talisay Sports Complex.',

    vulnerableGroups: ['Women / Children', 'Elderly', 'PWDs'],
    protectionConcerns: 'Ensure perimeter lighting around evacuation center washrooms.',

    schoolsAsEvacuationCenters: 1,
    schoolsDamaged: 0,

    livelihoodsAffected: ['Fisheries', 'Small Business'],
    earlyRecoveryNeeds: 'Repair kits for damaged fishing boats and clearing support.',

    communityFeedbackActive: 'yes',
    communityConcerns: 'Residents inquiring on power restoration schedule and safe return clearance.',

    overallAssessment:
      'Situation is stabilizing under Cebu PDRRMO and Talisay CDRRMO joint coordination. Priority needs over the next 24 hours are potable water augmentation, power restoration clearing, and shelter repair materials for 12 totally damaged coastal homes.',

    signOffName: 'Capt. R. Garcia',
    signOffDesignation: 'RDANA Team Leader',
    signOffOrganization: 'Cebu PDRRMO',
    signOffContact: '+63 917 812 4409',
    signOffEmail: 'ops.rdana@pdrrmo.cebu.gov.ph',
  };
}

export function formatRdanaTimestamp(date: Date = new Date()): string {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const month = months[date.getMonth()];
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hourStr = String(hours).padStart(2, '0');
  return `${month} ${day}, ${year} • ${hourStr}:${minutes} ${ampm}`;
}
