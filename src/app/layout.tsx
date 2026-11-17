import type { Metadata } from 'next';
import './globals.scss';

export const metadata: Metadata = {
  title: 'Gusti Cahya — n8n Automation & AI Integration Specialist',
  description: 'I turn manual busywork into workflows that run themselves. Specializing in n8n automation, AI integration, and modern web applications.',
  keywords: [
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
    title: 'Gusti Cahya — n8n Automation & AI Integration Specialist',
    description: 'I turn manual busywork into workflows that run themselves. Specializing in n8n automation, AI integration, and modern web applications.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gusti Cahya — n8n Automation & AI Integration Specialist',
    description: 'I turn manual busywork into workflows that run themselves. Specializing in n8n automation, AI integration, and modern web applications.',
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
