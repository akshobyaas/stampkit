export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-glide flex-1 flex flex-col">{children}</div>;
}
