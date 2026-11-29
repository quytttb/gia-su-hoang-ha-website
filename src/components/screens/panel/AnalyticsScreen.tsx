import ClassesStats from '@/components/panel/ClassesStats';
import PanelPageHeader from '@/components/panel/shared/PanelPageHeader';

const AnalyticsScreen = () => {
  return (
    <div className="space-y-6">
      <PanelPageHeader
        title="Thống kê"
        description="Theo dõi số liệu lớp học hiện có của trung tâm."
      />

      <ClassesStats />
    </div>
  );
};

export default AnalyticsScreen;
