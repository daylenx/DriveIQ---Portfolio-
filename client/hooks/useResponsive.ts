import { useWindowDimensions } from 'react-native';

export type ScreenSize = 'mobile' | 'tablet' | 'desktop';

const BREAKPOINTS = {
  tablet: 768,
  desktop: 1024,
};

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const screenSize: ScreenSize =
    width >= BREAKPOINTS.desktop
      ? 'desktop'
      : width >= BREAKPOINTS.tablet
        ? 'tablet'
        : 'mobile';

  const isMobile = screenSize === 'mobile';
  const isTablet = screenSize === 'tablet';
  const isDesktop = screenSize === 'desktop';
  const isWide = isTablet || isDesktop;

  const contentMaxWidth = isDesktop ? 960 : isTablet ? 720 : undefined;

  const columns = isDesktop ? 3 : isTablet ? 2 : 1;

  return {
    width,
    height,
    screenSize,
    isMobile,
    isTablet,
    isDesktop,
    isWide,
    contentMaxWidth,
    columns,
  };
}
