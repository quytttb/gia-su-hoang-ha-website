import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import ClassRegistrationPage from '@/components/screens/ClassRegistrationScreen';
import { getClassById } from '@/data/classes';
import { buildMetadata } from '@/lib/metadata';
import { generateRegistrationSEO } from '@/utils/seo';

interface ClassRegistrationRouteProps {
  params: Promise<{ id: string }>;
}

const getRegistrationClass = cache(getClassById);

export const generateMetadata = async ({
  params,
}: ClassRegistrationRouteProps): Promise<Metadata> => {
  const { id } = await params;

  try {
    const classData = await getRegistrationClass(id);
    if (classData) {
      return buildMetadata(generateRegistrationSEO(classData.name));
    }
  } catch (error) {
    console.error('Failed to generate registration metadata:', error);
  }

  return buildMetadata({
    title: 'Đăng ký lớp học - Trung tâm Gia Sư Hoàng Hà',
    description:
      'Đăng ký lớp học tại Trung tâm Gia Sư Hoàng Hà với quy trình nhanh chóng và tư vấn miễn phí.',
    canonical: `https://giasuhoangha.com/classes/${id}/register`,
  });
};

const ClassRegistrationRoute = async ({ params }: ClassRegistrationRouteProps) => {
  const { id } = await params;
  const course = await getRegistrationClass(id);
  if (!course) notFound();
  return <ClassRegistrationPage course={course} />;
};

export default ClassRegistrationRoute;
