import React from 'react';

interface AgroAppLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  subtitle?: string;
  badge?: React.ReactNode;
  className?: string;
}

export const AgroAppLogo: React.FC<AgroAppLogoProps> = ({
  variant = 'light',
  size = 'md',
  showWordmark = true,
  subtitle,
  badge,
  className = '',
}) => {
  const isDark = variant === 'dark';

  const svgSizeClass =
    size === 'lg'
      ? 'w-7 h-7 sm:w-8 sm:h-8'
      : size === 'sm'
      ? 'w-5 h-5'
      : 'w-[22px] h-[22px] sm:w-6 sm:h-6';

  const wordmarkSizeClass =
    size === 'lg'
      ? 'text-xl sm:text-2xl'
      : size === 'sm'
      ? 'text-sm sm:text-base'
      : 'text-base sm:text-lg';

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={`${svgSizeClass} ${isDark ? 'text-[#10B981]' : 'text-[#059669]'} shrink-0`}
      >
        <path
          d="M12 21V11M12 11C12 6.8 15.6 4 20 4C20 8.2 16.8 11 12 11ZM12 14.5C12 11 9 8.2 5 8.2C5 11.8 8 14.5 12 14.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="4" r="1.75" fill="#F2A611" />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div
            className={`font-heading font-bold ${wordmarkSizeClass} leading-tight tracking-tight flex items-center gap-1.5 ${
              isDark ? 'text-[#F5F7F5]' : 'text-[#012d1d]'
            }`}
          >
            <span>
              Agro<span className={isDark ? 'text-[#10B981]' : 'text-[#059669]'}>App</span>
            </span>
            {badge}
          </div>
          {subtitle && (
            <div
              className={`text-[10px] font-medium leading-none mt-0.5 ${
                isDark ? 'text-[#9BB2A5]' : 'text-[#717973]'
              }`}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
