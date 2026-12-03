import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import PdfAnnotator from "@/components/PdfAnnotator";

export default async function Annotate({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile("teacher");
  const { data: file } = await supabase
    .from("lesson_files").select("id, name, storage_path, lesson_id, annotated_from, lessons(course_id, title)").eq("id", id).single();
  if (!file) notFound();
  const { data: signed } = await supabase.storage.from("course-files").createSignedUrl(file.storage_path, 3600);
  if (!signed) notFound();
  const lesson = file.lessons as unknown as { course_id: string; title: string };

  return (
    <>
      <p className="crumb"><Link href={`/teacher/lessons/${file.lesson_id}`}>← {lesson.title}</Link></p>
      <div className="page-head">
        <div>
          <h1>{file.name}</h1>
          <p>{file.annotated_from ? "บันทึกทับฉบับนี้" : "บันทึกเป็นไฟล์ใหม่ \"(เขียนแล้ว)\" ไฟล์ต้นฉบับยังอยู่"} · บน iPad ใช้ Apple Pencil เขียน ใช้นิ้วเลื่อนหน้า</p>
        </div>
      </div>
      <PdfAnnotator
        fileId={file.id} url={signed.signedUrl} name={file.name} lessonId={file.lesson_id}
        courseId={lesson.course_id} storagePath={file.storage_path}
        isAnnotatedCopy={!!file.annotated_from} originalId={file.annotated_from}
      />
    </>
  );
}
