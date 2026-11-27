// Leave Management. Padding keeps content clear of the app's floating action
// rail (right) and chat bubble (bottom-right).
export default function LeaveLayout({ children }: { children: React.ReactNode }) {
  return <div className="md:pr-12 pb-16">{children}</div>;
}
