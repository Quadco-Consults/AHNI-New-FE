// Keeps Time Management content clear of the app's floating action rail
// (right edge) and chat bubble (bottom-right).
export default function TimeManagementLayout({ children }: { children: React.ReactNode }) {
  return <div className="md:pr-12 pb-16">{children}</div>;
}
