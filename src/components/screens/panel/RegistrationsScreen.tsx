'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import RegistrationTable from '@/components/panel/registrations/RegistrationTable';
import RegistrationStats from '@/components/panel/registrations/RegistrationStats';
import {
  getRegistrations,
  getRegistrationStats,
  type RegistrationListOptions,
} from '@/data/registrations';
import { getAdminClassById } from '@/data/classes';
import { approveRegistration, rejectRegistration } from '@/actions/registration';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

const RegistrationsScreen: React.FC = () => {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'class' | 'tutor'>('class');
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const classId = searchParams?.get('classId') ?? null;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, classId, filterStatus, debouncedSearch]);

  const listOptions: RegistrationListOptions = {
    page,
    kind: activeTab,
    status: filterStatus as RegistrationListOptions['status'],
    search: debouncedSearch,
    ...(activeTab === 'class' && classId ? { classId } : {}),
  };
  const registrationQuery = useQuery({
    queryKey: ['panel-registrations', user?.uid, listOptions],
    queryFn: () => getRegistrations(listOptions),
    enabled: Boolean(user?.uid),
  });
  const statsOptions = {
    kind: activeTab,
    ...(activeTab === 'class' && classId ? { classId } : {}),
  } as const;
  const statsQuery = useQuery({
    queryKey: ['panel-registration-stats', user?.uid, statsOptions],
    queryFn: () => getRegistrationStats(statsOptions),
    enabled: Boolean(user?.uid),
  });
  const classQuery = useQuery({
    queryKey: ['panel-registration-class', user?.uid, classId],
    queryFn: () => getAdminClassById(classId as string),
    enabled: Boolean(user?.uid && classId && activeTab === 'class'),
  });

  useEffect(() => {
    const serverPage = registrationQuery.data?.page;
    if (serverPage && serverPage !== page) setPage(serverPage);
  }, [page, registrationQuery.data?.page]);

  const handleApprove = async (registrationId: string) => {
    if (!user) throw new Error('Phiên đăng nhập không hợp lệ');
    const result = await approveRegistration(registrationId);
    if (!result.success) throw new Error(result.error ?? 'Không thể duyệt đăng ký');
  };

  const handleReject = async (registrationId: string, reason: string) => {
    if (!user) throw new Error('Phiên đăng nhập không hợp lệ');
    const result = await rejectRegistration(registrationId, reason);
    if (!result.success) throw new Error(result.error ?? 'Không thể từ chối đăng ký');
  };

  const handleApproveMultiple = async (registrationIds: string[]) => {
    const results = await Promise.allSettled(registrationIds.map(id => handleApprove(id)));
    const failures = results.filter(result => result.status === 'rejected');
    if (failures.length > 0) throw new Error(`Không thể duyệt ${failures.length} đăng ký`);
  };

  const handleRejectMultiple = async (registrationIds: string[], reason: string) => {
    const results = await Promise.allSettled(registrationIds.map(id => handleReject(id, reason)));
    const failures = results.filter(result => result.status === 'rejected');
    if (failures.length > 0) throw new Error(`Không thể từ chối ${failures.length} đăng ký`);
  };

  const handleRefresh = () => {
    void registrationQuery.refetch();
    void statsQuery.refetch();
  };

  useEffect(() => {
    const listener = () => handleRefresh();
    window.addEventListener('panel-global-refresh', listener);
    return () => window.removeEventListener('panel-global-refresh', listener);
  });

  const pageData = registrationQuery.data;
  const filteredClassName = classQuery.data?.name ?? '';
  const tableError = registrationQuery.error
    ? 'Không thể tải danh sách đăng ký. Vui lòng thử lại.'
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            {classId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.history.back()}
                className="p-1"
                aria-label="Quay lại"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <h2 className="text-2xl font-bold text-foreground">
              {activeTab === 'class'
                ? classId
                  ? `Đăng ký${filteredClassName ? ` - ${filteredClassName}` : ''}`
                  : 'Quản lý Đăng ký lớp học'
                : 'Quản lý Đăng ký tìm gia sư'}
            </h2>
          </div>
          <p className="text-muted-foreground">
            {activeTab === 'class'
              ? classId
                ? filteredClassName
                  ? `Xem các đăng ký cho lớp học "${filteredClassName}"`
                  : 'Xem các đăng ký của lớp học đã chọn.'
                : 'Xem và xử lý các đăng ký lớp học từ học viên.'
              : 'Xem và xử lý các yêu cầu tìm gia sư từ phụ huynh.'}
          </p>
        </div>
      </div>

      <div className="flex space-x-4 border-b mb-6">
        <Button
          variant={activeTab === 'class' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('class')}
        >
          Đăng ký lớp học
        </Button>
        <Button
          variant={activeTab === 'tutor' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('tutor')}
        >
          Tìm gia sư
        </Button>
      </div>

      {activeTab === 'class' && (
        <RegistrationStats
          stats={statsQuery.data}
          loading={statsQuery.isPending}
          error={statsQuery.isError}
        />
      )}

      <RegistrationTable
        key={activeTab}
        registrations={pageData?.registrations ?? []}
        loading={registrationQuery.isPending || registrationQuery.isFetching}
        error={tableError}
        page={pageData?.page ?? page}
        pageSize={pageData?.pageSize ?? 10}
        total={pageData?.total ?? 0}
        totalPages={pageData?.totalPages ?? 1}
        filterStatus={filterStatus}
        searchTerm={searchTerm}
        onPageChange={setPage}
        onFilterStatusChange={setFilterStatus}
        onSearchTermChange={setSearchTerm}
        onApprove={handleApprove}
        onReject={handleReject}
        onApproveMultiple={handleApproveMultiple}
        onRejectMultiple={handleRejectMultiple}
        onRefresh={handleRefresh}
        isTutorTab={activeTab === 'tutor'}
      />
    </div>
  );
};

export default RegistrationsScreen;
