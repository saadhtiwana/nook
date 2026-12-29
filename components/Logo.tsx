import Image from "next/image";
import Link from "next/link";
import logo from "@/app/icon.svg";

export function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 text-[1.375rem] leading-none font-bold tracking-[-0.03em]">
      <Image src={logo} alt="" width={20} height={20} unoptimized />
      Nook
    </Link>
  );
}
