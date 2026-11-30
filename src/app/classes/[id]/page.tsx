import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import ClassDetailScreen from '@/components/screens/ClassDetailScreen';
import { getClassById } from '@/data/classes';
import { getSchedulesByClassId } from '@/data/schedules';
import { buildMetadata } from '@/lib/metadata';
import { generateClassSEO, seoData } from '@/utils/seo';

interface ClassDetailRouteProps {
  params: Promise<{ id: string }>;
}

const getPublicClass = cache(getClassById);

export const generateMetadata = async ({ params }: ClassDetailRouteProps): Promise<Metadata> => {
  const { id } = await params;

  try {
    const classData = await getPublicClass(id);
    if (classData) {
      return buildMetadata(generateClassSEO(classData.name, classData.description, id));
    }
  } catch (error) {
    console.error('Failed to generate class metadata:', error);
  }

  return buildMetadata(seoData.classes);
};

const ClassDetailRoute = async ({ params }: ClassDetailRouteProps) => {
  const { id } = await params;
  const [course, schedules] = await Promise.all([
    getPublicClass(id),
    getSchedulesByClassId(id).catch(error => {
      console.error('Failed to load schedules for class:', id, error);
      return [];
    }),
  ]);
  if (!course) notFound();

  return <ClassDetailScreen course={course} schedules={schedules} />;
};

export default ClassDetailRoute;
