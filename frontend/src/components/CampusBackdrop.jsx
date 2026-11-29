// PUP campus photo with a soft maroon wash and a vignette that keeps the white card prominent.
export default function CampusBackdrop({ children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#2a0a0c] px-4 py-10">
      <img
        src="/pup-campus.png"
        alt=""
        className="absolute inset-0 h-full w-full scale-105 object-cover blur-[3px]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#5c0a14]/45 via-[#3a0509]/45 to-[#1d0406]/70" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(20,2,4,0.7)_100%)]" />
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
}
