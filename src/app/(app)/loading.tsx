export default function Loading() {
  return (
    <div role="status" className="motion-safe:animate-pulse">
      <span className="sr-only">Loading</span>
      <div className="h-9 w-44 rounded-lg bg-soil-100" />
      <div className="mt-8 h-28 rounded-2xl bg-soil-50" />
      <div className="mt-6 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-xl bg-soil-50" />)}
      </div>
    </div>
  );
}
