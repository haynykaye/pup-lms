// Same campus photo, tint and vignette as the login screen, as a banner.
// colors = [start, end] hex values: strong on the text side, lighter on the right so the photo shows.
export default function CampusHero({ colors = ["#5c0a14", "#2a0508"], children, className = "" }) {
  const [a, b] = colors;
  return (
    <section className={`relative isolate overflow-hidden rounded-2xl text-white shadow-[0_12px_30px_rgba(60,10,15,0.25)] ${className}`}>
      <img src="/pup-campus.png" alt="" className="absolute inset-0 -z-20 h-full w-full scale-105 object-cover blur-[2px]" />
      <div className="absolute inset-0 -z-10" style={{ background: `linear-gradient(100deg, ${a}F2 0%, ${a}CC 45%, ${b}80 100%)` }} />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(20,2,4,0.5)_100%)]" />
      {children}
    </section>
  );
}
