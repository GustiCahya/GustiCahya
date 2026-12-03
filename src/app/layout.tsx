import type { Metadata } from 'next';
import './globals.scss';

export const metadata: Metadata = {
  title: 'Gusti Cahya - MVP Developer & AI Integration Specialist',
  description: 'I turn manual busywork into products and workflows that run themselves. Specializing in MVP development, AI integration, and modern web applications.',
  keywords: [
    'MVP Developer',
    'n8n',
    'Automation Specialist',
    'AI Integration',
    'Workflow Automation',
    'Next.js',
    'TypeScript',
    'AI Agents',
    'Gusti Cahya'
  ],
  authors: [{ name: 'Gusti Cahya' }],
  openGraph: {
    title: 'Gusti Cahya - MVP Developer & AI Integration Specialist',
    description: 'I turn manual busywork into products and workflows that run themselves. Specializing in MVP development, AI integration, and modern web applications.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gusti Cahya - MVP Developer & AI Integration Specialist',
    description: 'I turn manual busywork into products and workflows that run themselves. Specializing in MVP development, AI integration, and modern web applications.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
