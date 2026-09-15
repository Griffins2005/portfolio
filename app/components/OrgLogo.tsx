import Image from "next/image";

export default function OrgLogo({
  src,
  alt,
  mark = false,
  seal = false,
  className = "",
}: {
  src: string;
  alt: string;
  mark?: boolean;
  seal?: boolean;
  className?: string;
}) {
  const box = seal
    ? `relative block h-14 w-14 overflow-hidden ${className}`
    : mark
      ? `relative block h-14 w-14 overflow-hidden rounded-full bg-black ${className}`
      : `relative block h-12 w-full max-w-[13.5rem] overflow-hidden ${className}`;

  return (
    <span className={box}>
      <Image
        src={src}
        alt={alt}
        fill
        className={mark ? "object-cover" : "object-contain object-left"}
        sizes="220px"
      />
    </span>
  );
}
