/** 分层氛围背景:底色辉光 + 漂移网格 + 扫描线 + 噪点 + 巡航亮线 */
export function Ambient() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {/* 多色低位辉光 */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(900px 520px at 12% -6%, rgba(82,224,140,0.09), transparent 62%)," +
            "radial-gradient(820px 560px at 105% 108%, rgba(255,180,84,0.07), transparent 60%)," +
            "radial-gradient(640px 420px at 88% 8%, rgba(95,212,227,0.05), transparent 60%)",
        }}
      />
      {/* 漂移网格 */}
      <div className="grid-bg absolute inset-0" />
      {/* CRT 扫描线 */}
      <div className="crt absolute inset-0" />
      {/* 巡航亮线 */}
      <div
        className="absolute left-0 right-0 h-24"
        style={{
          background:
            "linear-gradient(to bottom, transparent, rgba(82,224,140,0.045), transparent)",
          animation: "sweepScan 9s linear infinite",
        }}
      />
      {/* 噪点 */}
      <div className="noise absolute inset-0" />
      {/* 暗角 */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 120% 100% at 50% 45%, transparent 55%, rgba(4,8,6,0.55) 100%)",
        }}
      />
    </div>
  );
}
