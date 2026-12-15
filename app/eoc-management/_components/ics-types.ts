export type IcsNodeTier =
  | 'root'
  | 'command'
  | 'lead'
  | 'secondary'
  | 'staff'
  | 'member';

export type IcsCardWidth = 'w-60' | 'w-56' | 'w-52' | 'w-48' | 'w-40' | 'w-36';

export interface IcsPersonCard {
  id: string;
  roleTitle?: string;
  subtitle?: string;
  name: string;
  initials: string;
  tier: IcsNodeTier;
  width?: IcsCardWidth;
  compactAvatar?: boolean;
  highlightBorder?: boolean;
  isVacant?: boolean;
  userId?: string | null;
  primaryMobile?: string | null;
  secondaryMobile?: string | null;
  email?: string | null;
  division?: string | null;
  avatarUrl?: string | null;
  isManual?: boolean;
}

export interface IcsSectionColumn {
  id: string;
  lead: IcsPersonCard;
  members: IcsPersonCard[];
}

export interface IcsCoordinatorColumn {
  id: string;
  lead: IcsPersonCard;
  deputies: IcsPersonCard[];
  teamPillLabel?: string;
  teamMembers: IcsPersonCard[];
  linksToClusters?: boolean;
}

export interface IcsSubTeamColumn {
  id: string;
  label: string;
  pillLabel?: string;
  defaultRoleHint?: string;
  members: IcsPersonCard[];
}

export interface IcsClusterColumn {
  id: string;
  lead: IcsPersonCard;
  members: IcsPersonCard[];
  subColumns?: IcsSubTeamColumn[];
}

export interface IcsChartData {
  responsibleOfficer: IcsPersonCard;
  imt: {
    leader: IcsPersonCard;
    commandStaff: IcsPersonCard[];
    sections: IcsSectionColumn[];
  };
  eoc: {
    manager: IcsPersonCard;
    sideStaff: IcsPersonCard[];
    coordinators: IcsCoordinatorColumn[];
    clusters: IcsClusterColumn[];
  };
  rdana: {
    leader: IcsPersonCard;
    sideStaff: IcsPersonCard[];
    sectors: IcsSectionColumn[];
  };
}

export type IcsDirectorySource = 'profile' | 'lgu' | 'affiliated';

export interface IcsExistingUserOption {
  id: string;
  fullName: string;
  primaryMobile?: string | null;
  secondaryMobile?: string | null;
  email?: string | null;
  positionTitle?: string | null;
  division?: string | null;
  organization?: string | null;
  avatarUrl?: string | null;
  source?: IcsDirectorySource;
  sourceLabel?: string;
}

export type IcsAddTarget =
  | {
      kind: 'assign-slot';
      cardId: string;
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'imt-command-staff';
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'imt-sections';
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'imt-section-members';
      sectionId: string;
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'eoc-side-staff';
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'eoc-coordinators';
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'eoc-coordinator-deputies';
      coordinatorId: string;
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'eoc-coordinator-team';
      coordinatorId: string;
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'eoc-clusters';
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'eoc-cluster-members';
      clusterId: string;
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'eoc-cluster-subcolumns';
      clusterId: string;
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'eoc-subcolumn-members';
      clusterId: string;
      subColumnId: string;
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'rdana-side-staff';
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'rdana-sectors';
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    }
  | {
      kind: 'rdana-sector-members';
      sectorId: string;
      branchPath: string;
      defaultRoleHint: string;
      defaultTier: IcsNodeTier;
    };

export function computeInitials(name: string): string {
  const cleaned = name
    .replace(/\b(Engr\.|Arch\.|Dr\.|Capt\.|Lt\.|Forester|Ma\.)\s*/gi, '')
    .replace(/[,()]/g, ' ')
    .trim();
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 'IC';
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
}

export function createIcsId(prefix = 'ics'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

/**
 * Guaranteed deep copy of an entire ICS organizational chart.
 * Ensures edits to any disaster's ICS never mutate DEFAULT_ICS_TEMPLATE or any other disaster.
 */
export function cloneIcsChart(source: IcsChartData): IcsChartData {
  if (typeof structuredClone === 'function') {
    return structuredClone(source);
  }
  return JSON.parse(JSON.stringify(source)) as IcsChartData;
}

/**
 * Clean organizational ICS skeleton with all structural roles marked Vacant
 * and zero pre-seeded/hardcoded personnel names (used when DB table has 0 rows).
 */
export function createVacantIcsTemplate(): IcsChartData {
  const base = cloneIcsChart(DEFAULT_ICS_TEMPLATE);
  const toVacant = (card: IcsPersonCard): IcsPersonCard => ({
    ...card,
    name: 'Vacant',
    initials: '—',
    isVacant: true,
    userId: null,
    primaryMobile: null,
    secondaryMobile: null,
    email: null,
    division: null,
    avatarUrl: null,
    isManual: undefined,
  });

  return {
    responsibleOfficer: toVacant(base.responsibleOfficer),
    imt: {
      leader: toVacant(base.imt.leader),
      commandStaff: base.imt.commandStaff.map(toVacant),
      sections: base.imt.sections.map((sec) => ({
        id: sec.id,
        lead: toVacant(sec.lead),
        members: [],
      })),
    },
    eoc: {
      manager: toVacant(base.eoc.manager),
      sideStaff: base.eoc.sideStaff.map(toVacant),
      coordinators: base.eoc.coordinators.map((coord) => ({
        id: coord.id,
        lead: toVacant(coord.lead),
        deputies: [],
        teamPillLabel: coord.teamPillLabel,
        teamMembers: [],
        linksToClusters: coord.linksToClusters,
      })),
      clusters: base.eoc.clusters.map((cl) => ({
        id: cl.id,
        lead: toVacant(cl.lead),
        members: [],
        subColumns: cl.subColumns?.map((sub) => ({
          ...sub,
          members: [],
        })),
      })),
    },
    rdana: {
      leader: toVacant(base.rdana.leader),
      sideStaff: base.rdana.sideStaff.map(toVacant),
      sectors: base.rdana.sectors.map((sec) => ({
        id: sec.id,
        lead: toVacant(sec.lead),
        members: [],
      })),
    },
  };
}

/**
 * Master Default ICS Template matching Stitch screen:
 * "MLS Incident Command System (ICS) Whiteboard" (e484e10250c74bfbbf52478a6df99320)
 */
export const DEFAULT_ICS_TEMPLATE: IcsChartData = {
  responsibleOfficer: {
    id: 'ro-1',
    roleTitle: 'Responsible Officer',
    name: 'Pamela S Baricuatro',
    initials: 'PB',
    tier: 'root',
    width: 'w-60',
    highlightBorder: true,
  },
  imt: {
    leader: {
      id: 'imt-leader',
      roleTitle: 'IM Team Leader',
      name: 'Kevin Sanchez',
      initials: 'KS',
      tier: 'command',
      width: 'w-52',
    },
    commandStaff: [
      {
        id: 'imt-staff-pio',
        roleTitle: 'PIO',
        name: 'Marco Reyes',
        initials: 'MR',
        tier: 'staff',
        width: 'w-36',
        compactAvatar: true,
      },
      {
        id: 'imt-staff-liaison',
        roleTitle: 'Liaison',
        name: 'Carla Mendoza',
        initials: 'CM',
        tier: 'staff',
        width: 'w-36',
        compactAvatar: true,
      },
      {
        id: 'imt-staff-safety',
        roleTitle: 'Safety',
        name: 'Ramon Bautista',
        initials: 'RB',
        tier: 'staff',
        width: 'w-36',
        compactAvatar: true,
      },
    ],
    sections: [
      {
        id: 'imt-sec-opn',
        lead: {
          id: 'imt-sec-opn-lead',
          roleTitle: 'Opn / Planning Sec Chief',
          name: 'Neil Dealagdon',
          initials: 'ND',
          tier: 'secondary',
          width: 'w-48',
        },
        members: [],
      },
      {
        id: 'imt-sec-log',
        lead: {
          id: 'imt-sec-log-lead',
          roleTitle: 'Logistics Sec Chief',
          name: 'Joey Hingabay',
          initials: 'JH',
          tier: 'secondary',
          width: 'w-48',
        },
        members: [],
      },
      {
        id: 'imt-sec-fin',
        lead: {
          id: 'imt-sec-fin-lead',
          roleTitle: 'Fin/Admin Sec Chief',
          name: 'Dave Rose Megallos',
          initials: 'DM',
          tier: 'secondary',
          width: 'w-48',
        },
        members: [],
      },
    ],
  },
  eoc: {
    manager: {
      id: 'eoc-manager',
      roleTitle: 'EOC Manager',
      name: 'Dennis FV Pastor',
      initials: 'DP',
      tier: 'command',
      width: 'w-56',
      highlightBorder: true,
    },
    sideStaff: [
      {
        id: 'eoc-staff-pio',
        roleTitle: 'PIO',
        name: 'Elena Mendoza',
        initials: 'EM',
        tier: 'staff',
        width: 'w-36',
        compactAvatar: true,
      },
    ],
    coordinators: [
      {
        id: 'eoc-coord-opns',
        lead: {
          id: 'eoc-coord-opns-lead',
          roleTitle: 'Operations Coordinator',
          name: 'Myrrha Daven',
          initials: 'MD',
          tier: 'lead',
          width: 'w-52',
        },
        deputies: [
          {
            id: 'eoc-coord-opns-asst',
            roleTitle: 'Asst Opns Coordinator',
            name: 'Pedie Sajulgan',
            initials: 'PS',
            tier: 'secondary',
            width: 'w-52',
          },
        ],
        teamMembers: [],
        linksToClusters: true,
      },
      {
        id: 'eoc-coord-plan',
        lead: {
          id: 'eoc-coord-plan-lead',
          roleTitle: 'Planning Coordinator',
          name: 'Elvie Subang',
          initials: 'ES',
          tier: 'lead',
          width: 'w-52',
        },
        deputies: [
          {
            id: 'eoc-coord-plan-asst',
            roleTitle: 'Asst Plan Coordinator',
            name: 'Roslyn Tambago',
            initials: 'RT',
            tier: 'secondary',
            width: 'w-52',
          },
        ],
        teamPillLabel: 'Planning Team',
        teamMembers: [
          {
            id: 'eoc-plan-m1',
            name: 'Elianah Ursal',
            initials: 'EU',
            tier: 'member',
            width: 'w-52',
            compactAvatar: true,
          },
          {
            id: 'eoc-plan-m2',
            name: 'Steven Cuevas',
            initials: 'SC',
            tier: 'member',
            width: 'w-52',
            compactAvatar: true,
          },
          {
            id: 'eoc-plan-m3',
            name: 'Shammah Sagunday',
            initials: 'SS',
            tier: 'member',
            width: 'w-52',
            compactAvatar: true,
          },
          {
            id: 'eoc-plan-m4',
            name: 'Jhelia Baring',
            initials: 'JB',
            tier: 'member',
            width: 'w-52',
            compactAvatar: true,
          },
          {
            id: 'eoc-plan-m5',
            name: 'Jay Baa',
            initials: 'JB',
            tier: 'member',
            width: 'w-52',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'eoc-coord-log',
        lead: {
          id: 'eoc-coord-log-lead',
          roleTitle: 'Logistics Coordinator',
          name: 'Wilson Ramos',
          initials: 'WR',
          tier: 'lead',
          width: 'w-52',
        },
        deputies: [
          {
            id: 'eoc-coord-log-asst',
            roleTitle: 'Asst Log Coordinator',
            name: 'Nino Arnibal',
            initials: 'NA',
            tier: 'secondary',
            width: 'w-52',
          },
          {
            id: 'eoc-coord-log-m1',
            name: 'Tom Umpad',
            initials: 'TU',
            tier: 'member',
            width: 'w-52',
          },
        ],
        teamMembers: [],
      },
      {
        id: 'eoc-coord-fin',
        lead: {
          id: 'eoc-coord-fin-lead',
          roleTitle: 'Fin/Admin Coordinator',
          name: 'Arsenio Dulosa',
          initials: 'AD',
          tier: 'lead',
          width: 'w-52',
        },
        deputies: [
          {
            id: 'eoc-coord-fin-asst',
            roleTitle: 'Asst Fin/Adm Coordinator',
            name: 'Victor Galdiano',
            initials: 'VG',
            tier: 'secondary',
            width: 'w-52',
          },
          {
            id: 'eoc-coord-fin-m1',
            name: 'Ethel',
            initials: 'ET',
            tier: 'member',
            width: 'w-52',
          },
        ],
        teamMembers: [],
      },
    ],
    clusters: [
      {
        id: 'cluster-srr',
        lead: {
          id: 'cluster-srr-lead',
          roleTitle: 'SRR CLUSTER',
          name: 'Alik Yao',
          initials: 'AY',
          tier: 'root',
          width: 'w-48',
          highlightBorder: true,
        },
        members: [],
        subColumns: [
          {
            id: 'srr-mobile-assets',
            label: 'Mobile Assets',
            defaultRoleHint: 'Mobile Asset',
            members: [
              {
                id: 'srr-ma-1',
                roleTitle: 'Mobile Kitchen',
                name: 'Marco Villanueva',
                initials: 'MV',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-ma-2',
                roleTitle: 'Mobile Shower',
                name: 'Carlo Mendoza',
                initials: 'CM',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-ma-3',
                roleTitle: 'Water Tanker',
                name: 'Ramon Bautista',
                initials: 'RB',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-ma-4',
                roleTitle: 'Ambulance',
                name: 'Elena Santos',
                initials: 'ES',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-ma-5',
                roleTitle: 'SERV',
                name: 'Noel Navarro',
                initials: 'NN',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
            ],
          },
          {
            id: 'srr-sar-1',
            label: 'SAR Team 1',
            pillLabel: 'SAR Team 1',
            defaultRoleHint: 'SAR Responder',
            members: [
              {
                id: 'srr-sar1-1',
                name: 'Arnel Timtim',
                initials: 'AT',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-sar1-2',
                name: 'Jornito Bunsocan',
                initials: 'JB',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-sar1-3',
                name: 'Carmilo Caruzca',
                initials: 'CC',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-sar1-4',
                name: 'Vergel Faustino',
                initials: 'VF',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
            ],
          },
          {
            id: 'srr-sar-2',
            label: 'SAR Team 2',
            pillLabel: 'SAR Team 2',
            defaultRoleHint: 'SAR Responder',
            members: [
              {
                id: 'srr-sar2-1',
                name: 'Beah Borromeo',
                initials: 'BB',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-sar2-2',
                name: 'Arvin Lastimosa',
                initials: 'AL',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-sar2-3',
                name: 'Laurencio Canada',
                initials: 'LC',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
              {
                id: 'srr-sar2-4',
                name: 'Pedie Paul Sajulga',
                initials: 'PS',
                tier: 'member',
                width: 'w-40',
                compactAvatar: true,
              },
            ],
          },
          {
            id: 'srr-sar-3',
            label: 'SAR Team 3',
            pillLabel: 'SAR Team 3',
            defaultRoleHint: 'SAR Responder',
            members: [],
          },
        ],
      },
      {
        id: 'cluster-relief',
        lead: {
          id: 'cluster-relief-lead',
          roleTitle: 'RELIEF CLUSTER',
          name: 'Marirose Lopez',
          initials: 'ML',
          tier: 'lead',
          width: 'w-40',
        },
        members: [
          {
            id: 'cluster-relief-m1',
            name: 'Faith Nepumoceno',
            initials: 'FN',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'cluster-health',
        lead: {
          id: 'cluster-health-lead',
          roleTitle: 'HEALTH CLUSTER',
          name: 'Sheila Faciol',
          initials: 'SF',
          tier: 'lead',
          width: 'w-40',
        },
        members: [
          {
            id: 'cluster-health-m1',
            name: 'Angel Arquillano',
            initials: 'AA',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'cluster-engg',
        lead: {
          id: 'cluster-engg-lead',
          roleTitle: "ENG'G CLUSTER",
          name: 'Hector Jamora',
          initials: 'HJ',
          tier: 'lead',
          width: 'w-40',
        },
        members: [
          {
            id: 'cluster-engg-m1',
            name: 'Jay Raymond Piñero',
            initials: 'JP',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'cluster-agri',
        lead: {
          id: 'cluster-agri-lead',
          roleTitle: 'AGRI CLUSTER',
          name: 'Roldan Saragena',
          initials: 'RS',
          tier: 'lead',
          width: 'w-40',
        },
        members: [
          {
            id: 'cluster-agri-m1',
            name: 'Jayson Arcueno',
            initials: 'JA',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'cluster-vet',
        lead: {
          id: 'cluster-vet-lead',
          roleTitle: 'VET CLUSTER',
          name: 'Rose Vincoy',
          initials: 'RV',
          tier: 'lead',
          width: 'w-40',
        },
        members: [
          {
            id: 'cluster-vet-m1',
            name: 'Junrei Durado',
            initials: 'JD',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'cluster-tourism',
        lead: {
          id: 'cluster-tourism-lead',
          roleTitle: 'TOURISM CLUSTER',
          name: 'Weng Montecillo',
          initials: 'WM',
          tier: 'lead',
          width: 'w-40',
        },
        members: [
          {
            id: 'cluster-tourism-m1',
            name: 'Henry Madrona',
            initials: 'HM',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'cluster-treasury',
        lead: {
          id: 'cluster-treasury-lead',
          roleTitle: 'TREASURY REP',
          subtitle: '(Fund Donors)',
          name: '',
          initials: 'TR',
          tier: 'secondary',
          width: 'w-40',
        },
        members: [
          {
            id: 'cluster-treasury-m1',
            name: 'Rhea Siarza',
            initials: 'RS',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'cluster-pgso',
        lead: {
          id: 'cluster-pgso-lead',
          roleTitle: 'PGSO REP',
          subtitle: '(Goods Donors)',
          name: '',
          initials: 'PG',
          tier: 'secondary',
          width: 'w-40',
        },
        members: [
          {
            id: 'cluster-pgso-m1',
            name: 'Tolentino, Lina',
            initials: 'TL',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
    ],
  },
  rdana: {
    leader: {
      id: 'rdana-leader',
      roleTitle: 'Team Leader',
      name: 'Julius Camerino',
      initials: 'JC',
      tier: 'command',
      width: 'w-52',
    },
    sideStaff: [
      {
        id: 'rdana-staff-admin',
        roleTitle: 'Admin/Liaison',
        name: 'Andre',
        initials: 'AN',
        tier: 'staff',
        width: 'w-36',
        compactAvatar: true,
      },
    ],
    sectors: [
      {
        id: 'rdana-sec-infra',
        lead: {
          id: 'rdana-sec-infra-lead',
          roleTitle: 'Infrastructure',
          name: 'Ferdie Mendez',
          initials: 'FM',
          tier: 'secondary',
          width: 'w-40',
        },
        members: [
          {
            id: 'rdana-infra-m1',
            roleTitle: 'PEO REP',
            name: 'Engr. Marco Villanueva',
            initials: 'MV',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
          {
            id: 'rdana-infra-m2',
            roleTitle: 'PPDO REP',
            name: 'Arch. Elena Bautista',
            initials: 'EB',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'rdana-sec-social',
        lead: {
          id: 'rdana-sec-social-lead',
          roleTitle: 'Social',
          name: 'Jasmine Rosales',
          initials: 'JR',
          tier: 'secondary',
          width: 'w-40',
        },
        members: [
          {
            id: 'rdana-social-m1',
            roleTitle: 'PSWD REP',
            name: 'Ma. Theresa Cruz',
            initials: 'TC',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
          {
            id: 'rdana-social-m2',
            roleTitle: 'PHO REP',
            name: 'Dr. Ramon Santos',
            initials: 'RS',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'rdana-sec-prod',
        lead: {
          id: 'rdana-sec-prod-lead',
          roleTitle: 'Productivity',
          name: 'Brenda Seno',
          initials: 'BS',
          tier: 'secondary',
          width: 'w-40',
        },
        members: [
          {
            id: 'rdana-prod-m1',
            roleTitle: 'PAO',
            name: 'Mateo Mendoza',
            initials: 'MM',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
          {
            id: 'rdana-prod-m2',
            roleTitle: 'PVO',
            name: 'Dr. Clarissa Reyes',
            initials: 'CR',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
      {
        id: 'rdana-sec-cross',
        lead: {
          id: 'rdana-sec-cross-lead',
          roleTitle: 'Cross Sectoral',
          name: 'Telesforo Laplana',
          initials: 'TL',
          tier: 'secondary',
          width: 'w-40',
        },
        members: [
          {
            id: 'rdana-cross-m1',
            roleTitle: 'PENRO',
            name: 'Forester Danilo Aquino',
            initials: 'DA',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
          {
            id: 'rdana-cross-m2',
            roleTitle: 'PVO',
            name: 'Engr. Noel Navarro',
            initials: 'NN',
            tier: 'member',
            width: 'w-40',
            compactAvatar: true,
          },
        ],
      },
    ],
  },
};

function vacateCard(card: IcsPersonCard): IcsPersonCard {
  return {
    ...card,
    name: 'Vacant',
    initials: '—',
    isVacant: true,
    userId: null,
    primaryMobile: null,
    secondaryMobile: null,
    email: null,
    division: null,
    avatarUrl: null,
    isManual: undefined,
  };
}

/**
 * Pure immutable removal of a card by id across any branch of an ICS chart.
 * - Leaf/list cards are removed from their parent list.
 * - Anchored command/lead cards that own sub-trees are marked `Vacant` so the tree structure stays intact
 *   (or if an entire custom column has 0 members left, removing its vacant lead removes the empty column).
 */
export function removeCardFromIcsChart(
  source: IcsChartData,
  cardId: string
): IcsChartData {
  const next = cloneIcsChart(source);

  if (next.responsibleOfficer.id === cardId) {
    next.responsibleOfficer = vacateCard(next.responsibleOfficer);
    return next;
  }

  // IMT
  if (next.imt.leader.id === cardId) {
    next.imt.leader = vacateCard(next.imt.leader);
    return next;
  }
  next.imt.commandStaff = next.imt.commandStaff.filter((c) => c.id !== cardId);
  next.imt.sections = next.imt.sections
    .map((sec) => {
      if (sec.lead.id === cardId) {
        if (sec.members.length === 0) return null;
        return { ...sec, lead: vacateCard(sec.lead) };
      }
      return {
        ...sec,
        members: sec.members.filter((m) => m.id !== cardId),
      };
    })
    .filter((sec): sec is IcsSectionColumn => sec !== null);

  // EOC
  if (next.eoc.manager.id === cardId) {
    next.eoc.manager = vacateCard(next.eoc.manager);
    return next;
  }
  next.eoc.sideStaff = next.eoc.sideStaff.filter((c) => c.id !== cardId);
  next.eoc.coordinators = next.eoc.coordinators
    .map((coord) => {
      if (coord.lead.id === cardId) {
        const hasChildren =
          coord.deputies.length > 0 ||
          coord.teamMembers.length > 0 ||
          Boolean(coord.linksToClusters);
        if (!hasChildren) return null;
        return { ...coord, lead: vacateCard(coord.lead) };
      }
      return {
        ...coord,
        deputies: coord.deputies.filter((d) => d.id !== cardId),
        teamMembers: coord.teamMembers.filter((m) => m.id !== cardId),
      };
    })
    .filter((c): c is IcsCoordinatorColumn => c !== null);

  next.eoc.clusters = next.eoc.clusters
    .map((cluster) => {
      if (cluster.lead.id === cardId) {
        const hasSubContent =
          cluster.members.length > 0 ||
          Boolean(cluster.subColumns && cluster.subColumns.length > 0);
        if (!hasSubContent) return null;
        return { ...cluster, lead: vacateCard(cluster.lead) };
      }
      return {
        ...cluster,
        members: cluster.members.filter((m) => m.id !== cardId),
        subColumns: cluster.subColumns?.map((sub) => ({
          ...sub,
          members: sub.members.filter((m) => m.id !== cardId),
        })),
      };
    })
    .filter((cl): cl is IcsClusterColumn => cl !== null);

  // RDANA
  if (next.rdana.leader.id === cardId) {
    next.rdana.leader = vacateCard(next.rdana.leader);
    return next;
  }
  next.rdana.sideStaff = next.rdana.sideStaff.filter((c) => c.id !== cardId);
  next.rdana.sectors = next.rdana.sectors
    .map((sec) => {
      if (sec.lead.id === cardId) {
        if (sec.members.length === 0) return null;
        return { ...sec, lead: vacateCard(sec.lead) };
      }
      return {
        ...sec,
        members: sec.members.filter((m) => m.id !== cardId),
      };
    })
    .filter((sec): sec is IcsSectionColumn => sec !== null);

  return next;
}

/**
 * Pure immutable insertion/assignment of a new card into the targeted ICS branch.
 */
export function addCardToIcsChart(
  source: IcsChartData,
  target: IcsAddTarget,
  newCard: IcsPersonCard,
  subUnitLabel?: string
): IcsChartData {
  const next = cloneIcsChart(source);

  switch (target.kind) {
    case 'assign-slot': {
      const assignIfMatch = (card: IcsPersonCard): IcsPersonCard =>
        card.id === target.cardId
          ? {
              ...card,
              name: newCard.name,
              roleTitle: newCard.roleTitle || card.roleTitle,
              subtitle: newCard.subtitle ?? card.subtitle,
              initials: newCard.initials,
              isVacant: false,
              userId: newCard.userId,
              primaryMobile: newCard.primaryMobile ?? null,
              secondaryMobile: newCard.secondaryMobile ?? null,
              email: newCard.email,
              division: newCard.division,
              avatarUrl: newCard.avatarUrl,
              isManual: newCard.isManual,
            }
          : card;

      next.responsibleOfficer = assignIfMatch(next.responsibleOfficer);
      next.imt.leader = assignIfMatch(next.imt.leader);
      next.imt.commandStaff = next.imt.commandStaff.map(assignIfMatch);
      next.imt.sections = next.imt.sections.map((s) => ({
        ...s,
        lead: assignIfMatch(s.lead),
        members: s.members.map(assignIfMatch),
      }));
      next.eoc.manager = assignIfMatch(next.eoc.manager);
      next.eoc.sideStaff = next.eoc.sideStaff.map(assignIfMatch);
      next.eoc.coordinators = next.eoc.coordinators.map((c) => ({
        ...c,
        lead: assignIfMatch(c.lead),
        deputies: c.deputies.map(assignIfMatch),
        teamMembers: c.teamMembers.map(assignIfMatch),
      }));
      next.eoc.clusters = next.eoc.clusters.map((cl) => ({
        ...cl,
        lead: assignIfMatch(cl.lead),
        members: cl.members.map(assignIfMatch),
        subColumns: cl.subColumns?.map((sub) => ({
          ...sub,
          members: sub.members.map(assignIfMatch),
        })),
      }));
      next.rdana.leader = assignIfMatch(next.rdana.leader);
      next.rdana.sideStaff = next.rdana.sideStaff.map(assignIfMatch);
      next.rdana.sectors = next.rdana.sectors.map((s) => ({
        ...s,
        lead: assignIfMatch(s.lead),
        members: s.members.map(assignIfMatch),
      }));
      return next;
    }

    case 'imt-command-staff': {
      next.imt.commandStaff.push({
        ...newCard,
        width: 'w-36',
        compactAvatar: true,
      });
      return next;
    }

    case 'imt-sections': {
      next.imt.sections.push({
        id: createIcsId('imt-sec'),
        lead: { ...newCard, width: 'w-48' },
        members: [],
      });
      return next;
    }

    case 'imt-section-members': {
      const sec = next.imt.sections.find((s) => s.id === target.sectionId);
      if (sec) {
        sec.members.push({ ...newCard, width: 'w-48', compactAvatar: true });
      }
      return next;
    }

    case 'eoc-side-staff': {
      next.eoc.sideStaff.push({
        ...newCard,
        width: 'w-36',
        compactAvatar: true,
      });
      return next;
    }

    case 'eoc-coordinators': {
      next.eoc.coordinators.push({
        id: createIcsId('eoc-coord'),
        lead: { ...newCard, width: 'w-52' },
        deputies: [],
        teamMembers: [],
      });
      return next;
    }

    case 'eoc-coordinator-deputies': {
      const coord = next.eoc.coordinators.find(
        (c) => c.id === target.coordinatorId
      );
      if (coord) {
        coord.deputies.push({ ...newCard, width: 'w-52' });
      }
      return next;
    }

    case 'eoc-coordinator-team': {
      const coord = next.eoc.coordinators.find(
        (c) => c.id === target.coordinatorId
      );
      if (coord) {
        if (!coord.teamPillLabel) {
          coord.teamPillLabel = 'Team';
        }
        coord.teamMembers.push({
          ...newCard,
          width: 'w-52',
          compactAvatar: true,
        });
      }
      return next;
    }

    case 'eoc-clusters': {
      next.eoc.clusters.push({
        id: createIcsId('cluster'),
        lead: { ...newCard, width: 'w-40' },
        members: [],
      });
      return next;
    }

    case 'eoc-cluster-members': {
      const cl = next.eoc.clusters.find((c) => c.id === target.clusterId);
      if (cl) {
        cl.members.push({ ...newCard, width: 'w-40', compactAvatar: true });
      }
      return next;
    }

    case 'eoc-cluster-subcolumns': {
      const cl = next.eoc.clusters.find((c) => c.id === target.clusterId);
      if (cl) {
        const cleanPill =
          (subUnitLabel || newCard.roleTitle || 'SAR Team').trim() || 'SAR Team';
        if (!cl.subColumns) cl.subColumns = [];
        cl.subColumns.push({
          id: createIcsId('srr-team'),
          label: cleanPill,
          pillLabel: cleanPill,
          defaultRoleHint: 'Team Responder',
          members: [
            {
              ...newCard,
              roleTitle: undefined,
              width: 'w-40',
              compactAvatar: true,
            },
          ],
        });
      }
      return next;
    }

    case 'eoc-subcolumn-members': {
      const cl = next.eoc.clusters.find((c) => c.id === target.clusterId);
      const sub = cl?.subColumns?.find((s) => s.id === target.subColumnId);
      if (sub) {
        sub.members.push({ ...newCard, width: 'w-40', compactAvatar: true });
      }
      return next;
    }

    case 'rdana-side-staff': {
      next.rdana.sideStaff.push({
        ...newCard,
        width: 'w-36',
        compactAvatar: true,
      });
      return next;
    }

    case 'rdana-sectors': {
      next.rdana.sectors.push({
        id: createIcsId('rdana-sec'),
        lead: { ...newCard, width: 'w-40' },
        members: [],
      });
      return next;
    }

    case 'rdana-sector-members': {
      const sec = next.rdana.sectors.find((s) => s.id === target.sectorId);
      if (sec) {
        sec.members.push({ ...newCard, width: 'w-40', compactAvatar: true });
      }
      return next;
    }
  }
}

export interface IcsCardContactPatch {
  primaryMobile?: string | null;
  secondaryMobile?: string | null;
  email?: string | null;
}

/**
 * Pure immutable contact-details update for a card by id anywhere in an ICS chart.
 */
export function updateCardContactInIcsChart(
  source: IcsChartData,
  cardId: string,
  patch: IcsCardContactPatch
): IcsChartData {
  const next = cloneIcsChart(source);
  const patchIfMatch = (card: IcsPersonCard): IcsPersonCard =>
    card.id === cardId
      ? {
          ...card,
          primaryMobile: patch.primaryMobile ?? null,
          secondaryMobile: patch.secondaryMobile ?? null,
          email: patch.email ?? null,
        }
      : card;

  next.responsibleOfficer = patchIfMatch(next.responsibleOfficer);

  // IMT
  next.imt.leader = patchIfMatch(next.imt.leader);
  next.imt.commandStaff = next.imt.commandStaff.map(patchIfMatch);
  next.imt.sections = next.imt.sections.map((sec) => ({
    ...sec,
    lead: patchIfMatch(sec.lead),
    members: sec.members.map(patchIfMatch),
  }));

  // EOC
  next.eoc.manager = patchIfMatch(next.eoc.manager);
  next.eoc.sideStaff = next.eoc.sideStaff.map(patchIfMatch);
  next.eoc.coordinators = next.eoc.coordinators.map((coord) => ({
    ...coord,
    lead: patchIfMatch(coord.lead),
    deputies: coord.deputies.map(patchIfMatch),
    teamMembers: coord.teamMembers.map(patchIfMatch),
  }));
  next.eoc.clusters = next.eoc.clusters.map((cl) => ({
    ...cl,
    lead: patchIfMatch(cl.lead),
    members: cl.members.map(patchIfMatch),
    subColumns: cl.subColumns?.map((sub) => ({
      ...sub,
      members: sub.members.map(patchIfMatch),
    })),
  }));

  // RDANA
  next.rdana.leader = patchIfMatch(next.rdana.leader);
  next.rdana.sideStaff = next.rdana.sideStaff.map(patchIfMatch);
  next.rdana.sectors = next.rdana.sectors.map((sec) => ({
    ...sec,
    lead: patchIfMatch(sec.lead),
    members: sec.members.map(patchIfMatch),
  }));

  return next;
}
