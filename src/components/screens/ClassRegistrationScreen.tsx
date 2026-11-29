'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Layout from '@/components/layout/Layout';
import { Class } from '@/types';
import { createRegistration } from '@/actions/registration';
import Chatbot from '@/components/shared/Chatbot';
import DevFormHelper from '@/components/dev/DevFormHelper';
import { sendRegistrationEmail } from '@/services/emailService';
import confetti from 'canvas-confetti';
import ClassRegistrationForm from '@/components/classes/ClassRegistrationForm';
import ClassRegistrationSummary from '@/components/classes/ClassRegistrationSummary';
import RegistrationConfirmDialogs from '@/components/shared/RegistrationConfirmDialogs';
import { ClassRegistrationFormValues } from '@/lib/validations/class-registration';

const ClassRegistrationScreen = ({ course }: { course: Class }) => {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [pendingData, setPendingData] = useState<ClassRegistrationFormValues | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  const handleSubmit = (data: ClassRegistrationFormValues) => {
    setPendingData(data);
    setShowConfirmDialog(true);
  };

  const handleConfirmSubmit = async () => {
    if (!pendingData || submitting) return;

    try {
      setSubmitting(true);
      setShowConfirmDialog(false);

      const registrationResult = await createRegistration({
        ...pendingData,
        type: 'class',
        classId: course.id,
      });
      if (!registrationResult.success) {
        toast.error(registrationResult.error ?? 'Không thể gửi đăng ký');
        return;
      }

      if (registrationResult.data?.isNew) {
        void sendRegistrationEmail(
          pendingData.name,
          '',
          pendingData.parentPhone,
          registrationResult.data.className ?? course.name,
          course.id,
          registrationResult.data.classSchedule ?? course.schedule
        ).catch(() => console.warn('Không thể gửi email thông báo đăng ký'));
      }

      setPendingData(null);
      setShowSuccessDialog(true);
    } catch {
      toast.error('Không thể gửi đăng ký. Vui lòng thử lại hoặc liên hệ qua Zalo.');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerMoreConfetti = () => {
    confetti({ particleCount: 150, spread: 100, origin: { y: 0.5 } });
  };

  return (
    <Layout>
      <div className="container-custom py-16 pb-32">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-foreground mb-6 text-center">Đăng ký lớp học</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:h-[500px]">
            <div className="md:col-span-2 flex flex-col h-full">
              <div className="bg-background p-8 rounded-lg shadow-md flex flex-col h-full">
                <ClassRegistrationForm submitting={submitting} onSubmit={handleSubmit} />
              </div>
            </div>
            <div className="flex flex-col h-full">
              <ClassRegistrationSummary course={course} />
            </div>
          </div>
        </div>
      </div>
      <Chatbot />
      <RegistrationConfirmDialogs
        variant="class"
        entityName={course.name}
        showConfirmDialog={showConfirmDialog}
        showSuccessDialog={showSuccessDialog}
        submitting={submitting}
        onConfirmOpenChange={setShowConfirmDialog}
        onSuccessOpenChange={setShowSuccessDialog}
        onConfirmSubmit={handleConfirmSubmit}
        onTriggerConfetti={triggerMoreConfetti}
        onNavigateBack={() => router.push('/classes')}
      />
      {process.env.NODE_ENV === 'development' && (
        <DevFormHelper
          onFillForm={(data: ClassRegistrationFormValues) => setPendingData(data)}
          onClearForm={() => setPendingData(null)}
        />
      )}
    </Layout>
  );
};

export default ClassRegistrationScreen;
