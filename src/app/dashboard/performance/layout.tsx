// Performance. Padding keeps content clear of the floating action rail and chat bubble.
export default function PerformanceLayout({ children }: { children: React.ReactNode }) {
  return <div className="md:pr-12 pb-16">{children}</div>;
}
