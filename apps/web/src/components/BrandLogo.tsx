import logoUrl from "../../../../docs/assets/logo.svg";

type BrandLogoProps = {
  className?: string;
};

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <img
      alt="NexPlay"
      className={className}
      height="180"
      src={logoUrl}
      width="500"
    />
  );
}
