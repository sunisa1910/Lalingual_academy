import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import PlanBuilder from "@/components/PlanBuilder";
import { saveLessonPlan } from "../../../actions";

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile("teacher");
  const { data: lesson } = await supabase.from("lessons").select("id, title").eq("id", id).single();
  if (!lesson) notFound();

  return (
    <>
      <p className="crumb"><Link href={`/teacher/lessons/${id}`}>← {lesson.title}</Link></p>
      <div className="page-head">
        <div><h1>วางแผนการสอน</h1><p>เลือกระดับและรูปแบบบทเรียน ระบบจัดช่วงเวลาและแนะนำกิจกรรมให้ แล้วปรับได้ทุกส่วน</p></div>
      </div>
      <PlanBuilder title={lesson.title} onSave={saveLessonPlan.bind(null, id)} />
    </>
  );
}
