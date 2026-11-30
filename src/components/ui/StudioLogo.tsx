interface StudioLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const sizes = {
  sm: { box: 'h-10 w-10', px: 40 },
  md: { box: 'h-14 w-14', px: 56 },
  lg: { box: 'h-20 w-20', px: 80 },
};

export function StudioLogo({ size = 'md' }: StudioLogoProps) {
  const cfg = sizes[size];
  return (
    <div
      className={`${cfg.box} shrink-0 overflow-hidden rounded-full bg-studio-bg ring-1 ring-studio-rose/65 ring-offset-2 ring-offset-studio-card`}
    >
      <img
        src="/logo.jpg"
        alt="Studio Dinha Aquino"
        width={cfg.px}
        height={cfg.px}
        fetchPriority="high"
        className="h-full w-full scale-[1.12] object-cover"
      />
    </div>
  );
}
