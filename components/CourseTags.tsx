import { ageRange, format, levelRange, skill, track } from "@/lib/course-catalog";

export type Tagged = {
  track?: string | null; age_min?: number | null; age_max?: number | null;
  level_from?: string | null; level_to?: string | null; level?: string | null;
  skills?: string[] | null; format?: string | null;
};

/** Small badges: goal track, age, level, focus skills, format. */
export default function CourseTags({ c, showSkills = true }: { c: Tagged; showSkills?: boolean }) {
  const lv = levelRange(c.level_from, c.level_to) || c.level || "ทุกระดับ";
  return (
    <div className="tags">
      {track(c.track) && <span className="badge b-track">{track(c.track)!.th}</span>}
      <span className="badge">{ageRange(c.age_min, c.age_max)}</span>
      <span className="badge b-level">{lv}</span>
      {format(c.format) && <span className="badge">{format(c.format)!.th}</span>}
      {showSkills && c.skills?.map((k) => skill(k) && <span key={k} className="badge b-skill">{skill(k)!.label}</span>)}
    </div>
  );
}
