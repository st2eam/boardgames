import type { CatalogCover } from "@/lib/content/catalogCovers";

interface Props {
  cover?: CatalogCover;
  sizes: string;
  priority?: boolean;
  gradient: string;
  className?: string;
  children?: React.ReactNode;
  fallbackIcon?: React.ReactNode;
}

export function GameCover({ cover, sizes, priority, gradient, className = "", children, fallbackIcon }: Props) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${className}`}>
      <GradientFallback fallbackIcon={fallbackIcon} />
      {cover && (
        <picture>
          {cover.srcSet && <source type="image/webp" srcSet={cover.srcSet} sizes={sizes} />}
          <img
            src={cover.src}
            alt=""
            style={{ objectPosition: cover.objectPosition }}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            onError={(event) => { event.currentTarget.hidden = true; }}
            draggable={false}
          />
        </picture>
      )}
      {children}
    </div>
  );
}

function GradientFallback({ fallbackIcon }: { fallbackIcon?: React.ReactNode }) {
  if (fallbackIcon) {
    return (
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        {fallbackIcon}
      </div>
    );
  }
  return (
    <div className="absolute inset-0 opacity-20" aria-hidden="true">
      <div className="absolute -top-6 -right-6 h-40 w-40 rounded-full bg-white/40" />
      <div className="absolute top-1/3 -left-4 h-28 w-28 rounded-full bg-white/25" />
      <div className="absolute bottom-1/4 right-8 h-6 w-6 rounded-full bg-white/50" />
    </div>
  );
}
