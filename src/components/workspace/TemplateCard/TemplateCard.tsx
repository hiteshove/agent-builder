import Image from 'next/image';
import { MouseEventHandler, CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export interface TemplateCardProps {
  id: string;
  name: string;
  description?: string;
  connectors: string[];
  thumbnailSrc?: string;
  accentColor?: string;
  onClick?: (templateId: string) => void;
  actionLabel?: string;
  className?: string;
}

const connectorColors = [
  'bg-blue-500',
  'bg-emerald-500',
  'bg-rose-500',
  'bg-amber-500',
  'bg-purple-500',
  'bg-slate-500',
];

const getConnectorDotClass = (index: number) =>
  connectorColors[index % connectorColors.length];

export const TemplateCard = ({
  id,
  name,
  description,
  connectors,
  thumbnailSrc = '/template-icon.png',
  accentColor,
  onClick,
  actionLabel,
  className,
}: TemplateCardProps) => {
  const handleClick: MouseEventHandler<HTMLDivElement> = () => {
    onClick?.(id);
  };

  const accentStyle: CSSProperties | undefined = accentColor
    ? { background: accentColor }
    : undefined;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick?.(id);
        }
      }}
      className={cn(
        'w-auto bg-white rounded-xl border border-zinc-100 flex flex-col shadow-sm hover:shadow-md transition-shadow duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400 cursor-pointer h-fit',
        className,
      )}
    >
      <div
        className="w-full h-24 flex items-center justify-center rounded-t-xl bg-gradient-to-br from-sky-200 to-sky-400"
        style={accentStyle}
      >
        <Image
          className="w-12 h-12 sm:w-14 sm:h-14"
          src={thumbnailSrc}
          alt={`${name} template thumbnail`}
          width={56}
          height={56}
        />
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-2">
          <div className="text-neutral-900 text-sm sm:text-base font-semibold leading-snug line-clamp-2 max-w-65">
            {name}
          </div>
          {description && (
            <p className="text-neutral-500 text-xs leading-snug line-clamp-2 max-w-72">{description}</p>
          )}
        </div>
        <div className="flex items-center justify-between">
          <div className="text-neutral-500 text-xs font-medium uppercase tracking-wide">Connectors</div>
          <div className="flex items-center gap-1">
            {connectors.slice(0, 4).map((connector, index) => {
              const initials = connector
                .split(/\s+/)
                .slice(0, 2)
                .map((word) => word[0]?.toUpperCase() ?? '')
                .join('');

              return (
                <div
                  key={`${id}-connector-${connector}-${index}`}
                  className={cn(
                    'w-6 h-6 rounded-full border border-zinc-100 flex items-center justify-center text-[10px] font-semibold text-white shadow-sm',
                    getConnectorDotClass(index),
                  )}
                  title={connector}
                >
                  {initials}
                </div>
              );
            })}
            {connectors.length > 4 && (
              <span className="text-[10px] text-neutral-400 ml-1">+{connectors.length - 4}</span>
            )}
          </div>
        </div>
        {onClick && actionLabel && (
          <div className="text-sky-600 text-xs font-semibold uppercase tracking-wide">{actionLabel}</div>
        )}
      </div>
    </div>
  );
};

export default TemplateCard;
