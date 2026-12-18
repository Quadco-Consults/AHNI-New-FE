'use client';

/**
 * One AHNi look for every page an external person sees (careers list, job / ad hoc /
 * consultant adverts, application forms, tracking, pre-boarding, onboarding, tests):
 * logo header, a centred content column, and the same footer.
 */
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const AHNI_NAME = 'Achieving Health Nigeria Initiative (AHNi)';
export const CAREERS_EMAIL = 'careers@ahnigeria.org';

export const GRANTS_EMAIL = 'grants@ahnigeria.org';

export function PublicShell({
  children,
  width = 'max-w-5xl',
  nav = true,
  brand = 'AHNi Careers',
  contactEmail = CAREERS_EMAIL,
  links,
  footerNote = 'Equal Opportunity Employer. AHNi does not charge candidates any fee.',
}: {
  children: ReactNode;
  width?: string;
  nav?: boolean;
  /** Header title (sub-grant pages use "AHNi Partners") */
  brand?: string;
  /** Footer "Questions?" address */
  contactEmail?: string;
  /** Header links; defaults to Opportunities and Track application */
  links?: { href: string; label: string }[];
  /** First footer line after the copyright (careers wording by default) */
  footerNote?: string;
}) {
  const navLinks = links ?? [
    { href: '/opportunities', label: 'Opportunities' },
    { href: '/opportunities/track', label: 'Track application' },
  ];
  return (
    <div className='flex min-h-screen flex-col bg-gray-50'>
      <header className='sticky top-0 z-40 border-b bg-white/95 backdrop-blur-sm'>
        <div className='mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6'>
          <Link href='/opportunities' className='flex items-center gap-3'>
            <Image src='/imgs/logo.png' alt='AHNi' width={40} height={40} style={{ width: 'auto', height: 40 }} />
            <div className='leading-tight'>
              <p className='text-lg font-bold text-gray-900'>{brand}</p>
              <p className='hidden text-xs text-gray-500 sm:block'>Achieving Health Nigeria Initiative</p>
            </div>
          </Link>
          {nav && (
            <nav className='flex items-center gap-1 text-sm font-medium'>
              {navLinks.map((l) => (
                <Link key={l.href} href={l.href} className='rounded-md px-3 py-2 text-gray-700 hover:bg-primary/10 hover:text-primary'>
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>

      <main className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 ${width}`}>{children}</main>

      <footer className='border-t bg-white'>
        <div className='mx-auto max-w-6xl px-4 py-6 text-center text-xs leading-relaxed text-gray-500 sm:px-6'>
          <p>
            &copy; {new Date().getFullYear()} {AHNI_NAME}. {footerNote}
          </p>
          <p className='mt-1'>
            AHNi has zero tolerance to sexual exploitation and abuse and is committed to safeguarding and child protection.
          </p>
          <p className='mt-1'>
            Questions?{' '}
            <a href={`mailto:${contactEmail}`} className='text-primary hover:underline'>
              {contactEmail}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

/** White card used for every public section. */
export function PublicCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border bg-white p-5 shadow-sm sm:p-8 ${className}`}>{children}</section>;
}

/** Standard full-page message: invalid / expired link, not found, closed, or done. */
export function PublicMessage({
  title,
  message,
  tone = 'error',
  action,
  children,
  contact = { label: 'AHNi HR', email: CAREERS_EMAIL },
}: {
  title: string;
  message?: ReactNode;
  tone?: 'error' | 'success';
  action?: { label: string; href: string };
  children?: ReactNode;
  /** Who to write to if this looks wrong (default AHNi HR) */
  contact?: { label: string; email: string };
}) {
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <PublicCard className='mx-auto max-w-xl text-center'>
      <Icon className={`mx-auto mb-4 h-14 w-14 ${tone === 'success' ? 'text-green-600' : 'text-gray-300'}`} />
      <h1 className='text-xl font-bold text-gray-900'>{title}</h1>
      {message && <div className='mt-2 text-gray-600'>{message}</div>}
      {children}
      <div className='mt-6 flex flex-wrap justify-center gap-3'>
        {action && (
          <Button asChild>
            <Link href={action.href}>{action.label}</Link>
          </Button>
        )}
        {!action && (
          <Button asChild variant='outline'>
            <Link href='/opportunities'>View opportunities</Link>
          </Button>
        )}
      </div>
      {tone === 'error' && (
        <p className='mt-4 text-xs text-gray-500'>
          If you believe this is a mistake, contact {contact.label} at{' '}
          <a href={`mailto:${contact.email}`} className='text-primary hover:underline'>
            {contact.email}
          </a>
          .
        </p>
      )}
    </PublicCard>
  );
}

export function PublicLoading() {
  return (
    <div className='flex justify-center py-24'>
      <div className='h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary' />
    </div>
  );
}
