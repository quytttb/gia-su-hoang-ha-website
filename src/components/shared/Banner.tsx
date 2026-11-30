import { useEffect, useState, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Banner as BannerType } from '../../types';

interface BannerProps {
  banners: BannerType[];
  autoplay?: boolean;
  interval?: number;
}

const Banner = ({ banners, autoplay = true, interval = 8000 }: BannerProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Filter only active banners and sort by order
  const activeBanners = banners.filter(banner => banner.isActive).sort((a, b) => a.order - b.order);

  // Function to reset and start timer
  const resetTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    if (autoplay && activeBanners.length > 1) {
      timerRef.current = setInterval(() => {
        setCurrentIndex(prevIndex => (prevIndex + 1) % activeBanners.length);
      }, interval);
    }
  }, [autoplay, activeBanners.length, interval]);

  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [resetTimer]);

  const handlePrev = () => {
    setCurrentIndex(prevIndex => (prevIndex - 1 + activeBanners.length) % activeBanners.length);
    resetTimer(); // Reset timer when user manually navigates
  };

  const handleNext = () => {
    setCurrentIndex(prevIndex => (prevIndex + 1) % activeBanners.length);
    resetTimer(); // Reset timer when user manually navigates
  };

  const handleIndicatorClick = (index: number) => {
    setCurrentIndex(index);
    resetTimer(); // Reset timer when user clicks indicator
  };

  // Swipe/drag logic
  let startX = 0;
  let isDragging = false;

  const handleTouchStart = (e: React.TouchEvent) => {
    startX = e.touches[0].clientX;
    isDragging = true;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const diff = e.touches[0].clientX - startX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        handlePrev();
      } else {
        handleNext();
      }
      isDragging = false;
    }
  };

  const handleTouchEnd = () => {
    isDragging = false;
  };

  // Mouse drag for desktop
  let mouseDown = false;
  let mouseStartX = 0;

  const handleMouseDown = (e: React.MouseEvent) => {
    mouseDown = true;
    mouseStartX = e.clientX;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!mouseDown) return;
    const diff = e.clientX - mouseStartX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        handlePrev();
      } else {
        handleNext();
      }
      mouseDown = false;
    }
  };

  const handleMouseUp = () => {
    mouseDown = false;
  };

  if (activeBanners.length === 0) {
    return null;
  }

  return (
    <div
      className="relative w-full overflow-hidden bg-muted h-[300px] sm:h-[360px] md:h-[420px] lg:h-[460px] xl:h-[500px] 2xl:h-[560px]"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Banner Images */}
      <div
        className="flex h-full transition-transform duration-500"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {activeBanners.map(banner => (
          <div
            key={banner.id}
            className="relative w-full h-full flex-shrink-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${banner.imageUrl})`,
            }}
          >
            {/* Chỉ hiển thị overlay khi có tiêu đề, phụ đề hoặc link */}
            {(banner.title || banner.subtitle || banner.link) && (
              <div className="absolute inset-0 flex items-center justify-center px-4">
                <div className="text-center max-w-3xl">
                  <div className="inline-block bg-black/40 backdrop-blur-sm rounded-xl px-4 py-3 sm:px-6 sm:py-4">
                    {banner.title && (
                      <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold mb-2 sm:mb-4 text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)] line-clamp-3">
                        {banner.title}
                      </h2>
                    )}
                    {banner.subtitle && (
                      <p className="text-base sm:text-lg md:text-xl lg:text-2xl mb-4 sm:mb-6 text-white/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] font-semibold line-clamp-3 md:line-clamp-none">
                        {banner.subtitle}
                      </p>
                    )}
                    {banner.link && (
                      <Button asChild size="lg" className="shadow-lg hover:shadow-xl">
                        <a href={banner.link}>Xem thêm</a>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      {activeBanners.length > 1 && (
        <>
          <Button
            variant="secondary"
            size="icon"
            className="hidden lg:inline-flex absolute z-10 top-1/2 left-4 -translate-y-1/2 h-10 w-10 bg-background/80 hover:bg-background"
            onClick={handlePrev}
            aria-label="Banner trước"
          >
            <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="hidden lg:inline-flex absolute z-10 top-1/2 right-4 -translate-y-1/2 h-10 w-10 bg-background/80 hover:bg-background"
            onClick={handleNext}
            aria-label="Banner sau"
          >
            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
          </Button>
        </>
      )}

      {/* Indicators */}
      {activeBanners.length > 1 && (
        <div className="absolute z-10 bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
          {activeBanners.map((_, index) => (
            <Button
              key={index}
              variant="ghost"
              size="icon"
              className={`w-3 h-3 rounded-full p-0 min-w-0 ${
                index === currentIndex ? 'bg-primary' : 'bg-background'
              }`}
              onClick={() => handleIndicatorClick(index)}
              aria-label={`Chuyển đến banner ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Banner;
