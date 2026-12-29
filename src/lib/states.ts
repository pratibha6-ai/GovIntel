/**
 * State procurement source directory.
 *
 * State systems are fragmented: most publish bids/solicitations as HTML behind
 * a portal, and only a minority expose structured award or spend data through
 * an open API. This registry is the single source of truth for what GovIntel
 * can and cannot pull automatically. Entries marked `manual` are NOT scraped
 * and produce NO synthetic records - the app links out to the official portal
 * instead.
 */
export type IntegrationStatus = 'live' | 'manual';

export interface StateSource {
  code: string;
  state: string;
  portalName: string;
  portalUrl: string;
  /** Populated only when integration === 'live'. */
  datasetName?: string;
  datasetId?: string;
  apiEndpoint?: string;
  apiDocs?: string;
  integration: IntegrationStatus;
  updateFrequency: string;
  /** Plain-English statement of what the numbers actually represent. */
  coverage: string;
}

const soda = (domain: string, id: string) => `https://${domain}/resource/${id}.json`;

export const STATE_SOURCES: StateSource[] = [
  // ---------------- Integrated (structured open data available) -------------
  {
    code: 'TX', state: 'Texas', portalName: 'Texas DIR / TxSmartBuy', portalUrl: 'https://www.txsmartbuy.gov/',
    datasetName: 'DIR Cooperative Contract Sales Data (FY2010–FY2025 archive)', datasetId: 'w64c-ndf7',
    apiEndpoint: soda('data.texas.gov', 'w64c-ndf7'), apiDocs: 'https://dev.socrata.com/foundry/data.texas.gov/w64c-ndf7',
    integration: 'live', updateFrequency: 'Periodic (vendor sales reporting, monthly cadence)',
    coverage: 'Purchases made by Texas public entities through Department of Information Resources cooperative IT contracts. Large share of Texas IT spend, but excludes agency procurement made outside DIR vehicles.',
  },
  {
    code: 'NY', state: 'New York', portalName: 'NYS Contract Reporter / Open Data NY', portalUrl: 'https://www.nyscr.ny.gov/',
    datasetName: 'Procurement Report for State Authorities', datasetId: 'ehig-g5x3',
    apiEndpoint: soda('data.ny.gov', 'ehig-g5x3'), apiDocs: 'https://dev.socrata.com/foundry/data.ny.gov/ehig-g5x3',
    integration: 'live', updateFrequency: 'Annual (per authority fiscal year)',
    coverage: 'Procurement transactions reported by New York State public authorities under PARA. Does NOT cover all executive-agency contracts; spend uses amount expended for the fiscal year, not contract ceiling.',
  },
  {
    code: 'WA', state: 'Washington', portalName: 'WA Dept. of Enterprise Services / WEBS', portalUrl: 'https://des.wa.gov/',
    datasetName: 'Statewide Contract (Master Contract) Sales Data by Customer, Contract and Vendor', datasetId: 'n8q6-4twj',
    apiEndpoint: soda('data.wa.gov', 'n8q6-4twj'), apiDocs: 'https://dev.socrata.com/foundry/data.wa.gov/n8q6-4twj',
    integration: 'live', updateFrequency: 'Quarterly (vendor-reported sales)',
    coverage: 'Sales reported by vendors against Washington statewide master contracts, by quarter. Excludes agency-specific contracts awarded outside the master-contract programme.',
  },
  {
    code: 'DE', state: 'Delaware', portalName: 'Delaware MMP / Government Support Services', portalUrl: 'https://mmp.delaware.gov/',
    datasetName: 'Statewide Central Contract Spend', datasetId: 'sifm-293u',
    apiEndpoint: soda('data.delaware.gov', 'sifm-293u'), apiDocs: 'https://dev.socrata.com/foundry/data.delaware.gov/sifm-293u',
    integration: 'live', updateFrequency: 'Monthly',
    coverage: 'Monthly spend recorded against Delaware statewide central contracts (GSS/GSA). Excludes agency-delegated purchases below central-contract thresholds.',
  },

  // ---------------- Portal-only (no public structured award API) ------------
  { code: 'AL', state: 'Alabama', portalName: 'Alabama Division of Purchasing', portalUrl: 'https://purchasing.alabama.gov/', integration: 'manual', updateFrequency: 'Portal updated continuously', coverage: 'Solicitations and awards published through the state purchasing portal; no public bulk award API identified.' },
  { code: 'AK', state: 'Alaska', portalName: 'Alaska Online Public Notices', portalUrl: 'https://aws.state.ak.us/OnlinePublicNotices/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Procurement notices posted by state agencies; structured award data not exposed via public API.' },
  { code: 'AZ', state: 'Arizona', portalName: 'Arizona Procurement Portal (APP)', portalUrl: 'https://app.az.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Solicitations and awards require portal access; no open award API identified.' },
  { code: 'AR', state: 'Arkansas', portalName: 'ARBuy', portalUrl: 'https://arbuy.arkansas.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid opportunities and awards via ARBuy; no public structured dataset identified.' },
  { code: 'CA', state: 'California', portalName: 'Cal eProcure', portalUrl: 'https://caleprocure.ca.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Cal eProcure publishes bid events and awards as HTML. California Open Data (data.ca.gov) hosts contract datasets per-department rather than one statewide award feed.' },
  { code: 'CO', state: 'Colorado', portalName: 'BIDS Colorado', portalUrl: 'https://www.bidscolorado.com/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Vendor Self Service bid board; no consolidated public award API identified.' },
  { code: 'CT', state: 'Connecticut', portalName: 'CTsource', portalUrl: 'https://portal.ct.gov/DAS/CTSource/CTSource', integration: 'manual', updateFrequency: 'Continuous', coverage: 'CTsource hosts solicitations and contract awards; data.ct.gov carries supplier-diversity goals rather than an award feed.' },
  { code: 'DC', state: 'District of Columbia', portalName: 'DC Office of Contracting and Procurement', portalUrl: 'https://ocp.dc.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Solicitations and awards published by OCP; no open structured award API identified.' },
  { code: 'FL', state: 'Florida', portalName: 'Florida State Purchasing / MyFloridaMarketPlace', portalUrl: 'https://www.dms.myflorida.com/business_operations/state_purchasing', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Vendor Bid System publishes solicitations; Florida Accountability Contract Tracking System (FACTS) provides contract browsing without a documented public API.' },
  { code: 'GA', state: 'Georgia', portalName: 'Team Georgia Marketplace', portalUrl: 'https://doas.ga.gov/state-purchasing', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Georgia Procurement Registry lists bids and awards; no public bulk API identified.' },
  { code: 'HI', state: 'Hawaii', portalName: 'HIePRO / HANDS', portalUrl: 'https://hands.ehawaii.gov/hands/opportunities', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Notices of solicitation and award published online; structured award export not publicly documented.' },
  { code: 'ID', state: 'Idaho', portalName: 'Idaho Division of Purchasing', portalUrl: 'https://purchasing.idaho.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Open solicitations and statewide contracts published as web listings.' },
  { code: 'IL', state: 'Illinois', portalName: 'BidBuy Illinois', portalUrl: 'https://www.bidbuy.illinois.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'BidBuy and the Illinois Procurement Bulletin publish awards; no open award API identified.' },
  { code: 'IN', state: 'Indiana', portalName: 'Indiana IDOA Procurement', portalUrl: 'https://www.in.gov/idoa/procurement/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Solicitations and active contracts published by IDOA; contract database is browse-only.' },
  { code: 'IA', state: 'Iowa', portalName: 'Iowa DAS Procurement', portalUrl: 'https://das.iowa.gov/procurement', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid opportunities and statewide contracts published online.' },
  { code: 'KS', state: 'Kansas', portalName: 'Kansas Procurement and Contracts', portalUrl: 'https://admin.ks.gov/offices/procurement-and-contracts', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid solicitations and contract listings published as documents.' },
  { code: 'KY', state: 'Kentucky', portalName: 'Kentucky eProcurement', portalUrl: 'https://finance.ky.gov/office-of-the-controller/office-of-procurement-services/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Vendor self-service portal; no public bulk award dataset identified.' },
  { code: 'LA', state: 'Louisiana', portalName: 'LaPAC', portalUrl: 'https://wwwcfprd.doa.louisiana.gov/osp/lapac/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Louisiana Procurement and Contract Network publishes bids and awards as searchable pages.' },
  { code: 'ME', state: 'Maine', portalName: 'Maine Division of Procurement Services', portalUrl: 'https://www.maine.gov/dafs/bbm/procurementservices', integration: 'manual', updateFrequency: 'Continuous', coverage: 'RFP listings and contract awards published as web pages and PDFs.' },
  { code: 'MD', state: 'Maryland', portalName: 'eMaryland Marketplace Advantage (eMMA)', portalUrl: 'https://emma.maryland.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'eMMA hosts solicitations and awards; Maryland Open Data carries related performance measures rather than an award feed.' },
  { code: 'MA', state: 'Massachusetts', portalName: 'COMMBUYS', portalUrl: 'https://www.commbuys.com/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'COMMBUYS publishes bids and awarded statewide contracts; public API not documented for bulk award export.' },
  { code: 'MI', state: 'Michigan', portalName: 'Michigan SIGMA Vendor Self Service', portalUrl: 'https://www.michigan.gov/sigma', integration: 'manual', updateFrequency: 'Continuous', coverage: 'SIGMA VSS publishes bid opportunities and contract listings; no open award API identified.' },
  { code: 'MN', state: 'Minnesota', portalName: 'Minnesota Office of State Procurement', portalUrl: 'https://mn.gov/admin/osp/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Solicitation announcements and state contract listings published online.' },
  { code: 'MS', state: 'Mississippi', portalName: 'Mississippi Contract/Bid Search', portalUrl: 'https://www.ms.gov/dfa/contract_bid_search/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Searchable contract and bid listings; no documented public API.' },
  { code: 'MO', state: 'Missouri', portalName: 'MissouriBUYS', portalUrl: 'https://oa.mo.gov/purchasing', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid board and awarded contract listings published online.' },
  { code: 'MT', state: 'Montana', portalName: 'Montana eMACS', portalUrl: 'https://spb.mt.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'State Procurement Bureau publishes solicitations and term contracts.' },
  { code: 'NE', state: 'Nebraska', portalName: 'Nebraska Materiel Purchasing', portalUrl: 'https://das.nebraska.gov/materiel/purchasing.html', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid opportunities and awarded contracts published as listings and PDFs.' },
  { code: 'NV', state: 'Nevada', portalName: 'NevadaEPro', portalUrl: 'https://nevadaepro.com/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'NevadaEPro publishes bid solicitations and awards; no public bulk API identified.' },
  { code: 'NH', state: 'New Hampshire', portalName: 'NH Bureau of Purchase and Property', portalUrl: 'https://das.nh.gov/purchasing/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid listings and statewide contracts published online.' },
  {
    code: 'NJ', state: 'New Jersey', portalName: 'NJSTART / YourMoney NJ', portalUrl: 'https://www.njstart.gov/',
    datasetName: 'YourMoney Agency Purchasing', datasetId: 'ubnu-tqu7',
    apiEndpoint: soda('data.nj.gov', 'ubnu-tqu7'), apiDocs: 'https://dev.socrata.com/foundry/data.nj.gov/ubnu-tqu7',
    integration: 'live', updateFrequency: 'Annually (fiscal year to date)',
    coverage: 'Agency purchasing totals by vendor, department and commodity sector, FY2004-present. Amounts are fiscal-year-to-date spend, pre-aggregated by the state, so there is no transaction-level detail.',
  },
  { code: 'NM', state: 'New Mexico', portalName: 'New Mexico State Purchasing Division', portalUrl: 'https://www.generalservices.state.nm.us/state-purchasing/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'ITB/RFP listings and statewide price agreements published online.' },
  { code: 'NC', state: 'North Carolina', portalName: 'NC electronic Vendor Portal (eVP)', portalUrl: 'https://evp.nc.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'eVP publishes solicitations and awards; structured statewide award export not publicly documented.' },
  { code: 'ND', state: 'North Dakota', portalName: 'North Dakota OMB Vendor Registry', portalUrl: 'https://www.nd.gov/omb/vendor/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid opportunities and awarded contracts published online.' },
  { code: 'OH', state: 'Ohio', portalName: 'OhioBuys', portalUrl: 'https://ohiobuys.ohio.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Ohio publishes bid opportunities and awarded state term schedules via searchable pages.' },
  { code: 'OK', state: 'Oklahoma', portalName: 'Oklahoma OMES Purchasing', portalUrl: 'https://oklahoma.gov/omes/services/purchasing.html', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Solicitations and statewide contracts published online.' },
  {
    code: 'OR', state: 'Oregon', portalName: 'OregonBuys', portalUrl: 'https://oregonbuys.gov/',
    datasetName: 'Purchases and Contracts Published in OregonBuys', datasetId: 'qyug-f2km',
    apiEndpoint: soda('data.oregon.gov', 'qyug-f2km'), apiDocs: 'https://dev.socrata.com/foundry/data.oregon.gov/qyug-f2km',
    integration: 'live', updateFrequency: 'Continuous',
    coverage: 'Purchase orders published through OregonBuys from July 2022. Amount is the purchase-order total, which is an order value rather than disbursed cash.',
  },
  { code: 'PA', state: 'Pennsylvania', portalName: 'PA Supplier Portal / eMarketplace', portalUrl: 'https://www.pasupplierportal.state.pa.us/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'eMarketplace publishes solicitations and contract awards; no documented bulk award API.' },
  { code: 'RI', state: 'Rhode Island', portalName: 'RI Division of Purchases', portalUrl: 'https://ridop.ri.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid solicitations and award notices published online.' },
  { code: 'SC', state: 'South Carolina', portalName: 'SC Procurement Services', portalUrl: 'https://procurement.sc.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Solicitations, intents to award and statewide contracts published as listings.' },
  { code: 'SD', state: 'South Dakota', portalName: 'South Dakota Central Services', portalUrl: 'https://boa.sd.gov/central-services/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid opportunities and state term contracts published online.' },
  { code: 'TN', state: 'Tennessee', portalName: 'Tennessee Central Procurement Office', portalUrl: 'https://www.tn.gov/generalservices/procurement.html', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Solicitations and statewide contracts published via Edison supplier portal.' },
  { code: 'UT', state: 'Utah', portalName: 'Utah Division of Purchasing', portalUrl: 'https://purchasing.utah.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid solicitations and state cooperative contracts published online.' },
  {
    code: 'VT', state: 'Vermont', portalName: 'Vermont Office of Purchasing and Contracting', portalUrl: 'https://bgs.vermont.gov/purchasing-contracting',
    datasetName: 'Purchase Orders with Vendor Information', datasetId: '8ewu-igdm',
    apiEndpoint: soda('data.vermont.gov', '8ewu-igdm'), apiDocs: 'https://dev.socrata.com/foundry/data.vermont.gov/8ewu-igdm',
    integration: 'live', updateFrequency: 'Continuous',
    coverage: 'Purchase-order lines with vendor and business unit, from July 2025. Amount is the merchandise value of each PO line. Earlier fiscal years are not published in this dataset.',
  },
  { code: 'VA', state: 'Virginia', portalName: 'eVA', portalUrl: 'https://eva.virginia.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'eVA publishes solicitations and awards; bulk award data is distributed through reports rather than an open API.' },
  { code: 'WV', state: 'West Virginia', portalName: 'wvOASIS Vendor Self Service', portalUrl: 'https://www.state.wv.us/admin/purchase/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Solicitations and awarded contracts published by the Purchasing Division.' },
  { code: 'WI', state: 'Wisconsin', portalName: 'VendorNet', portalUrl: 'https://vendornet.wi.gov/', integration: 'manual', updateFrequency: 'Continuous', coverage: 'VendorNet publishes bid notices and statewide contracts.' },
  { code: 'WY', state: 'Wyoming', portalName: 'Wyoming Procurement', portalUrl: 'https://ai.wyo.gov/divisions/general-services', integration: 'manual', updateFrequency: 'Continuous', coverage: 'Bid opportunities and statewide contracts published online.' },
];

export const LIVE_STATES = STATE_SOURCES.filter((s) => s.integration === 'live').map((s) => s.code);
export const STATE_SOURCE_BY_CODE: Record<string, StateSource> = Object.fromEntries(STATE_SOURCES.map((s) => [s.code, s]));

export function coverageSummary() {
  const live = STATE_SOURCES.filter((s) => s.integration === 'live').length;
  return { total: STATE_SOURCES.length, live, manual: STATE_SOURCES.length - live };
}
