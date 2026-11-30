'use client';

import { useLinkStatus } from 'next/link';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Spinner shown inside a `<Link>` while its navigation is pending, so a slow
 * page never looks like a dead click.
 */
const LinkPendingSpinner = ({ className }: { className?: string }) => {
  const { pending } = useLinkStatus();

  if (!pending) return null;

  return (
    <Loader2
      className={cn('h-4 w-4 animate-spin', className)}
      aria-hidden="true"
      data-testid="link-pending-spinner"
    />
  );
};

export default LinkPendingSpinner;
