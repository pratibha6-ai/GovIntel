import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import { Shell } from '@/components/shell';

export const metadata: Metadata = {
  title: 'GovIntel — Government Procurement Competition Intelligence',
  description:
    'Analyse real federal and state government procurement data: vendor competition, agency spending, NAICS categories, market concentration and small-business participation. Built on official public APIs.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#070c18' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('govintel-theme');if(t==='light')document.documentElement.classList.add('light');}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
