import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { baht } from "@/lib/labels";
import SlotPicker from "@/components/SlotPicker";
import ActionButton from "@/components/ActionButton";
import { enrollFree } from "../../actions";
import { startOrder } from "../../orders/actions";

export const dynamic = "force-dynamic";

/** Step 1 of buying: choose class times. Payment happens on /student/orders/<id>. */
export default async function Checkout({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile("student");
  const now = new Date();
  const [{ data: course }, { data: enr }, { data: order }, { data: board }, { count }] = await Promise.all([
    supabase.from("courses").select("id, title, price_thb, is_published, format, minutes_per_lesson").eq("id", id).maybeSingle(),
    supabase.from("enrollments").select("status, class_credits").match({ course_id: id, student_id: profile.id }).maybeSingle(),
    supabase.from("orders").select("id").match({ course_id: id, student_id: profile.id }).in("status", ["awaiting", "review"])
      .gt("hold_until", now.toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.rpc("slot_board", { from_ts: now.toISOString(), to_ts: new Date(+now + 84 * 86400_000).toISOString() }),
    supabase.rpc("course_syllabus", { course: id }, { count: "exact", head: true }),
  ]);
  if (!course?.is_published) notFound();
  if (enr?.status === "active" && (enr.class_credits === null || course.price_thb === 0)) redirect(`/student/courses/${id}`);
  if (order) redirect(`/student/orders/${order.id}`);

  const live = ["one_to_one", "hybrid"].includes(course.format);
  type B = { id: string; starts_at: string; ends_at: string; state: string; course_id: string | null };
  const slots = ((board ?? []) as B[]).filter((s) => s.state === "open" && (!s.course_id || s.course_id === id)
    && +new Date(s.ends_at) - +new Date(s.starts_at) >= course.minutes_per_lesson * 60_000)
    .map(({ id, starts_at, ends_at }) => ({ id, starts_at, ends_at }));

  return (
    <>
      <p className="crumb"><Link href={`/courses/${id}`}>← {course.title}</Link></p>
      {course.price_thb === 0 ? (
        <section className="card" style={{ maxWidth: 560 }}>
          <h2>คอร์สนี้เรียนฟรี</h2>
          <ActionButton className="btn btn-pink" action={enrollFree.bind(null, id)}>ลงทะเบียนเรียนฟรี</ActionButton>
        </section>
      ) : (
        <section className="card stack" style={{ maxWidth: 720 }}>
          <h1>{live ? "เลือกเวลาเรียน" : "ยืนยันคอร์ส"}</h1>
          <p className="muted">{course.title} · {baht(course.price_thb)}{live ? ` · ${count ?? 0} คาบ คาบละ ${course.minutes_per_lesson} นาที · เวลาไทย` : ""}</p>
          {live ? <SlotPicker courseId={id} slots={slots} max={count ?? 0} price={baht(course.price_thb)} />
            : <><p>คอร์สนี้เรียนตามตารางที่ครูกำหนดในคอร์ส ไม่ต้องเลือกเวลาเอง</p><ActionButton className="btn btn-pink" action={startOrder.bind(null, id, [])}>ไปชำระเงิน {baht(course.price_thb)}</ActionButton></>}
        </section>
      )}
    </>
  );
}
