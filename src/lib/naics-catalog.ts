/**
 * Business-category -> NAICS mapping.
 *
 * These are SUGGESTED mappings, not exclusive classifications: agencies code
 * similar work under different NAICS, and a vendor may compete across several.
 * Users can add any code from the official registry (see /naics) or type a
 * custom one - nothing here is hardcoded as the only option.
 *
 * Every description below was verified against the official USAspending NAICS
 * reference endpoint (2022 NAICS revision).
 */
export interface NaicsRef { code: string; description: string }
export interface BusinessCategory {
  id: string;
  name: string;
  blurb: string;
  codes: NaicsRef[];
}

const N: Record<string, string> = {
  '561320': 'Temporary Help Services',
  '561311': 'Employment Placement Agencies',
  '561330': 'Professional Employer Organizations',
  '541511': 'Custom Computer Programming Services',
  '541512': 'Computer Systems Design Services',
  '541513': 'Computer Facilities Management Services',
  '541519': 'Other Computer Related Services',
  '513210': 'Software Publishers',
  '518210': 'Computing Infrastructure Providers, Data Processing, Web Hosting, and Related Services',
  '541690': 'Other Scientific and Technical Consulting Services',
  '541611': 'Administrative Management and General Management Consulting Services',
  '541612': 'Human Resources Consulting Services',
  '541618': 'Other Management Consulting Services',
  '541330': 'Engineering Services',
  '541715': 'Research and Development in the Physical, Engineering, and Life Sciences (except Nanotechnology and Biotechnology)',
  '541380': 'Testing Laboratories and Services',
  '541410': 'Interior Design Services',
  '561110': 'Office Administrative Services',
  '561210': 'Facilities Support Services',
  '561410': 'Document Preparation Services',
  '517111': 'Wired Telecommunications Carriers',
  '561621': 'Security Systems Services (except Locksmiths)',
  '621999': 'All Other Miscellaneous Ambulatory Health Care Services',
  '541620': 'Environmental Consulting Services',
};

const ref = (...codes: string[]): NaicsRef[] => codes.map((code) => ({ code, description: N[code] ?? code }));

export const CATEGORIES: BusinessCategory[] = [
  { id: 'it-staffing', name: 'IT Staffing & Staff Augmentation', blurb: 'Contract staffing, placement and augmentation of technical personnel.', codes: ref('561320', '561311', '561330') },
  { id: 'it-consulting', name: 'IT Consulting', blurb: 'Systems design, integration and advisory engagements.', codes: ref('541512', '541511', '541519') },
  { id: 'software-development', name: 'Software Development', blurb: 'Custom application development and software products.', codes: ref('541511', '513210', '541512') },
  { id: 'cloud', name: 'Cloud Computing', blurb: 'Hosting, migration and managed cloud infrastructure.', codes: ref('518210', '541512', '541519') },
  { id: 'cybersecurity', name: 'Cybersecurity', blurb: 'Security engineering, monitoring, assessment and compliance.', codes: ref('541512', '541519', '541690', '561621') },
  { id: 'data-analytics', name: 'Data Analytics & Business Intelligence', blurb: 'Data engineering, warehousing, BI and reporting.', codes: ref('541511', '541512', '518210') },
  { id: 'ai-ml', name: 'Artificial Intelligence & Machine Learning', blurb: 'AI/ML research, model development and deployment.', codes: ref('541511', '541512', '541715', '518210') },
  { id: 'erp', name: 'ERP Services', blurb: 'SAP, Oracle and Workday implementation and support.', codes: ref('541511', '541512', '541611') },
  { id: 'crm', name: 'Salesforce & CRM', blurb: 'CRM platform configuration, integration and support.', codes: ref('541511', '541512', '541618') },
  { id: 'servicenow', name: 'ServiceNow', blurb: 'ITSM platform implementation and managed services.', codes: ref('541511', '541512', '541519') },
  { id: 'help-desk', name: 'Help Desk & Technical Support', blurb: 'Tier 1-3 service desk and end-user support.', codes: ref('541519', '541513', '561110') },
  { id: 'network-infra', name: 'Network & Infrastructure', blurb: 'Network engineering, data centre and infrastructure operations.', codes: ref('541512', '541513', '517111') },
  { id: 'qa-testing', name: 'Quality Assurance & Testing', blurb: 'Test engineering, automation and independent verification.', codes: ref('541511', '541512', '541380') },
  { id: 'devops', name: 'DevOps & Engineering', blurb: 'CI/CD, platform engineering and site reliability.', codes: ref('541511', '541512', '541519') },
  { id: 'project-management', name: 'Project Management', blurb: 'PMO support, programme and acquisition management.', codes: ref('541611', '541618', '541330') },
  { id: 'healthcare-it', name: 'Healthcare IT', blurb: 'EHR, health data exchange and clinical systems.', codes: ref('541511', '541512', '621999') },
  { id: 'engineering', name: 'Engineering Services', blurb: 'Systems, civil and environmental engineering support.', codes: ref('541330', '541715', '541620') },
  { id: 'management-consulting', name: 'Management Consulting', blurb: 'Strategy, operations and organisational consulting.', codes: ref('541611', '541618', '541690', '541612') },
  { id: 'admin-professional', name: 'Administrative & Professional Services', blurb: 'Office administration, facilities and document support.', codes: ref('561110', '561210', '561410') },
  { id: 'custom', name: 'Other / Custom Category', blurb: 'Start from an empty selection and pick any NAICS codes yourself.', codes: [] },
];

export const CATEGORY_BY_ID: Record<string, BusinessCategory> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const DEFAULT_CATEGORY = 'it-staffing';

export function describeNaics(code: string): string | null {
  return N[code] ?? null;
}

/** FAR set-aside codes that indicate competition restricted to small / disadvantaged business. */
export const SMALL_BUSINESS_SET_ASIDES: { code: string; label: string }[] = [
  { code: 'SBA', label: 'Small Business Set-Aside - Total' },
  { code: 'SBP', label: 'Small Business Set-Aside - Partial' },
  { code: '8A', label: '8(a) Sole Source' },
  { code: '8AN', label: '8(a) Competed' },
  { code: 'HZC', label: 'HUBZone Set-Aside' },
  { code: 'HZS', label: 'HUBZone Sole Source' },
  { code: 'SDVOSBC', label: 'SDVOSB Set-Aside' },
  { code: 'SDVOSBS', label: 'SDVOSB Sole Source' },
  { code: 'WOSB', label: 'Women-Owned Small Business' },
  { code: 'WOSBSS', label: 'WOSB Sole Source' },
  { code: 'EDWOSB', label: 'Economically Disadvantaged WOSB' },
  { code: 'EDWOSBSS', label: 'EDWOSB Sole Source' },
  { code: 'ESB', label: 'Emerging Small Business' },
  { code: 'VSA', label: 'Veteran-Owned Set-Aside' },
  { code: 'VSS', label: 'Veteran-Owned Sole Source' },
];

export const SMALL_BUSINESS_CODES = SMALL_BUSINESS_SET_ASIDES.map((s) => s.code);

export const CONTRACT_TYPES: { code: string; label: string }[] = [
  { code: 'A', label: 'BPA Call' },
  { code: 'B', label: 'Purchase Order' },
  { code: 'C', label: 'Delivery Order' },
  { code: 'D', label: 'Definitive Contract' },
];

/** Parent vehicles. Kept separate so ceiling values are never summed with order spend. */
export const IDV_TYPES: { code: string; label: string }[] = [
  { code: 'IDV_A', label: 'GWAC' },
  { code: 'IDV_B', label: 'IDC' },
  { code: 'IDV_B_A', label: 'IDC - Requirements' },
  { code: 'IDV_B_B', label: 'IDC - Indefinite Quantity' },
  { code: 'IDV_B_C', label: 'IDC - Definite Quantity' },
  { code: 'IDV_C', label: 'FSS' },
  { code: 'IDV_D', label: 'BOA' },
  { code: 'IDV_E', label: 'BPA' },
];

/**
 * Default keyword used to narrow STATE datasets, which carry no NAICS codes.
 * Applied against each dataset's description column and always disclosed in the
 * UI. Users can override it with the keyword filter.
 */
export const STATE_KEYWORD: Record<string, string | null> = {
  'it-staffing': 'STAFF AUGMENTATION',
  'it-consulting': 'CONSULTING',
  'software-development': 'SOFTWARE',
  cloud: 'CLOUD',
  cybersecurity: 'SECURITY',
  'data-analytics': 'DATA',
  'ai-ml': 'INTELLIGENCE',
  erp: 'ERP',
  crm: 'CRM',
  servicenow: 'SERVICENOW',
  'help-desk': 'HELP DESK',
  'network-infra': 'NETWORK',
  'qa-testing': 'TESTING',
  devops: 'DEVELOPMENT',
  'project-management': 'PROJECT MANAGEMENT',
  'healthcare-it': 'HEALTH',
  engineering: 'ENGINEERING',
  'management-consulting': 'CONSULTING',
  'admin-professional': 'ADMINISTRATIVE',
  custom: null,
};
