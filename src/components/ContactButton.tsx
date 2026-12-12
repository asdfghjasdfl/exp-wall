import { ArrowUpRight } from 'lucide-react';

type ContactButtonProps = {
  label?: string;
  href?: string;
  className?: string;
};

/**
 * 药丸形联系按钮：
 * - 多色渐变背景 linear-gradient(123deg, #18011F 7%, #B600A8 37%, #7621B0 72%, #BE4C00 100%)
 * - 内阴影 + 白色 2px 外描边（outline-offset: -3px，视觉上落在按钮内侧边缘）
 * - 文字白色、大写、字距加宽；内边距与字号随断点放大
 */
export default function ContactButton({
  label = '联系我',
  href = '#contact',
  className = '',
}: ContactButtonProps) {
  return (
    <a
      href={href}
      className={`group relative inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[11px] font-medium uppercase leading-none tracking-[0.18em] text-white transition-transform duration-200 ease-out hover:scale-[1.03] active:scale-[0.99] sm:gap-2 sm:px-7 sm:py-3 sm:text-xs md:px-9 md:py-4 md:text-sm ${className}`}
      style={{
        backgroundImage:
          'linear-gradient(123deg, #18011F 7%, #B600A8 37%, #7621B0 72%, #BE4C00 100%)',
        boxShadow:
          'inset 0 2px 14px rgba(0, 0, 0, 0.55), inset 0 -2px 12px rgba(255, 255, 255, 0.14)',
        outline: '2px solid #FFFFFF',
        outlineOffset: '-3px',
      }}
    >
      <span className="whitespace-nowrap">{label}</span>
      <ArrowUpRight
        className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 md:h-4 md:w-4"
        strokeWidth={2}
        aria-hidden="true"
      />
    </a>
  );
}
