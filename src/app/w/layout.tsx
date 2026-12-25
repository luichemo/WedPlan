/** Guests see the couple's printed pages as designed, whatever theme the couple's own dashboard uses. */
export default function GuestLayout({ children }: { children: React.ReactNode }) {
  return <div className="guest light min-h-svh bg-page">{children}</div>;
}
