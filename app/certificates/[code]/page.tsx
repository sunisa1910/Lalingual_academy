import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

/** Public, printable certificate. Anyone with the code can verify it is real. */
export default async function Certificate({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("verify_certificate", { cert_code: code });
  const c = (data as { code: string; student_name: string; course_title: string; level: string; issued_on: string }[] | null)?.[0];
  if (!c) notFound();
  const date = new Date(c.issued_on).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="cert-wrap">
      <div className="row no-print" style={{ marginBottom: 16, justifyContent: "center" }}>
        <PrintButton />
        <Link className="btn btn-line" href="/dashboard">กลับแดชบอร์ด</Link>
      </div>
      <article className="cert">
        <img src="/images/logo.png" alt="lalingual Academy" />
        <p className="k">Certificate of Completion</p>
        <h1>This certifies that</h1>
        <p className="name">{c.student_name}</p>
        <p>has successfully completed the course</p>
        <h2>{c.course_title}{c.level ? ` · ${c.level}` : ""}</h2>
        <div className="cert-foot">
          <span>Issued {date}<br />Kru Lin · Lead English Teacher</span>
          <span style={{ textAlign: "right" }}>Certificate ID {c.code}<br />Verify at lalingualacademy.com/certificates/{c.code}</span>
        </div>
      </article>
    </div>
  );
}
