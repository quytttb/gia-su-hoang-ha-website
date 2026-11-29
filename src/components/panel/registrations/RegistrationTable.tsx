import React, { useEffect, useState } from 'react';
import { Registration } from '../../../types';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import StatusBadge from '@/components/shared/StatusBadge';
import { registrationStatusConfig } from '@/lib/ui/status-badges';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Eye, CheckCircle, XCircle, Phone, User, Book, Calendar } from 'lucide-react';
import { formatDate } from '../../../utils/helpers';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../ui/dialog';
import { Textarea } from '../../../components/ui/textarea';
import { toast } from 'sonner';
import RegistrationDetail from './RegistrationDetail';
import BulkActions from './BulkActions';
import { Checkbox } from '@/components/ui/checkbox';
import TablePagination from '@/components/panel/shared/TablePagination';

interface RegistrationTableProps {
  registrations: Registration[];
  loading: boolean;
  error?: string | null;
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  filterStatus: string;
  searchTerm: string;
  onPageChange: (page: number) => void;
  onFilterStatusChange: (status: string) => void;
  onSearchTermChange: (search: string) => void;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string, reason: string) => Promise<void>;
  onApproveMultiple?: (ids: string[]) => Promise<void>;
  onRejectMultiple?: (ids: string[], reason: string) => Promise<void>;
  onRefresh: () => void;
  /** Explicit flag for tutor tab, ensures correct column when empty */
  isTutorTab?: boolean;
}

const RegistrationTable: React.FC<RegistrationTableProps> = ({
  registrations,
  loading,
  error,
  page,
  totalPages,
  total,
  pageSize,
  filterStatus,
  searchTerm,
  onPageChange,
  onFilterStatusChange,
  onSearchTermChange,
  onApprove,
  onReject,
  onApproveMultiple,
  onRejectMultiple,
  onRefresh,
  isTutorTab: propIsTutorTab,
}) => {
  // Use explicit prop to detect tutor tab view
  const showTutorTab = Boolean(propIsTutorTab);

  const [selectedRegistration, setSelectedRegistration] = useState<Registration | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const safePage = Math.min(Math.max(page, 1), Math.max(totalPages, 1));
  const startIndex = (safePage - 1) * pageSize;

  useEffect(() => {
    const pendingIds = new Set(
      registrations.filter(registration => registration.status === 'pending').map(({ id }) => id)
    );
    setSelectedIds(ids => ids.filter(id => pendingIds.has(id)));
  }, [registrations]);

  const handleApprove = async (registration: Registration) => {
    try {
      await onApprove(registration.id);
      toast.success('Thành công', { description: 'Đã duyệt đăng ký thành công' });
      onRefresh();
    } catch {
      toast.error('Lỗi', { description: 'Không thể duyệt đăng ký' });
    }
  };

  const handleReject = async () => {
    if (!selectedRegistration || !rejectionReason.trim()) return;

    try {
      await onReject(selectedRegistration.id, rejectionReason);
      toast.success('Thành công', { description: 'Đã từ chối đăng ký' });
      setShowRejectDialog(false);
      setRejectionReason('');
      setSelectedRegistration(null);
      onRefresh();
    } catch {
      toast.error('Lỗi', { description: 'Không thể từ chối đăng ký' });
    }
  };

  const openRejectDialog = (registration: Registration) => {
    setSelectedRegistration(registration);
    setShowRejectDialog(true);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const selectableIds = registrations
        .filter(reg => reg.status === 'pending')
        .map(reg => reg.id);
      setSelectedIds(selectableIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(selectedId => selectedId !== id));
    }
  };

  const isAllSelected =
    registrations.filter(reg => reg.status === 'pending').length > 0 &&
    registrations
      .filter(reg => reg.status === 'pending')
      .every(reg => selectedIds.includes(reg.id));

  const handleApproveMultiple = async (ids: string[]) => {
    if (onApproveMultiple) {
      await onApproveMultiple(ids);
    }
  };

  const handleRejectMultiple = async (ids: string[], reason: string) => {
    if (onRejectMultiple) {
      await onRejectMultiple(ids, reason);
    }
  };

  return (
    <>
      {/* Bulk Actions */}
      {(onApproveMultiple || onRejectMultiple) && (
        <BulkActions
          selectedIds={selectedIds}
          onApproveMultiple={handleApproveMultiple}
          onRejectMultiple={handleRejectMultiple}
          onClearSelection={() => setSelectedIds([])}
        />
      )}

      <Card>
        {/* Header with filters */}
        <CardContent className="p-6 border-b">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            <div>
              <h3 className="text-lg font-semibold text-foreground">Danh sách đăng ký</h3>
              <p className="text-sm text-muted-foreground">Tổng cộng {total} đăng ký</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Input
                placeholder="Tìm kiếm theo tên, SĐT..."
                value={searchTerm}
                onChange={e => onSearchTermChange(e.target.value)}
                className="w-full sm:w-64"
              />
              <Select value={filterStatus} onValueChange={onFilterStatusChange}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Tất cả trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  <SelectItem value="pending">Chờ duyệt</SelectItem>
                  <SelectItem value="approved">Đã duyệt</SelectItem>
                  <SelectItem value="rejected">Đã từ chối</SelectItem>
                  <SelectItem value="cancelled">Đã hủy</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>

        {/* Table */}
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              {(onApproveMultiple || onRejectMultiple) && (
                <TableHead className="w-12">
                  <Checkbox
                    aria-label="Chọn tất cả đăng ký đang chờ trên trang này"
                    checked={isAllSelected}
                    onCheckedChange={checked => handleSelectAll(checked === true)}
                  />
                </TableHead>
              )}
              <TableHead>Học viên</TableHead>
              <TableHead>Phụ huynh</TableHead>
              <TableHead>{showTutorTab ? 'Gia sư' : 'Lớp học'}</TableHead>
              <TableHead>Ngày đăng ký</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={onApproveMultiple || onRejectMultiple ? 7 : 6}
                  className="text-center py-8 text-muted-foreground"
                >
                  Đang tải danh sách đăng ký...
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell
                  colSpan={onApproveMultiple || onRejectMultiple ? 7 : 6}
                  className="text-center py-8 text-destructive"
                >
                  {error}
                </TableCell>
              </TableRow>
            ) : registrations.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={onApproveMultiple || onRejectMultiple ? 7 : 6}
                  className="text-center py-8 text-muted-foreground"
                >
                  Không có đăng ký nào
                </TableCell>
              </TableRow>
            ) : (
              registrations.map(registration => (
                <TableRow key={registration.id} className="hover:bg-muted/50">
                  {(onApproveMultiple || onRejectMultiple) && (
                    <TableCell>
                      <Checkbox
                        aria-label={`Chọn đăng ký của ${registration.studentName}`}
                        checked={selectedIds.includes(registration.id)}
                        disabled={registration.status !== 'pending'}
                        onCheckedChange={checked =>
                          handleSelectOne(registration.id, checked === true)
                        }
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium text-foreground">
                          {registration.studentName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {registration.studentPhone}
                        </span>
                      </div>
                      {registration.studentSchool && (
                        <div className="flex items-center gap-2">
                          <Book className="h-4 w-4 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {registration.studentSchool}
                          </span>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium text-foreground">
                          {registration.parentName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {registration.parentPhone}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  {showTutorTab ? (
                    <TableCell>
                      <span className="text-foreground">
                        {registration.tutorType === 'teacher' ? 'Giáo viên' : 'Sinh viên'}
                      </span>
                    </TableCell>
                  ) : (
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Book className="h-4 w-4 text-muted-foreground" />
                        <span className="text-foreground">{registration.className || 'N/A'}</span>
                      </div>
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-foreground">
                        {formatDate(registration.registrationDate)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      label={
                        registrationStatusConfig[registration.status]?.label ?? registration.status
                      }
                      variant={
                        registrationStatusConfig[registration.status]?.variant ?? 'secondary'
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedRegistration(registration)}
                      >
                        <Eye className="h-4 w-4 text-foreground" />
                      </Button>
                      {registration.status === 'pending' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleApprove(registration)}
                            className="text-primary border-primary hover:bg-primary/10"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openRejectDialog(registration)}
                            className="text-destructive border-destructive hover:bg-destructive/10"
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        {!error && total > 0 && (
          <CardContent className="p-4 border-t flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
            <div className="text-sm text-muted-foreground">
              Hiển thị {startIndex + 1}-{Math.min(startIndex + registrations.length, total)} của{' '}
              {total}
            </div>
            <TablePagination
              page={safePage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              className="flex items-center justify-end gap-2"
            />
          </CardContent>
        )}
      </Card>

      {/* Registration Detail Dialog */}
      <Dialog open={!!selectedRegistration} onOpenChange={() => setSelectedRegistration(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Chi tiết đăng ký</DialogTitle>
            <DialogDescription>Thông tin chi tiết về đăng ký học viên</DialogDescription>
          </DialogHeader>
          {selectedRegistration && <RegistrationDetail registration={selectedRegistration} />}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Từ chối đăng ký</DialogTitle>
            <DialogDescription>Vui lòng nhập lý do từ chối đăng ký này</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder="Nhập lý do từ chối..."
              value={rejectionReason}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setRejectionReason(e.target.value)
              }
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={handleReject}>
              Từ chối
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default RegistrationTable;
