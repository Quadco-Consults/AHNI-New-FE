'use client';

import { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { ChatWindowEnhanced } from './ChatWindowEnhanced';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';

// The ERP assistant is for signed-in staff; candidates, partners, the public and the sign-in pages never show it.
const PUBLIC_PREFIXES = ['/opportunities', '/jobs', '/adhoc-jobs', '/consultant-jobs', '/apply', '/test', '/preboarding', '/careers', '/portal-setup', '/sub-grants', '/partner-portal', '/auth'];

interface ChatButtonProps {
  className?: string;
}

export const ChatButton = ({ className }: ChatButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname() || '';
  if (pathname === '/' || PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))) return null;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 z-40 print:hidden p-4 bg-primary text-primary-foreground rounded-full shadow-lg hover:bg-primary/90 transition-all duration-200 hover:scale-105",
          className
        )}
      >
        <MessageCircle size={24} />
      </button>

      {isOpen && (
        <ChatWindowEnhanced
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
};