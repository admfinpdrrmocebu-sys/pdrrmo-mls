import type { RdanaFormData } from '../../_components/rdana-types';

export type RdanaRequiredFieldKey =
  | 'operationName'
  | 'disasterType'
  | 'eventDateTime'
  | 'region'
  | 'province'
  | 'cityMunicipality'
  | 'barangay'
  | 'rdanaDateTime'
  | 'summaryDescription'
  | 'landAccessible'
  | 'powerStatus'
  | 'srrNeeded'
  | 'lawOrderStatus'
  | 'foodSufficiency'
  | 'potableWaterAvailable'
  | 'functionalToiletsAvailable'
  | 'healthFacilitiesFunctional'
  | 'iycfSupportNeeded'
  | 'communityFeedbackActive'
  | 'overallAssessment'
  | 'signOffName'
  | 'signOffDesignation'
  | 'signOffOrganization'
  | 'signOffContact'
  | 'signOffEmail';

export type RdanaFormErrors = Partial<Record<RdanaRequiredFieldKey, string>>;

interface RequiredRule {
  key: RdanaRequiredFieldKey;
  section: number;
  errorMessage: string;
}

const RDANA_REQUIRED_RULES: readonly RequiredRule[] = [
  // Section 1: Profile of the Disaster & RDANA Mission (9)
  {
    key: 'operationName',
    section: 1,
    errorMessage: 'Operation / Event name is required.',
  },
  {
    key: 'disasterType',
    section: 1,
    errorMessage: 'Type of disaster or event is required.',
  },
  {
    key: 'eventDateTime',
    section: 1,
    errorMessage: 'Date and time of event is required.',
  },
  {
    key: 'region',
    section: 1,
    errorMessage: 'Region is required.',
  },
  {
    key: 'province',
    section: 1,
    errorMessage: 'Province is required.',
  },
  {
    key: 'cityMunicipality',
    section: 1,
    errorMessage: 'Please select a City or Municipality.',
  },
  {
    key: 'barangay',
    section: 1,
    errorMessage: 'Barangay is required.',
  },
  {
    key: 'rdanaDateTime',
    section: 1,
    errorMessage: 'Date and time of RDANA is required.',
  },
  {
    key: 'summaryDescription',
    section: 1,
    errorMessage: 'Summary description of the disaster/incident is required.',
  },

  // Sections 3 - 4: Lifelines (2)
  {
    key: 'landAccessible',
    section: 3,
    errorMessage: 'Please select land accessibility status.',
  },
  {
    key: 'powerStatus',
    section: 4,
    errorMessage: 'Please select current power status.',
  },

  // Sections 8 - 19: Sectoral Status Assessments (8)
  {
    key: 'srrNeeded',
    section: 8,
    errorMessage: 'Please indicate whether SRR is still needed.',
  },
  {
    key: 'lawOrderStatus',
    section: 9,
    errorMessage: 'Please select the security situation.',
  },
  {
    key: 'foodSufficiency',
    section: 11,
    errorMessage: 'Please select food supply sufficiency status.',
  },
  {
    key: 'potableWaterAvailable',
    section: 12,
    errorMessage: 'Please indicate whether potable water is available.',
  },
  {
    key: 'functionalToiletsAvailable',
    section: 13,
    errorMessage: 'Please select toilet availability status.',
  },
  {
    key: 'healthFacilitiesFunctional',
    section: 14,
    errorMessage: 'Please indicate whether health facilities are functional.',
  },
  {
    key: 'iycfSupportNeeded',
    section: 15,
    errorMessage: 'Please indicate whether IYCF support is needed.',
  },
  {
    key: 'communityFeedbackActive',
    section: 19,
    errorMessage:
      'Please indicate whether a community feedback mechanism is active.',
  },

  // Section 20: Over-all Assessment (1)
  {
    key: 'overallAssessment',
    section: 20,
    errorMessage:
      'Overall severity and immediate recommendations are required.',
  },

  // Section 21: Sign-Off (5)
  {
    key: 'signOffName',
    section: 21,
    errorMessage: 'Sign-off full name is required.',
  },
  {
    key: 'signOffDesignation',
    section: 21,
    errorMessage: 'Designation is required.',
  },
  {
    key: 'signOffOrganization',
    section: 21,
    errorMessage: 'Organization is required.',
  },
  {
    key: 'signOffContact',
    section: 21,
    errorMessage: 'Contact number is required.',
  },
  {
    key: 'signOffEmail',
    section: 21,
    errorMessage: 'Email address is required.',
  },
];

function isRequiredRuleFilled(
  data: RdanaFormData,
  key: RdanaRequiredFieldKey
): boolean {
  const value = data[key];
  return typeof value === 'string' && value.trim().length > 0;
}

export interface RdanaRequiredProgress {
  filledCount: number;
  totalCount: number;
  percentage: number;
}

export function getRdanaRequiredProgress(
  data: RdanaFormData
): RdanaRequiredProgress {
  const totalCount = RDANA_REQUIRED_RULES.length;
  let filledCount = 0;

  for (const rule of RDANA_REQUIRED_RULES) {
    if (isRequiredRuleFilled(data, rule.key)) {
      filledCount += 1;
    }
  }

  const percentage =
    totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0;

  return { filledCount, totalCount, percentage };
}

export function validateRdanaForm(data: RdanaFormData): {
  nextErrors: RdanaFormErrors;
  firstErrorSection: number | null;
  missingCount: number;
  missingSections: number[];
} {
  const nextErrors: RdanaFormErrors = {};
  const missingSectionsSet = new Set<number>();
  let firstErrorSection: number | null = null;
  let missingCount = 0;

  for (const rule of RDANA_REQUIRED_RULES) {
    if (!isRequiredRuleFilled(data, rule.key)) {
      nextErrors[rule.key] = rule.errorMessage;
      missingSectionsSet.add(rule.section);
      missingCount += 1;
      if (firstErrorSection === null || rule.section < firstErrorSection) {
        firstErrorSection = rule.section;
      }
    }
  }

  return {
    nextErrors,
    firstErrorSection,
    missingCount,
    missingSections: Array.from(missingSectionsSet).sort((a, b) => a - b),
  };
}
