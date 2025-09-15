import { useEffect, useRef } from 'react';

/**
 * Custom hook to synchronize scrolling between two elements
 * Useful for side-by-side translation interfaces
 */
export function useSynchronizedScroll() {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const isScrolling = useRef(false);

  useEffect(() => {
    const leftElement = leftRef.current;
    const rightElement = rightRef.current;

    if (!leftElement || !rightElement) return;

    const handleLeftScroll = () => {
      if (isScrolling.current) return;
      isScrolling.current = true;
      
      const scrollRatio = leftElement.scrollTop / (leftElement.scrollHeight - leftElement.clientHeight);
      const targetScrollTop = scrollRatio * (rightElement.scrollHeight - rightElement.clientHeight);
      
      rightElement.scrollTop = targetScrollTop;
      
      setTimeout(() => {
        isScrolling.current = false;
      }, 10);
    };

    const handleRightScroll = () => {
      if (isScrolling.current) return;
      isScrolling.current = true;
      
      const scrollRatio = rightElement.scrollTop / (rightElement.scrollHeight - rightElement.clientHeight);
      const targetScrollTop = scrollRatio * (leftElement.scrollHeight - leftElement.clientHeight);
      
      leftElement.scrollTop = targetScrollTop;
      
      setTimeout(() => {
        isScrolling.current = false;
      }, 10);
    };

    leftElement.addEventListener('scroll', handleLeftScroll);
    rightElement.addEventListener('scroll', handleRightScroll);

    return () => {
      leftElement.removeEventListener('scroll', handleLeftScroll);
      rightElement.removeEventListener('scroll', handleRightScroll);
    };
  }, []);

  return { leftRef, rightRef };
}
