import './globals.css';
import { ReactNode } from 'react';

export const metadata = {
  title: 'Autonomous AI Agent',
  description: 'Interview assignment implementation'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
