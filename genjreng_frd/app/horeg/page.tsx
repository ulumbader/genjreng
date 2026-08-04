"use client";
export default function HoregPage() {
  return (
    <div
      className="-mx-4 md:-mx-6 lg:-mx-8 -mt-4 md:-mt-6"
      style={{ height: "calc(100vh - 80px)" }}
    >
      <iframe
        src="https://horeg-ews.vercel.app/"
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin"
        title="Horeg EWS"
      />
    </div>
  );
}
