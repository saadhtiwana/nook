import { Logo } from "./Logo";

const links = [
  { href: "/resources", label: "Rooms" },
  { href: "/api/health", label: "Service status" },
  { href: "https://github.com/saadhtiwana/csc337-lab-final", label: "Source code" },
];

export function Footer() {
  return (
    <footer className="border-t border-rule bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-x-10 gap-y-8 px-4 py-10 sm:px-8 md:flex-row md:items-end md:justify-between">
        <div>
          <Logo />
          <p className="mt-6 font-semibold">Malik Saad Hayat, FA23-BCS-046</p>
          <p className="mt-0.5 text-[0.9375rem] text-slate">CSC337 Advanced Web Technologies, lab final</p>
        </div>
        <ul className="flex flex-wrap gap-x-7 gap-y-3 text-[0.9375rem]">
          {links.map(({ href, label }) => (
            <li key={href}>
              <a href={href} className="text-slate underline-offset-4 hover:text-ink hover:underline">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
