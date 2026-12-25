const BASE_URL = 'https://classroom.googleapis.com/v1';

export class ClassroomApiError extends Error {
  status: number;
  isUnauthorized: boolean;
  isForbidden: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ClassroomApiError';
    this.status = status;
    this.isUnauthorized = status === 401;
    this.isForbidden = status === 403;
  }
}

export interface ClassroomDate {
  year: number;
  month: number;
  day: number;
}

export interface ClassroomTimeOfDay {
  hours?: number;
  minutes?: number;
  seconds?: number;
  nanos?: number;
}

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  descriptionHeading?: string;
  description?: string;
  room?: string;
  ownerId?: string;
  courseState?: string;
  enrollmentCode?: string;
  alternateLink?: string;
  teacherFolder?: { id?: string; title?: string; alternateLink?: string };
}

export interface ClassroomMaterialLink {
  url: string;
  title?: string;
  thumbnailUrl?: string;
}

export interface ClassroomDriveFile {
  driveFile?: {
    id?: string;
    title?: string;
    alternateLink?: string;
    thumbnailUrl?: string;
  };
}

export interface ClassroomYoutubeVideo {
  id?: string;
  title?: string;
  alternateLink?: string;
  thumbnailUrl?: string;
}

export interface ClassroomForm {
  formUrl?: string;
  responseUrl?: string;
  title?: string;
  thumbnailUrl?: string;
}

export interface ClassroomMaterial {
  driveFile?: ClassroomDriveFile;
  youtubeVideo?: ClassroomYoutubeVideo;
  link?: ClassroomMaterialLink;
  form?: ClassroomForm;
}

export interface ClassroomCourseWork {
  courseId: string;
  id: string;
  title: string;
  description?: string;
  materials?: ClassroomMaterial[];
  state?: string;
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
  dueDate?: ClassroomDate;
  dueTime?: ClassroomTimeOfDay;
  maxPoints?: number;
  workType?: string;
  topicId?: string;
}

export interface ClassroomAnnouncement {
  courseId: string;
  id: string;
  text: string;
  materials?: ClassroomMaterial[];
  state?: string;
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
  creatorUserId?: string;
}

export interface ClassroomCourseWorkMaterial {
  courseId: string;
  id: string;
  title: string;
  description?: string;
  materials?: ClassroomMaterial[];
  state?: string;
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
  topicId?: string;
}

export interface ClassroomTopic {
  courseId: string;
  topicId: string;
  name: string;
  updateTime?: string;
}

export interface ClassroomUserProfile {
  id: string;
  name?: {
    givenName?: string;
    familyName?: string;
    fullName?: string;
  };
  emailAddress?: string;
  photoUrl?: string;
}

export interface ClassroomStudent {
  courseId: string;
  userId: string;
  profile: ClassroomUserProfile;
}

export interface ClassroomTeacher {
  courseId: string;
  userId: string;
  profile: ClassroomUserProfile;
}

export interface ClassroomSubmission {
  courseId: string;
  courseWorkId: string;
  id: string;
  userId: string;
  state: string;
  assignedGrade?: number;
  draftGrade?: number;
  late?: boolean;
  updateTime?: string;
  alternateLink?: string;
}

async function classroomFetch<T>(
  accessToken: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const apiMessage =
      body &&
      typeof body === 'object' &&
      'error' in body &&
      body.error &&
      typeof body.error === 'object' &&
      'message' in body.error
        ? String((body.error as { message?: unknown }).message)
        : `Google Classroom request failed (HTTP ${res.status}).`;
    throw new ClassroomApiError(apiMessage, res.status);
  }

  return body as T;
}

export async function listCourses(
  accessToken: string,
): Promise<ClassroomCourse[]> {
  const data = await classroomFetch<{ courses?: ClassroomCourse[] }>(
    accessToken,
    '/courses?courseStates=ACTIVE&courseStates=PROVISIONED&pageSize=30',
  );
  return data.courses || [];
}

export async function listCourseWork(
  accessToken: string,
  courseId: string,
): Promise<ClassroomCourseWork[]> {
  const data = await classroomFetch<{ courseWork?: ClassroomCourseWork[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork?orderBy=dueDate%20desc&pageSize=50`,
  );
  return data.courseWork || [];
}

export async function listAnnouncements(
  accessToken: string,
  courseId: string,
): Promise<ClassroomAnnouncement[]> {
  const data = await classroomFetch<{
    announcements?: ClassroomAnnouncement[];
  }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/announcements?orderBy=updateTime%20desc&pageSize=30`,
  );
  return data.announcements || [];
}

export async function listCourseWorkMaterials(
  accessToken: string,
  courseId: string,
): Promise<ClassroomCourseWorkMaterial[]> {
  const data = await classroomFetch<{
    courseWorkMaterial?: ClassroomCourseWorkMaterial[];
  }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWorkMaterials?orderBy=updateTime%20desc&pageSize=30`,
  );
  return data.courseWorkMaterial || [];
}

export async function listTopics(
  accessToken: string,
  courseId: string,
): Promise<ClassroomTopic[]> {
  const data = await classroomFetch<{ topic?: ClassroomTopic[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/topics?pageSize=50`,
  );
  return data.topic || [];
}

export async function listStudents(
  accessToken: string,
  courseId: string,
): Promise<ClassroomStudent[]> {
  const data = await classroomFetch<{ students?: ClassroomStudent[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/students?pageSize=50`,
  );
  return data.students || [];
}

export async function listTeachers(
  accessToken: string,
  courseId: string,
): Promise<ClassroomTeacher[]> {
  const data = await classroomFetch<{ teachers?: ClassroomTeacher[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/teachers?pageSize=30`,
  );
  return data.teachers || [];
}

export async function listMySubmissions(
  accessToken: string,
  courseId: string,
  courseWorkId = '-',
): Promise<ClassroomSubmission[]> {
  const data = await classroomFetch<{
    studentSubmissions?: ClassroomSubmission[];
  }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions?userId=me&pageSize=50`,
  );
  return data.studentSubmissions || [];
}

export async function createAnnouncement(
  accessToken: string,
  courseId: string,
  payload: { text: string; state?: 'PUBLISHED' | 'DRAFT' },
): Promise<ClassroomAnnouncement> {
  return classroomFetch<ClassroomAnnouncement>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/announcements`,
    {
      method: 'POST',
      body: JSON.stringify({
        text: payload.text.trim(),
        state: payload.state || 'PUBLISHED',
      }),
    },
  );
}

export async function deleteAnnouncement(
  accessToken: string,
  courseId: string,
  announcementId: string,
): Promise<void> {
  await classroomFetch<void>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/announcements/${encodeURIComponent(announcementId)}`,
    { method: 'DELETE' },
  );
}

export async function createCourseWork(
  accessToken: string,
  courseId: string,
  payload: {
    title: string;
    description?: string;
    maxPoints?: number;
    topicId?: string;
    dueDate?: ClassroomDate;
    dueTime?: ClassroomTimeOfDay;
  },
): Promise<ClassroomCourseWork> {
  const body: Record<string, unknown> = {
    title: payload.title.trim(),
    workType: 'ASSIGNMENT',
    state: 'PUBLISHED',
  };
  if (payload.description?.trim()) body.description = payload.description.trim();
  if (typeof payload.maxPoints === 'number' && Number.isFinite(payload.maxPoints)) {
    body.maxPoints = payload.maxPoints;
  }
  if (payload.topicId) body.topicId = payload.topicId;
  if (payload.dueDate) {
    body.dueDate = payload.dueDate;
    body.dueTime = payload.dueTime || { hours: 23, minutes: 59 };
  }

  return classroomFetch<ClassroomCourseWork>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  );
}

export async function deleteCourseWork(
  accessToken: string,
  courseId: string,
  courseWorkId: string,
): Promise<void> {
  await classroomFetch<void>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}`,
    { method: 'DELETE' },
  );
}

export async function createCourseWorkMaterial(
  accessToken: string,
  courseId: string,
  payload: {
    title: string;
    description?: string;
    topicId?: string;
  },
): Promise<ClassroomCourseWorkMaterial> {
  const body: Record<string, unknown> = {
    title: payload.title.trim(),
    state: 'PUBLISHED',
  };
  if (payload.description?.trim()) body.description = payload.description.trim();
  if (payload.topicId) body.topicId = payload.topicId;

  return classroomFetch<ClassroomCourseWorkMaterial>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWorkMaterials`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  );
}

export async function deleteCourseWorkMaterial(
  accessToken: string,
  courseId: string,
  materialId: string,
): Promise<void> {
  await classroomFetch<void>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWorkMaterials/${encodeURIComponent(materialId)}`,
    { method: 'DELETE' },
  );
}

export async function createTopic(
  accessToken: string,
  courseId: string,
  name: string,
): Promise<ClassroomTopic> {
  return classroomFetch<ClassroomTopic>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/topics`,
    {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() }),
    },
  );
}

export async function deleteTopic(
  accessToken: string,
  courseId: string,
  topicId: string,
): Promise<void> {
  await classroomFetch<void>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/topics/${encodeURIComponent(topicId)}`,
    { method: 'DELETE' },
  );
}
