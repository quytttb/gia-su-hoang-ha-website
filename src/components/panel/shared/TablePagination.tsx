import { Button } from '@/components/ui/button';

interface TablePaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const TablePagination = ({
  page,
  totalPages,
  onPageChange,
  className = 'flex justify-end items-center gap-2 mt-4',
}: TablePaginationProps) => {
  const normalizedTotalPages = Math.max(totalPages, 1);
  const normalizedPage = Math.min(Math.max(page, 1), normalizedTotalPages);

  return (
    <nav className={className} aria-label="Phân trang">
      <Button
        variant="outline"
        size="sm"
        className="text-foreground"
        onClick={() => onPageChange(normalizedPage - 1)}
        disabled={normalizedPage === 1}
      >
        Trước
      </Button>
      <span className="text-sm text-muted-foreground">
        Trang {normalizedPage} / {normalizedTotalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        className="text-foreground"
        onClick={() => onPageChange(normalizedPage + 1)}
        disabled={normalizedPage === normalizedTotalPages}
      >
        Sau
      </Button>
    </nav>
  );
};

export default TablePagination;
