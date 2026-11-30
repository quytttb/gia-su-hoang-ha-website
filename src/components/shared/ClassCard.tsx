import Link from 'next/link';
import { Class } from '../../types';
import { calculateDiscountedPrice, formatCurrency, hasValidDiscount } from '../../utils/helpers';
import LazyImage from './LazyImage';
import LinkPendingSpinner from './LinkPendingSpinner';
import { trackClassView, trackUserEngagement } from '../../utils/analytics';
import { trackClassViewEcommerce, trackAddToCart } from '../../utils/ecommerce';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ClassCardProps {
  class: Class;
}

const ClassCard = ({ class: classData }: ClassCardProps) => {
  const {
    id,
    name,
    description,
    schedule,
    price,
    discount,
    discountEndDate,
    imageUrl,
    targetAudience,
  } = classData;

  const hasValidDiscountValue = hasValidDiscount(discount, discountEndDate);
  const finalPrice = hasValidDiscountValue ? calculateDiscountedPrice(price, discount) : price;

  const descriptionText = description
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^[\s•-]+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

  return (
    <Card className="flex flex-col overflow-hidden transition-all duration-200 hover:scale-[1.02] hover:shadow-lg max-w-[400px] w-full mx-auto">
      <Link href={`/classes/${id}`} aria-hidden="true" tabIndex={-1} className="block">
        <div className="aspect-[1180/800] w-full flex items-center justify-center bg-background">
          <LazyImage
            src={imageUrl}
            alt={name}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            className="bg-background"
          />
        </div>
      </Link>

      <CardContent className="p-5 flex flex-1 flex-col">
        <h3 className="text-xl font-bold text-foreground mb-2 line-clamp-2">
          <Link href={`/classes/${id}`} className="transition-colors hover:text-primary">
            {name}
          </Link>
        </h3>

        <p
          className="text-muted-foreground text-sm mb-4 overflow-hidden"
          style={{
            display: '-webkit-box',
            WebkitBoxOrient: 'vertical',
            WebkitLineClamp: 3,
          }}
        >
          {descriptionText}
        </p>

        <div className="mb-4 flex items-center text-sm text-muted-foreground">
          <span className="mr-2 font-medium">Lịch học:</span>
          <span>{schedule || 'Linh hoạt'}</span>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div>
            {hasValidDiscountValue ? (
              <div className="flex flex-col">
                <span className="text-muted-foreground line-through text-xs">
                  {formatCurrency(price)}
                </span>
                <span className="text-primary font-bold text-lg">{formatCurrency(finalPrice)}</span>
              </div>
            ) : (
              <span className="text-primary font-bold text-lg">{formatCurrency(price)}</span>
            )}
          </div>

          {hasValidDiscountValue ? (
            <Badge variant="destructive" className="font-semibold px-2 py-1">
              Giảm {discount}%
            </Badge>
          ) : null}
        </div>

        <div className="flex space-x-2 mt-auto">
          <Button asChild className="flex-1">
            <Link
              href={`/classes/${id}`}
              onClick={() => {
                trackClassView(id.toString(), name);
                trackClassViewEcommerce({
                  id: id.toString(),
                  name,
                  price: finalPrice,
                  category: targetAudience,
                });
                trackUserEngagement('click', 'class_detail_button');
              }}
            >
              <LinkPendingSpinner />
              Xem chi tiết
            </Link>
          </Button>

          <Button asChild variant="outline">
            <Link
              href={`/classes/${id}/register`}
              onClick={() => {
                trackAddToCart({
                  id: id.toString(),
                  name,
                  price: finalPrice,
                  category: targetAudience,
                });
                trackUserEngagement('click', 'class_register_button');
              }}
            >
              <LinkPendingSpinner />
              Đăng ký
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ClassCard;
