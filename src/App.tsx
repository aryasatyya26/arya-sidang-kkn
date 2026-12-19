import { useCallback, useEffect, useMemo, useState } from "react";
import ThreeBackground from "./ThreeBackground";
import EntranceScene, { EarthFocusOverlay } from "./EntranceScene";

type IconName =
  | "arrow-left"
  | "arrow-right"
  | "chart"
  | "check"
  | "chevron"
  | "database"
  | "leaf"
  | "map"
  | "message"
  | "people"
  | "scale"
  | "shield"
  | "spark"
  | "target"
  | "trend"
  | "wallet";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    "arrow-left": (
      <>
        <path d="m15 18-6-6 6-6" />
        <path d="M9 12h10" />
      </>
    ),
    "arrow-right": (
      <>
        <path d="m9 18 6-6-6-6" />
        <path d="M15 12H5" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V9" />
        <path d="M10 19V5" />
        <path d="M16 19v-7" />
        <path d="M22 19H2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    database: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
        <path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
      </>
    ),
    leaf: (
      <>
        <path d="M11 20A7 7 0 0 1 9.8 6.1C13.3 3.7 18 4 21 4c0 3 .3 7.7-2.1 11.2A7 7 0 0 1 11 20Z" />
        <path d="M4 21c3-5 7-8 13-11" />
      </>
    ),
    map: (
      <>
        <path d="m3 6 5-3 8 3 5-3v15l-5 3-8-3-5 3Z" />
        <path d="M8 3v15" />
        <path d="M16 6v15" />
      </>
    ),
    message: (
      <>
        <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
        <path d="M8 9h8" />
        <path d="M8 13h5" />
      </>
    ),
    people: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.9" />
        <path d="M16 3.1a4 4 0 0 1 0 7.8" />
      </>
    ),
    scale: (
      <>
        <path d="M12 3v18" />
        <path d="M5 7h14" />
        <path d="m5 7-3 6h6Z" />
        <path d="m19 7-3 6h6Z" />
        <path d="M8 21h8" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5Z" />
        <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    trend: (
      <>
        <path d="m3 17 6-6 4 4 8-9" />
        <path d="M15 6h6v6" />
      </>
    ),
    wallet: (
      <>
        <path d="M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v12H5a3 3 0 0 1-3-3V6" />
        <path d="M16 14h.01" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width={size}
    >
      {paths[name]}
    </svg>
  );
}

function Eyebrow({ number, children }: { number: string; children: React.ReactNode }) {
  return (
    <div className="eyebrow">
      <span>{number}</span>
      <div className="eyebrow-line" />
      <p>{children}</p>
    </div>
  );
}

function Pill({
  children,
  tone = "mint",
}: {
  children: React.ReactNode;
  tone?: "mint" | "amber" | "slate";
}) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function AnimatedNumber({
  active,
  decimals = 0,
  prefix = "",
  suffix = "",
  value,
}: {
  active: boolean;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  value: number;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!active) {
      setDisplay(0);
      return;
    }
    const start = performance.now();
    const duration = 950;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(value * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, value]);

  return (
    <>{`${prefix}${display.toLocaleString("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`}</>
  );
}

const dustParticles = Array.from({ length: 14 }, (_, index) => ({
  delay: `${-(index * 1.37) % 15}s`,
  duration: `${12 + (index % 7) * 2.4}s`,
  left: `${(index * 37 + 11) % 100}%`,
  size: `${1 + (index % 4) * 0.7}px`,
  top: `${(index * 53 + 7) % 100}%`,
  travel: `${18 + (index % 5) * 9}px`,
  tone: index % 3 === 0 ? "amber" : "cyan",
}));

function AmbientBackground() {
  return (
    <div className="ambient-scene bg-layer" aria-hidden="true">
      <div className="aurora bg-layer aurora-indigo" />
      <div className="aurora bg-layer aurora-cyan" />
      <div className="aurora bg-layer aurora-violet" />
      <div className="ambient-grid bg-layer" />
      <div className="dust-field bg-layer">
        {dustParticles.map((particle, index) => (
          <i
            className={`dust bg-layer dust-${particle.tone}`}
            key={index}
            style={
              {
                "--dust-delay": particle.delay,
                "--dust-duration": particle.duration,
                "--dust-left": particle.left,
                "--dust-size": particle.size,
                "--dust-top": particle.top,
                "--dust-travel": particle.travel,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}

function CoverSlide({ goTo }: { goTo: (index: number) => void }) {
  return (
    <section className="slide cover">
      <div className="cover-grid" />
      <div className="orb orb-one" />
      <div className="orb orb-two" />
      <div className="cover-top">
        <Pill tone="slate">SIDANG KONVERSI KKN TEMATIK · GRADASI</Pill>
      </div>
      <div className="cover-content">
        <div className="cover-kicker">
          <span>KKN Tematik GRADASI</span>
          <span className="dot" />
          Pengelolaan Sampah & Tong Kompos
        </div>
        <h1>
          Transformasi Digital
          <br />
          Pengelolaan Sampah
          <br />
          <em>Rumah Tangga.</em>
        </h1>
        <p className="cover-full-title">
          Analisis Pelaksanaan KKN Tematik GRADASI “Sampah Tuntas” Berdasarkan Komunikasi dan
          Negosiasi, Manajemen Proyek, serta Teknologi Pengelolaan Keuangan (Studi Kasus
          Implementasi Edukasi Pemilahan Sampah Rumah Tangga dalam Program KKN Tematik Sampah pada
          RT 02/RW 03 Kelurahan Ciateul, Kecamatan Regol, Kota Bandung)
        </p>
        <p className="cover-location">
          <Icon name="map" size={17} />
          <span>
            RT 02 / RW 03 Komplek PLN Gang
            <br />
            Kelurahan Ciateul · Kecamatan Regol · Kota Bandung
          </span>
        </p>
        <button className="explore-button" onClick={() => goTo(1)}>
          Mulai presentasi <Icon name="arrow-right" size={18} />
        </button>
      </div>
      <aside className="identity-card glass-card">
        <div className="identity-head">
          <span className="avatar">AN</span>
          <div>
            <p>Disusun oleh</p>
            <strong>Aryasatya Naryama</strong>
          </div>
        </div>
        <div className="identity-row">
          <span>NPM</span>
          <strong>20251620004</strong>
        </div>
        <div className="identity-row">
          <span>Beban konversi</span>
          <strong>9 SKS / 405 JP</strong>
        </div>
        <div className="identity-row">
          <span>Kelompok</span>
          <strong>9</strong>
        </div>
        <div className="course-chips">
          <span>BD1301</span>
          <span>BD1302</span>
          <span>BD1304</span>
        </div>
        <div className="examiner-heading">
          <span className="examiner-dots">
            <i />
            <i />
            <i />
          </span>
          <div>
            <strong>3 Dosen Penguji</strong>
            <span>Panel asesmen terintegrasi</span>
          </div>
        </div>
        <div className="examiner-list">
          <div>
            <span>BD1301 · Business Communication & Negotiation</span>
            <strong>Dr. Galuh Boga Kuswara, S.E., M.M.</strong>
          </div>
          <div>
            <span>BD1302 · Project Management Integration</span>
            <strong>Mega Zhafarina Purwono, S.Stat., M.B.A.</strong>
          </div>
          <div>
            <span>BD1304 · Technology of Company Treasury</span>
            <strong>R. Lutfi Zakaria, S.T., M.M.</strong>
          </div>
        </div>
      </aside>
      <p className="cover-footnote">
        UNIVERSITAS KEBANGSAAN REPUBLIK INDONESIA — PROGRAM STUDI BISNIS DIGITAL
      </p>
    </section>
  );
}

const problems = [
  {
    icon: "chart" as IconName,
    stat: ">4.489",
    unit: "ton / hari",
    title: "Timbulan skala kawasan",
    text: "DLH Jabar (2023): pola kumpul–angkut–buang membebani Bandung Raya.",
  },
  {
    icon: "map" as IconName,
    stat: "01",
    unit: "titik kritis",
    title: "Sampah liar berulang",
    text: "Pembuangan liar berulang terjadi di lahan kosong samping rumah terbengkalai Komplek PLN Gang.",
  },
  {
    icon: "message" as IconName,
    stat: "3×",
    unit: "jadwal / pekan",
    title: "Ritme belum sinkron",
    text: "Gaslah RW 03 (Pak Mugi) tak rutin masuk gang pada Kamis; sampah umum diangkut Rabu & Jumat sehingga organik terpilah tercampur lagi.",
  },
];

function ProblemSlide({ active }: { active: boolean }) {
  return (
    <section className="slide">
      <Eyebrow number="01">KONTEKS & URGENSI</Eyebrow>
      <div className="section-title-row">
        <div>
          <h2>
            Sistem lokal menghadapi
            <br />
            <em>tiga titik friksi.</em>
          </h2>
        </div>
        <p>Observasi awal 27 & 30 Okt 2026: perilaku, ruang, dan jadwal angkut belum terhubung.</p>
      </div>
      <div className="problem-grid">
        {problems.map((item, index) => (
          <article className="problem-card glass-card" key={item.title}>
            <div className="problem-card-top">
              <span className="icon-box">
                <Icon name={item.icon} />
              </span>
              <span className="card-index">0{index + 1}</span>
            </div>
            <div className="problem-stat">
              <strong>
                {index === 0 ? (
                  <AnimatedNumber active={active} value={4489} prefix=">" />
                ) : index === 1 ? (
                  <AnimatedNumber active={active} value={1} decimals={0} prefix="0" />
                ) : (
                  item.stat
                )}
              </strong>
              <span>{item.unit}</span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <div className="problem-reveal">
              <span>Lihat implikasi</span>
              <Icon name="chevron" size={16} />
            </div>
          </article>
        ))}
      </div>
      <div className="insight-strip">
        <Icon name="target" size={18} />
        <strong>Hipotesis intervensi</strong>
        <span>
          Penyelarasan komunikasi + jadwal + data akan mengubah sampah dari beban menjadi aset
          terukur.
        </span>
      </div>
    </section>
  );
}

function PosterMockup() {
  return (
    <div className="poster-wrap" aria-label="Preview poster panduan pemilahan">
      <div className="poster-paper">
        <div className="poster-brand">
          <Icon name="leaf" size={13} /> RW 03 HIJAU
        </div>
        <strong>
          KENALI
          <br />
          SAMPAHMU
        </strong>
        <div className="poster-bins">
          <div>
            <i className="bin green" />
            <span>
              Organik
              <br />
              Gaslah
            </span>
          </div>
          <div>
            <i className="bin blue" />
            <span>
              Anorganik
              <br />
              Bank Sampah
            </span>
          </div>
          <div>
            <i className="bin red" />
            <span>
              Residu
              <br />
              TPA
            </span>
          </div>
        </div>
        <small>4 LANGKAH PILAH · GERAKAN SAMPAH TUNTAS RW 03 CIATEUL</small>
      </div>
    </div>
  );
}

function CommunicationSlide({ active }: { active: boolean }) {
  return (
    <section className="slide">
      <Eyebrow number="02">PILAR 1 · BD1301</Eyebrow>
      <div className="section-title-row compact">
        <div>
          <h2>
            Komunikasi yang
            <br />
            <em>menggerakkan aksi.</em>
          </h2>
        </div>
        <div className="course-label">
          <Icon name="message" />
          <div>
            <strong>Business Communication</strong>
            <span>& Negotiation</span>
          </div>
        </div>
      </div>
      <div className="strategy-grid">
        <article className="strategy-card glass-card door-card">
          <div className="strategy-header">
            <span className="icon-box">
              <Icon name="people" />
            </span>
            <Pill>HIGH-TOUCH</Pill>
          </div>
          <span className="strategy-number">01</span>
          <h3>
            Edukasi
            <br />
            Door-to-Door
          </h3>
          <p>
            Komunikasi interpersonal (DeVito): edukasi personal 5–7 menit per rumah, langsung pada
            sumber sampah.
          </p>
          <div className="mini-metrics">
            <div>
              <strong>5–7</strong>
              <span>menit / KK</span>
            </div>
            <div>
              <strong>
                <AnimatedNumber active={active} value={9} />
              </strong>
              <span>KK</span>
            </div>
            <div>
              <strong>
                <AnimatedNumber active={active} value={28} />
              </strong>
              <span>jiwa</span>
            </div>
          </div>
        </article>
        <article className="strategy-card glass-card poster-card">
          <div className="poster-copy">
            <div className="strategy-header">
              <span className="icon-box">
                <Icon name="spark" />
              </span>
              <Pill tone="amber">VISUAL CUE</Pill>
            </div>
            <span className="strategy-number">02</span>
            <h3>
              Poster
              <br />
              Color-Coding
            </h3>
            <p>
              Komunikasi visual digital (ELM) untuk 7 RT: warna, empat langkah, dan tujuan pilah
              yang mudah diingat.
            </p>
          </div>
          <PosterMockup />
        </article>
        <article className="strategy-card glass-card negotiation-card">
          <div className="strategy-header">
            <span className="icon-box">
              <Icon name="scale" />
            </span>
            <Pill>WIN–WIN</Pill>
          </div>
          <span className="strategy-number">03</span>
          <h3>
            Negosiasi
            <br />
            Multi-Pihak
          </h3>
          <p>Principled Negotiation (Fisher & Ury): kepentingan bersama, bukan posisi.</p>
          <div className="negotiation-flow">
            <div>
              <span>PAK MUGI · GASLAH</span>
              <strong>Solusi win-win dengan Ketua RT 02</strong>
            </div>
            <i />
            <div>
              <span>PENGELOLA TAMAN CIATEUL</span>
              <strong>Koordinasi lokasi & operasional Tong Kompos</strong>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

const weeks = [
  { week: "W1", title: "Discover", detail: "Observasi & pemetaan" },
  { week: "W2", title: "Design", detail: "Materi & koordinasi" },
  { week: "W3", title: "Deploy", detail: "Edukasi & pemilahan" },
  { week: "W4", title: "Measure", detail: "Timbang & audit data" },
  { week: "W5", title: "Improve", detail: "Evaluasi & serah terima" },
];

function ProjectSlide({ active }: { active: boolean }) {
  const [selected, setSelected] = useState(2);
  return (
    <section className="slide">
      <Eyebrow number="03">PILAR 2 · BD1302</Eyebrow>
      <div className="section-title-row compact">
        <div>
          <h2>
            Dari rencana menjadi
            <br />
            <em>sistem yang berjalan.</em>
          </h2>
        </div>
        <div className="headline-stat">
          <strong>
            <AnimatedNumber active={active} value={25} />
          </strong>
          <span>
            hari kerja
            <br />
            27 Okt–30 Nov 2026
          </span>
        </div>
      </div>
      <div className="project-scope">
        <span>5 minggu</span>
        <span>6 fase LLDIKTI</span>
        <span>10 langkah tata laksana kunjungan</span>
      </div>
      <div className="timeline glass-card">
        <div className="timeline-track" />
        {weeks.map((item, index) => (
          <button
            className={`timeline-step ${selected === index ? "active" : ""}`}
            key={item.week}
            onClick={() => setSelected(index)}
          >
            <span className="timeline-dot">{item.week}</span>
            <strong>{item.title}</strong>
            <small>{item.detail}</small>
          </button>
        ))}
      </div>
      <div className="project-bottom">
        <article className="wbs-card glass-card">
          <div className="card-heading">
            <div>
              <span>WORK BREAKDOWN STRUCTURE</span>
              <h3>Operasi berbasis klaster RT</h3>
            </div>
            <Icon name="people" />
          </div>
          <div className="wbs-visual">
            <div className="wbs-main">
              <strong>21</strong>
              <span>Mahasiswa</span>
            </div>
            <div className="wbs-connector" />
            <div className="rt-nodes">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <span key={n}>RT {String(n).padStart(2, "0")}</span>
              ))}
            </div>
          </div>
          <p>
            <strong>3 orang / RT</strong> · Penulis PIC 9 KK RT 02 dan desainer poster RW 03.
          </p>
        </article>
        <article className="corrective-card">
          <div className="comparison baseline">
            <span>BASELINE</span>
            <h3>Waktu timbang tidak seragam</h3>
            <p>Jadwal belum rutin masuk gang kecil; sampah terpilah berisiko tercampur lagi.</p>
          </div>
          <div className="corrective-arrow">
            <Icon name="arrow-right" size={18} />
          </div>
          <div className="comparison corrective">
            <span>CORRECTIVE ACTION</span>
            <h3>SOP Kamis · 09.00 WIB</h3>
            <p>
              Timbang sebelum angkut, selaraskan jadwal Gaslah, dan olah organik melalui Tong Kompos
              Taman Ciateul.
            </p>
            <div className="sop-status">
              <i />
              <strong>SOP DITERAPKAN</strong>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

const wasteData = [
  { name: "Organik", kg: 55.48, percent: 50.46, color: "#06b6d4" },
  { name: "Anorganik", kg: 38.81, percent: 35.3, color: "#38d8f2" },
  { name: "Residu", kg: 15.65, percent: 14.24, color: "#f5b942" },
];

const compostConversionRate = 0.35;
const compostPricePerKg = 5000;
const inorganicPricePerKg = 2500;
const mediaAndSacksCost = 35000;
const activatorAndTransportCost = 15000;
const compostOutputKg = wasteData[0].kg * compostConversionRate;
const inorganicCashIncome = Math.round(wasteData[1].kg * inorganicPricePerKg);
const compostEconomicValue = Math.round(compostOutputKg * compostPricePerKg);
const operatingCosts = mediaAndSacksCost + activatorAndTransportCost;
const economicSurplus = inorganicCashIncome + compostEconomicValue - operatingCosts;
const cashSurplus = inorganicCashIncome - operatingCosts;

function formatRupiah(value: number) {
  return value.toLocaleString("id-ID");
}

function AuditSlide({ active }: { active: boolean }) {
  return (
    <section className="slide">
      <Eyebrow number="04">PILAR 3 · BD1304</Eyebrow>
      <div className="section-title-row audit-title">
        <div>
          <h2>
            Setiap kilogram
            <br />
            <em>punya jejak data.</em>
          </h2>
        </div>
        <div className="audit-total">
          <span>TOTAL TERKUMPUL</span>
          <strong>
            <AnimatedNumber active={active} value={109.94} decimals={2} suffix=" kg" />
          </strong>
          <small>23 transaksi · 04–18 Nov 2026</small>
        </div>
      </div>
      <div className="audit-grid">
        <article className="composition-card glass-card">
          <div className="card-heading">
            <div>
              <span>KOMPOSISI SAMPAH</span>
              <h3>Distribusi hasil audit</h3>
            </div>
            <Icon name="chart" />
          </div>
          <div className="composition-list">
            {wasteData.map((item) => (
              <div className="composition-row" key={item.name}>
                <div className="composition-label">
                  <i style={{ background: item.color }} />
                  <strong>{item.name}</strong>
                  <span>{item.kg.toLocaleString("id-ID")} kg</span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={
                      {
                        "--bar-width": `${item.percent}%`,
                        background: item.color,
                      } as React.CSSProperties
                    }
                  />
                </div>
                <strong className="percentage">{item.percent.toLocaleString("id-ID")}%</strong>
              </div>
            ))}
          </div>
          <div className="donut-summary">
            <div className="donut" />
            <p>
              <strong>85,76%</strong>
              <span>
                berhasil dialihkan
                <br />
                dari TPA
              </span>
            </p>
          </div>
        </article>
        <div className="audit-side">
          <article className="finding-card glass-card">
            <span className="finding-icon">
              <Icon name="database" />
            </span>
            <div>
              <span>DATA CLEANSING · TEMUAN 01</span>
              <h3>Konsolidasi identitas “Tjong Sen”</h3>
              <p>
                Nama “Tjong Seen” pada No. 23B disatukan dengan “Tjong Sen” agar ledger mencatat
                satu entitas.
              </p>
            </div>
            <span className="verified-chip">
              <Icon name="check" size={14} /> RESOLVED
            </span>
          </article>
          <article className="verification-card glass-card">
            <div className="scale-screen">
              <span>08.42</span>
              <strong>
                4.26<small> kg</small>
              </strong>
              <i>STABLE</i>
            </div>
            <div className="verification-copy">
              <Pill>PHOTO EVIDENCE</Pill>
              <h3>Verifikasi timbangan digital</h3>
              <p>COSO: pisahkan tugas; foto timbangan koper digital menjadi bukti silang ledger.</p>
              <div className="verify-line">
                <Icon name="shield" size={16} />
                <span>Wadah alternatif: plastik 3L = 5 kg · ember 20L = 10 kg</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function CashflowSlide() {
  const [mode, setMode] = useState<"economic" | "cash">("economic");
  const economic = mode === "economic";
  return (
    <section className="slide">
      <Eyebrow number="05">EKONOMI SIRKULAR</Eyebrow>
      <div className="section-title-row compact">
        <div>
          <h2>
            Sampah menciptakan
            <br />
            <em>nilai yang terukur.</em>
          </h2>
        </div>
        <div className="cashflow-controls">
          <Pill tone="amber">SIMULASI</Pill>
          <div className="toggle" role="group" aria-label="Mode perhitungan">
            <button className={economic ? "active" : ""} onClick={() => setMode("economic")}>
              Nilai Ekonomi
            </button>
            <button className={!economic ? "active" : ""} onClick={() => setMode("cash")}>
              Kas Murni
            </button>
          </div>
        </div>
      </div>
      <div className="cashflow-layout">
        <article className="cash-chart glass-card">
          <div className="chart-legend">
            <span>
              <i className="real" /> Kas riil
            </span>
            <span>
              <i className="noncash" /> Valuasi non-kas
            </span>
            <span>
              <i className="cost" /> Biaya
            </span>
          </div>
          <div className="axis">
            <span>Rp100k</span>
            <span>Rp50k</span>
            <span>Rp0</span>
            <span>–Rp50k</span>
          </div>
          <div className="bars">
            <div className="bar-item">
              <div className="vertical-bar real-bar" style={{ height: "72%" }}>
                <strong>+{formatRupiah(inorganicCashIncome)}</strong>
              </div>
              <span>Anorganik · 38,81 kg</span>
              <small>Rp2.500/kg · kas riil</small>
            </div>
            <div className={`bar-item noncash-item ${economic ? "" : "muted"}`}>
              <div className="vertical-bar noncash-bar" style={{ height: economic ? "72%" : "2%" }}>
                <strong>{economic ? `+${formatRupiah(compostEconomicValue)}` : "0"}</strong>
              </div>
              <span>Kompos · Tong Kompos</span>
              <small>
                35% × 55,48 kg ={" "}
                {compostOutputKg.toLocaleString("id-ID", {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}{" "}
                kg @ Rp5.000 · non-kas
              </small>
            </div>
            <div className="bar-item cost-item">
              <div className="vertical-bar cost-bar" style={{ height: "37%" }}>
                <strong>–{formatRupiah(operatingCosts)}</strong>
              </div>
              <span>Media & operasional</span>
              <small>
                Rp{formatRupiah(mediaAndSacksCost)} + Rp{formatRupiah(activatorAndTransportCost)}
              </small>
            </div>
          </div>
        </article>
        <aside className="cash-summary">
          <div className="summary-label">
            <Icon name="wallet" />
            <span>{economic ? "SURPLUS EKONOMI BERSIH" : "SURPLUS KAS LIKUID MURNI"}</span>
          </div>
          <strong className="summary-value">
            Rp{formatRupiah(economic ? economicSurplus : cashSurplus)}
          </strong>
          <p>
            {economic
              ? "Menggabungkan arus kas aktual dan manfaat ekonomi yang berhasil diciptakan."
              : "Kas aktual setelah penerimaan anorganik dikurangi biaya operasional."}
          </p>
          <div className="formula">
            <div>
              <span>Kas anorganik</span>
              <strong>+Rp{formatRupiah(inorganicCashIncome)}</strong>
            </div>
            {economic && (
              <div className="formula-noncash">
                <span>
                  Valuasi kompos ·{" "}
                  {compostOutputKg.toLocaleString("id-ID", {
                    minimumFractionDigits: 3,
                    maximumFractionDigits: 3,
                  })}{" "}
                  kg × Rp{formatRupiah(compostPricePerKg)}
                </span>
                <strong>+Rp{formatRupiah(compostEconomicValue)}</strong>
              </div>
            )}
            <div>
              <span>Media & karung</span>
              <strong>–Rp{formatRupiah(mediaAndSacksCost)}</strong>
            </div>
            <div>
              <span>Aktivator EM4 & transport</span>
              <strong>–Rp{formatRupiah(activatorAndTransportCost)}</strong>
            </div>
          </div>
          <div className="cash-insight">
            <Icon name="trend" size={17} />
            <span>
              Setiap Rp1 biaya menghasilkan <strong>Rp2,88 surplus ekonomi bersih</strong>.
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
}

const impacts = [
  {
    value: 100,
    decimals: 0,
    suffix: "%",
    label: "Kepatuhan",
    detail: "9 dari 9 KK berpartisipasi",
    icon: "check" as IconName,
  },
  {
    value: 82,
    decimals: 1,
    suffix: "%",
    label: "Penurunan Residu",
    detail: "1,33 → 0,24 kg / KK · turun 82,0%",
    icon: "trend" as IconName,
  },
  {
    value: 6,
    decimals: 0,
    suffix: " KK",
    label: "Zero Residu",
    detail: "6 dari 9 KK · residu 0,00 kg",
    icon: "target" as IconName,
  },
  {
    value: 85.76,
    decimals: 2,
    suffix: "%",
    label: "Diversi dari TPA",
    detail: "Organik + anorganik",
    icon: "leaf" as IconName,
  },
];

function ImpactSlide({ active }: { active: boolean }) {
  return (
    <section className="slide impact-slide">
      <Eyebrow number="06">IMPACT SNAPSHOT</Eyebrow>
      <div className="section-title-row compact">
        <div>
          <h2>
            Dampak kecil di RT,
            <br />
            <em>hasil besar di sistem.</em>
          </h2>
        </div>
        <p>
          Empat indikator membuktikan perubahan perilaku, kualitas pemilahan, dan reduksi beban TPA.
        </p>
      </div>
      <div className="impact-grid">
        {impacts.map((item, index) => (
          <article className={`impact-card impact-${index + 1}`} key={item.label}>
            <div className="impact-top">
              <span>0{index + 1}</span>
              <Icon name={item.icon} />
            </div>
            <strong className="impact-number">
              <AnimatedNumber
                active={active}
                value={item.value}
                decimals={item.decimals}
                suffix={item.suffix}
              />
            </strong>
            <h3>{item.label}</h3>
            <p>{item.detail}</p>
            <div className="impact-meter">
              <i />
            </div>
          </article>
        ))}
      </div>
      <div className="impact-evidence">
        <p>
          <span>RATA-RATA RESIDU PER KK</span>
          <strong>04 Nov 1,33 → 05 Nov 1,00 → 10 Nov 0,50 → 12 Nov 0,71 → 18 Nov 0,24 kg</strong>
        </p>
        <p>
          <span>ZERO RESIDU · 0,00 KG</span>
          <strong>Bramantyo · Billy · Heny Dea · Cipta Lenggana · Hernawan · Ii</strong>
        </p>
      </div>
      <div className="impact-footer">
        <span>BEFORE</span>
        <div className="impact-arrow">
          <i />
          <Icon name="arrow-right" size={16} />
        </div>
        <strong>94,29 kg teralihkan dari TPA · perilaku terukur, data terpercaya.</strong>
        <div className="impact-arrow">
          <i />
          <Icon name="arrow-right" size={16} />
        </div>
        <span>AFTER</span>
      </div>
    </section>
  );
}

const roadmap = [
  {
    number: "01",
    icon: "scale" as IconName,
    title: "SOP Operasional",
    tag: "RUTIN",
    text: "Pertahankan SOP timbang-serah terima dengan Pak Mugi Gaslah setiap Kamis pukul 09.00 WIB.",
    meta: "Pemilik: Gaslah + RT",
  },
  {
    number: "02",
    icon: "people" as IconName,
    title: "Tong Kompos & Edukasi",
    tag: "RAWAT",
    text: "Rawat Tong Kompos di Taman Ciateul RT 02/RW 03 dan lanjutkan pemilahan sampah dari rumah tangga.",
    meta: "Pemilik: RT + Gaslah",
  },
  {
    number: "03",
    icon: "database" as IconName,
    title: "Template Audit",
    tag: "SCALABLE",
    text: "Lanjutkan pencatatan Bank Sampah dengan template audit Excel, bukti timbang, dan dashboard.",
    meta: "Pemilik: Kader Data",
  },
];

function ClosingSlide() {
  const [qaOpen, setQaOpen] = useState(false);
  return (
    <section className="slide closing-slide">
      <div className="closing-glow" />
      <Eyebrow number="07">SUSTAINABILITY ROADMAP</Eyebrow>
      <div className="closing-heading">
        <div>
          <h2>
            Program selesai.
            <br />
            <em>Sistem terus berjalan.</em>
          </h2>
        </div>
        <p>
          Keberlanjutan dijaga melalui ritme operasi, regenerasi pengetahuan, dan kontrol data yang
          mudah direplikasi.
        </p>
      </div>
      <div className="roadmap-grid">
        {roadmap.map((item) => (
          <article className="roadmap-card glass-card" key={item.number}>
            <div className="roadmap-top">
              <span>{item.number}</span>
              <Icon name={item.icon} />
            </div>
            <Pill>{item.tag}</Pill>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <div className="roadmap-meta">{item.meta}</div>
          </article>
        ))}
      </div>
      <div className="qa-panel">
        <div>
          <span>TERIMA KASIH</span>
          <strong>Siap berdiskusi lebih lanjut.</strong>
        </div>
        <button onClick={() => setQaOpen(!qaOpen)}>
          <span className="examiner-dots">
            <i />
            <i />
            <i />
          </span>
          {qaOpen ? "3 Penguji · Silakan Bertanya" : "Q&A Session"}
          <Icon name="arrow-right" size={19} />
        </button>
      </div>
    </section>
  );
}

export default function App() {
  const total = 8;
  const [current, setCurrent] = useState(() => {
    if (typeof window === "undefined") return 0;
    const slide = Number(new URLSearchParams(window.location.search).get("slide"));
    return Number.isInteger(slide) && slide >= 1 && slide <= total ? slide - 1 : 0;
  });
  const [entrancePhase, setEntrancePhase] = useState<
    "system" | "zoomingToPlanet" | "switchingToEarth" | "focused" | "presentation"
  >(() => {
    if (typeof window === "undefined") return "presentation";
    const params = new URLSearchParams(window.location.search);
    return params.has("slide") || params.has("layer") || params.get("export") === "ppt"
      ? "presentation"
      : "system";
  });
  const [earthHandoffPosition, setEarthHandoffPosition] = useState<
    readonly [number, number, number] | null
  >(null);
  const layer =
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("layer");
  const exportPpt =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("export") === "ppt";

  useEffect(() => {
    document.documentElement.classList.toggle("export-foreground", layer === "foreground");
    document.documentElement.classList.toggle("export-background", layer === "background");
    document.body.classList.toggle("export-foreground", layer === "foreground");
    document.body.classList.toggle("export-background", layer === "background");

    return () => {
      document.documentElement.classList.remove("export-foreground", "export-background");
      document.body.classList.remove("export-foreground", "export-background");
    };
  }, [layer]);

  useEffect(() => {
    if (entrancePhase !== "zoomingToPlanet" || !earthHandoffPosition) return;
    setEntrancePhase("switchingToEarth");
  }, [earthHandoffPosition, entrancePhase]);

  useEffect(() => {
    if (entrancePhase !== "switchingToEarth") return;
    const timeout = window.setTimeout(() => setEntrancePhase("focused"), 720);
    return () => window.clearTimeout(timeout);
  }, [entrancePhase]);

  const goTo = useCallback((index: number) => {
    const safe = Math.max(0, Math.min(total - 1, index));
    setCurrent(safe);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (entrancePhase !== "presentation") return;
      if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") {
        event.preventDefault();
        goTo(current + 1);
      }
      if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        goTo(current - 1);
      }
      if (event.key === "Home") goTo(0);
      if (event.key === "End") goTo(total - 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current, entrancePhase, goTo]);

  const slide = useMemo(() => {
    switch (current) {
      case 0:
        return <CoverSlide goTo={goTo} />;
      case 1:
        return <ProblemSlide active={current === 1} />;
      case 2:
        return <CommunicationSlide active={current === 2} />;
      case 3:
        return <ProjectSlide active={current === 3} />;
      case 4:
        return <AuditSlide active />;
      case 5:
        return <CashflowSlide />;
      case 6:
        return <ImpactSlide active />;
      case 7:
        return <ClosingSlide />;
      default:
        return null;
    }
  }, [current, goTo]);

  const chapters = [
    "Cover",
    "Urgensi",
    "Komunikasi",
    "Proyek",
    "Audit",
    "Ekonomi",
    "Impact",
    "Roadmap",
  ];

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;

    const target = (event.target as HTMLElement).closest<HTMLElement>(
      ".glass-card:not(.identity-card), .impact-card",
    );
    if (target) {
      const bounds = target.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      target.style.setProperty("--tilt-x", `${(0.5 - y) * 4}deg`);
      target.style.setProperty("--tilt-y", `${(x - 0.5) * 5}deg`);
      target.style.setProperty("--glow-x", `${x * 100}%`);
      target.style.setProperty("--glow-y", `${y * 100}%`);
    }
  };

  return (
    <main
      className={`presentation-shell ${entrancePhase !== "presentation" ? "has-entrance" : ""} export-layer-${layer ?? "normal"}`}
      onPointerMove={handlePointerMove}
    >
      {(exportPpt ||
        layer !== null ||
        entrancePhase === "zoomingToPlanet" ||
        entrancePhase === "switchingToEarth" ||
        entrancePhase === "focused" ||
        entrancePhase === "presentation") && (
        <ThreeBackground
          activeSlide={current}
          focusEarth={!exportPpt && layer === null && entrancePhase !== "presentation"}
          earthHandoffPosition={earthHandoffPosition ?? undefined}
          revealEarth={
            !exportPpt &&
            layer === null &&
            (entrancePhase === "switchingToEarth" || entrancePhase === "focused")
          }
          onEarthError={
            entrancePhase === "zoomingToPlanet"
              ? () => {
                  setEntrancePhase("system");
                  setEarthHandoffPosition(null);
                }
              : undefined
          }
        />
      )}
      {!exportPpt &&
        layer === null &&
        (entrancePhase === "system" ||
          entrancePhase === "zoomingToPlanet" ||
          entrancePhase === "switchingToEarth") && (
          <EntranceScene
            phase={
              entrancePhase === "zoomingToPlanet"
                ? "zooming"
                : entrancePhase === "switchingToEarth"
                  ? "switching"
                  : "system"
            }
            onFocusPlanet={(planetReady) => {
              setEarthHandoffPosition(planetReady ? null : [0, 0, 0]);
              setEntrancePhase(planetReady ? "zoomingToPlanet" : "switchingToEarth");
            }}
            onZoomComplete={(position) => {
              setEarthHandoffPosition(position);
            }}
          />
        )}
      {!exportPpt && layer === null && entrancePhase === "focused" && (
        <EarthFocusOverlay onEnterPresentation={() => setEntrancePhase("presentation")} />
      )}
      {entrancePhase === "presentation" && (
        <div
          className={`deck-frame ${exportPpt || layer !== null ? "" : "deck-from-entrance"} export-layer-${layer ?? "normal"}`}
          data-slide-number={current + 1}
        >
          <AmbientBackground />
          <div className="slide-stage" key={current}>
            {slide}
          </div>
          {!exportPpt && (
            <nav className="floating-nav" aria-label="Navigasi slide">
              <div className="nav-signature">
                <Icon name="leaf" size={14} />
                <span>GRADASI</span>
              </div>
              <button
                className="nav-arrow nav-prev"
                aria-label="Slide sebelumnya"
                disabled={current === 0}
                onClick={() => goTo(current - 1)}
              >
                <Icon name="arrow-left" size={18} />
              </button>
              <div className="chapter-nav">
                {chapters.map((chapter, index) => (
                  <button
                    aria-current={index === current ? "page" : undefined}
                    aria-label={`Buka ${chapter}, slide ${index + 1}`}
                    className={index === current ? "active" : ""}
                    key={chapter}
                    onClick={() => goTo(index)}
                  >
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <strong>{chapter}</strong>
                  </button>
                ))}
              </div>
              <span className="slide-count">
                <strong>{String(current + 1).padStart(2, "0")}</strong> /{" "}
                {String(total).padStart(2, "0")}
              </span>
              <button
                className="nav-arrow nav-next"
                aria-label="Slide berikutnya"
                disabled={current === total - 1}
                onClick={() => goTo(current + 1)}
              >
                <Icon name="arrow-right" size={18} />
              </button>
              <i className="nav-progress" style={{ width: `${((current + 1) / total) * 100}%` }} />
            </nav>
          )}
        </div>
      )}
    </main>
  );
}
