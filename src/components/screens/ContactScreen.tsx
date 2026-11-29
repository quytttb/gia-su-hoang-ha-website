'use client';

import { useCallback, useState } from 'react';
import Layout from '@/components/layout/Layout';
import { sendContactEmail, sendAutoReplyEmail } from '@/services/emailService';
import { saveContactMessage } from '@/actions/contact';
import { toast } from 'sonner';
import Chatbot from '@/components/shared/Chatbot';
import ContactInfoSection from '@/components/contact/ContactInfoSection';
import ContactFormSection from '@/components/contact/ContactFormSection';
import ContactFAQSection from '@/components/contact/ContactFAQSection';
import { ContactFormValues } from '@/lib/validations/contact';

async function notifyContact(data: ContactFormValues) {
  const notification = await sendContactEmail(data.name, data.email, data.phone, data.message);
  if (notification.success) await sendAutoReplyEmail(data.name, data.email);
}

const ContactScreen = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = useCallback(async (data: ContactFormValues) => {
    try {
      setLoading(true);
      const saveResult = await saveContactMessage(data);
      if (!saveResult.success) {
        toast.error('Chưa gửi được tin nhắn', { description: saveResult.error });
        return;
      }

      setSuccess(true);
      if (saveResult.data?.isNew) {
        // Email is a best-effort notification, not the record of receipt.
        void notifyContact(data).catch(() => console.warn('Không thể gửi email thông báo liên hệ'));
      }
    } catch {
      toast.error('Có lỗi xảy ra', {
        description: 'Vui lòng thử lại sau hoặc liên hệ trực tiếp qua số điện thoại.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <Layout>
      <section className="section-padding" aria-labelledby="contact-info-heading">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <ContactInfoSection />
            <div>
              <ContactFormSection
                loading={loading}
                success={success}
                onSubmit={handleSubmit}
                onResetSuccess={() => setSuccess(false)}
              />
              <ContactFAQSection />
            </div>
          </div>
        </div>
      </section>
      <Chatbot />
    </Layout>
  );
};

export default ContactScreen;
