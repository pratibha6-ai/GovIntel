import { envelope, fail } from '@/lib/api';
import { STATE_SOURCES, coverageSummary } from '@/lib/states';
import { dbStatus } from '@/lib/db';
import { cacheStats } from '@/lib/cache';
import { samConfigured, SAM_SETUP_HINT } from '@/lib/sam';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

export async function GET() {
  try {
    const db = await dbStatus();
    return envelope(
      {
        federal: [
          { name: 'USAspending.gov Award Search API', url: 'https://api.usaspending.gov/', status: 'live', auth: 'None required',
            updateFrequency: 'Daily (FPDS feed, typically T+1 to T+3)',
            coverage: 'Prime federal contract awards and transactions from FY2008 onward via search endpoints. Sub-awards and pre-2008 data require bulk download endpoints.' },
          { name: 'USAspending.gov NAICS reference', url: 'https://api.usaspending.gov/api/v2/references/naics/', status: 'live', auth: 'None required',
            updateFrequency: 'Static per NAICS revision', coverage: 'Official NAICS code registry used for search and validation.' },
          { name: 'USAspending.gov agency reference', url: 'https://api.usaspending.gov/api/v2/references/toptier_agencies/', status: 'live', auth: 'None required',
            updateFrequency: 'Periodic', coverage: 'Top-tier awarding agency list.' },
          { name: 'SAM.gov Contract Opportunities', url: 'https://open.gsa.gov/api/get-opportunities-public-api/',
            status: samConfigured() ? 'live' : 'not_configured', auth: 'Free api.data.gov key required',
            updateFrequency: 'Continuous', coverage: 'Active and archived solicitations. Kept separate from award analytics.',
            setupHint: samConfigured() ? null : SAM_SETUP_HINT },
        ],
        states: STATE_SOURCES,
        coverage: coverageSummary(),
        infrastructure: { database: db, cache: cacheStats() },
      },
      { source: 'GovIntel source registry', sourceUrl: 'https://api.usaspending.gov/',
        notes: ['Integration status is declared per source. States marked “manual” are not scraped and contribute no records.'] },
    );
  } catch (e) {
    return fail(e);
  }
}
