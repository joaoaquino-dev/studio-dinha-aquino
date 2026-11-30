interface StudioLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const sizes = {
  sm: 'h-11 w-11',
  md: 'h-16 w-16',
  lg: 'h-20 w-20',
};

export function StudioLogo({ size = 'md' }: StudioLogoProps) {
  return (
    <div
      className={`${sizes[size]} shrink-0 overflow-hidden rounded-full border-2 border-studio-rose/70 bg-studio-bg shadow-sm`}
    >
      <img
        src="/logo.jpg"
        alt="Logo Studio Dinha Aquino"
        width={80}
        height={80}
        className="h-full w-full scale-[1.12] object-cover"
      />
    </div>
  );
}
