'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Layout from '@/components/layout/Layout';
import SectionHeading from '@/components/shared/SectionHeading';
import { format, parseISO } from 'date-fns';
import Chatbot from '@/components/shared/Chatbot';
import PageHero from '@/components/shared/PageHero';
import SkeletonLoading from '@/components/shared/SkeletonLoading';
import ScheduleFilter from '@/components/schedule/ScheduleFilter';
import ScheduleTableView from '@/components/schedule/ScheduleTableView';
import ScheduleCalendarView from '@/components/schedule/ScheduleCalendarView';
import PersonalSchedulePanel from '@/components/schedule/PersonalSchedulePanel';
import { CalendarValue, ViewType } from '@/components/schedule/scheduleTypes';
import { filterSchedules } from '@/components/schedule/scheduleUtils';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAvailableScheduleDates, useSchedulesByDate } from '@/hooks/useSchedules';

const ScheduleScreen = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const { user } = useAuth();
  const [calendarValue, setCalendarValue] = useState<CalendarValue>(null);
  const [viewType, setViewType] = useState<ViewType>('table');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showCalendarEvents, setShowCalendarEvents] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterTutor, setFilterTutor] = useState('all');

  const {
    data: availableDates = [],
    isLoading: datesLoading,
    error: datesError,
  } = useAvailableScheduleDates();

  const {
    data: filteredSchedules = [],
    isLoading: schedulesLoading,
    error: schedulesError,
  } = useSchedulesByDate(selectedDate);

  useEffect(() => {
    if (availableDates.length > 0 && !selectedDate) {
      const firstDate = availableDates[0];
      setSelectedDate(firstDate);
      const calendarDate = parseISO(firstDate);
      setCalendarValue(calendarDate);
      setCurrentMonth(calendarDate);
    }
  }, [availableDates, selectedDate]);

  const availableTutors = useMemo(() => {
    if (filteredSchedules.length === 0) return [];
    return Array.from(new Set(filteredSchedules.map(s => s.tutorName))).filter(Boolean);
  }, [filteredSchedules]);

  const displaySchedules = useMemo(
    () => filterSchedules(filteredSchedules, searchKeyword, filterTutor),
    [filteredSchedules, searchKeyword, filterTutor]
  );

  const hasActiveFilters = searchKeyword !== '' || filterTutor !== 'all';
  const loading = datesLoading || (selectedDate ? schedulesLoading : datesLoading);
  const error = datesError || schedulesError;

  const handleDateChange = useCallback((date: string) => {
    setSelectedDate(date);
    const calendarDate = parseISO(date);
    setCalendarValue(calendarDate);
    setCurrentMonth(calendarDate);
  }, []);

  const handleCalendarChange = useCallback((value: CalendarValue) => {
    setCalendarValue(value);
    if (value instanceof Date) {
      setSelectedDate(format(value, 'yyyy-MM-dd'));
    }
  }, []);

  const toggleView = useCallback((type: ViewType) => {
    setViewType(type);
  }, []);

  const clearFilters = useCallback(() => {
    setSearchKeyword('');
    setFilterTutor('all');
  }, []);

  const handleActiveStartDateChange = useCallback((date: Date) => {
    setCurrentMonth(date);
  }, []);

  const toggleCalendarEvents = useCallback(() => {
    setShowCalendarEvents(prev => !prev);
  }, []);

  if (loading) {
    return (
      <Layout>
        <section className="bg-muted py-16">
          <div className="container-custom text-center">
            <SkeletonLoading type="text" count={2} className="mx-auto" />
          </div>
        </section>

        <div className="container-custom py-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="mb-8">
                <SkeletonLoading type="text" count={1} className="w-1/3" />
              </div>
              <div className="mb-8 flex justify-between">
                {[...Array(3)].map((_, i) => (
                  <SkeletonLoading key={i} type="button" width="100px" />
                ))}
              </div>
              <div className="mb-8">
                <SkeletonLoading type="table-row" count={5} />
              </div>
            </div>
            <div>
              <div className="mb-6">
                <SkeletonLoading type="text" count={1} />
              </div>
              <div className="bg-background p-6 rounded-lg shadow-md">
                <SkeletonLoading type="text" count={3} />
                <div className="mt-4">
                  <SkeletonLoading type="button" width="100%" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageHero
        id="schedule-hero-heading"
        title="Lịch Học"
        description="Xem lịch học các lớp và tra cứu lịch cá nhân"
      />

      <div className="container-custom py-12">
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              Không thể tải lịch học lúc này. Vui lòng thử lại sau.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="flex justify-between items-center mb-6">
              <SectionHeading title="Lịch học theo ngày" variant="left" />
              <Tabs value={viewType} onValueChange={v => toggleView(v as ViewType)}>
                <TabsList>
                  <TabsTrigger value="table">Dạng bảng</TabsTrigger>
                  <TabsTrigger value="calendar">Lịch</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <ScheduleFilter
              searchKeyword={searchKeyword}
              filterTutor={filterTutor}
              availableTutors={availableTutors}
              onSearchChange={setSearchKeyword}
              onTutorChange={setFilterTutor}
              onClearFilters={clearFilters}
            />

            {viewType === 'table' ? (
              <ScheduleTableView
                availableDates={availableDates}
                selectedDate={selectedDate}
                schedules={displaySchedules}
                hasActiveFilters={hasActiveFilters}
                onDateChange={handleDateChange}
                onClearFilters={clearFilters}
              />
            ) : (
              <ScheduleCalendarView
                calendarValue={calendarValue}
                currentMonth={currentMonth}
                selectedDate={selectedDate}
                availableDates={availableDates}
                displaySchedules={displaySchedules}
                tileSchedules={filteredSchedules}
                showCalendarEvents={showCalendarEvents}
                hasActiveFilters={hasActiveFilters}
                onCalendarChange={handleCalendarChange}
                onActiveStartDateChange={handleActiveStartDateChange}
                onToggleCalendarEvents={toggleCalendarEvents}
                onClearFilters={clearFilters}
              />
            )}
          </div>

          <PersonalSchedulePanel key={user?.uid ?? 'guest'} canLookup={user?.isActive === true} />
        </div>
      </div>
      <Chatbot />
    </Layout>
  );
};

export default ScheduleScreen;
