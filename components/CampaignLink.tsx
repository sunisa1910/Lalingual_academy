"use client";
import { useState } from "react";
import ShareLink from "@/components/ShareLink";

/** Builds a trackable link: name the campaign, pick the page and channel, copy. */
export default function CampaignLink({ courses }: { courses: { id: string; title: string }[] }) {
  const [name, setName] = useState("");
  const [source, setSource] = useState("facebook");
  const [page, setPage] = useState("/test");
  const path = `${page}?${new URLSearchParams({ utm_source: source, utm_campaign: name.trim() })}`;
  return (
    <div className="stack">
      <label>ชื่อแคมเปญ<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="เช่น ielts-jan" /></label>
      <div className="filters">
        <label>ช่องทาง
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            {["facebook", "instagram", "tiktok", "line", "youtube", "google"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>พาไปหน้า
          <select value={page} onChange={(e) => setPage(e.target.value)}>
            <option value="/test">วัดระดับฟรี</option><option value="/courses">คอร์สทั้งหมด</option><option value="/">หน้าแรก</option>
            {courses.map((c) => <option key={c.id} value={`/courses/${c.id}`}>{c.title}</option>)}
          </select>
        </label>
      </div>
      {name.trim() ? <ShareLink compact path={path} message="lalingual Academy" /> : <p className="small muted">ใส่ชื่อแคมเปญแล้วลิงก์จะขึ้นตรงนี้</p>}
    </div>
  );
}
