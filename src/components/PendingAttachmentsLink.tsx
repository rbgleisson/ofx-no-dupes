import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useOrganization } from '@/hooks/useOrganization';
import { countPendingAttachments } from '@/lib/pendingAttachments';
import { cn } from '@/lib/utils';

/** Item de menu "Anexos pendentes" com o contador da organização. */
const PendingAttachmentsLink = ({ className }: { className?: string }) => {
  const { organizationId } = useOrganization();
  const { data: count = 0 } = useQuery({
    queryKey: ['pending-attachments', organizationId, 'count'],
    queryFn: () => countPendingAttachments(organizationId!),
    enabled: Boolean(organizationId),
  });

  return (
    <Button asChild size="sm" variant="outline" className={cn(className)}>
      <Link to="/app/anexos">
        <Inbox className="w-4 h-4 mr-1.5" />
        Anexos pendentes
        {count > 0 && (
          <Badge className="ml-2 px-1.5 py-0 text-xs" aria-label={`${count} pendentes`}>
            {count}
          </Badge>
        )}
      </Link>
    </Button>
  );
};

export default PendingAttachmentsLink;
