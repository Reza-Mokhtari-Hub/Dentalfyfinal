import heroAcademyImg from "../assets/images/hero_dental_academy_1796226459699.jpg";
import courseRestorativeImg from "../assets/images/course_restorative_lab_1796226459870.jpg";
import courseEndodonticsImg from "../assets/images/course_endodontics_scope_1796226460273.jpg";
import authorDefaultImg from "../assets/images/clinic_author_avatar_1796226461046.jpg";
import { sanitizeClientUrl } from "./safety";

export const LOCAL_CLINICAL_MEDIA = {
  heroAcademy: heroAcademyImg,
  courseRestorative: courseRestorativeImg,
  courseEndodontics: courseEndodonticsImg,
  authorDefault: authorDefaultImg,
};

export function resolveClinicalImage(url?: string | null, fallback: string = LOCAL_CLINICAL_MEDIA.heroAcademy): string {
  const safe = sanitizeClientUrl(url || "", { allowDataImage: true });
  if (!safe) return fallback;
  if (safe.includes("unsplash.com") || safe.includes("pravatar.cc")) {
    return fallback;
  }
  if (safe === "/images/hero-academy.jpg") return LOCAL_CLINICAL_MEDIA.heroAcademy;
  if (safe === "/images/course-restorative.jpg") return LOCAL_CLINICAL_MEDIA.courseRestorative;
  if (safe === "/images/course-endodontics.jpg") return LOCAL_CLINICAL_MEDIA.courseEndodontics;
  if (safe === "/images/author-default.jpg") return LOCAL_CLINICAL_MEDIA.authorDefault;
  return safe;
}

export function resolveAuthorAvatar(url?: string | null): string {
  return resolveClinicalImage(url, LOCAL_CLINICAL_MEDIA.authorDefault);
}

export function resolveCourseThumbnail(courseTitle?: string, url?: string | null): string {
  const title = (courseTitle || "").toLowerCase();
  const defaultByTitle =
    title.includes("اندو") || title.includes("پریو") || title.includes("رادیو") || title.includes("ریشه")
      ? LOCAL_CLINICAL_MEDIA.courseEndodontics
      : title.includes("ترمیمی") || title.includes("پروتز") || title.includes("کودکان") || title.includes("زیبایی")
      ? LOCAL_CLINICAL_MEDIA.courseRestorative
      : LOCAL_CLINICAL_MEDIA.heroAcademy;
  return resolveClinicalImage(url, defaultByTitle);
}
