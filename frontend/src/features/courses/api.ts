import { apiRequest } from '../../lib/api'

export type CourseStatus = 'QUEUED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED'

export type Course = {
  id: string
  name: string
  institution: string | null
  link: string | null
  color: string
  status: CourseStatus
  targetDate: string | null
  createdAt: string
  updatedAt: string
  lessonCount: number
  completedLessonCount: number
  progress: number
}

export type CourseInput = {
  name: string
  institution?: string | null
  link?: string | null
  color?: string | null
  targetDate?: string | null
  status?: CourseStatus
}

export type Lesson = {
  id: string
  title: string
  position: number
  completed: boolean
  completedAt: string | null
  /** RF08: what the user thought or learned, or null. */
  note: string | null
  noteUpdatedAt: string | null
}

export type LessonPreview = { titles: string[]; skippedLines: number }

export const coursesApi = {
  list: () => apiRequest<Course[]>('/courses'),
  get: (id: string) => apiRequest<Course>(`/courses/${id}`),
  create: (input: CourseInput) => apiRequest<Course>('/courses', { method: 'POST', body: input }),
  update: (id: string, input: Omit<CourseInput, 'status'>) => apiRequest<Course>(`/courses/${id}`, { method: 'PUT', body: input }),
  changeStatus: (id: string, status: CourseStatus) =>
    apiRequest<Course>(`/courses/${id}/status`, { method: 'PATCH', body: { status } }),
  remove: (id: string) => apiRequest<void>(`/courses/${id}`, { method: 'DELETE' }),
}

export const lessonsApi = {
  list: (courseId: string) => apiRequest<Lesson[]>(`/courses/${courseId}/lessons`),
  preview: (courseId: string, text: string) =>
    apiRequest<LessonPreview>(`/courses/${courseId}/lessons/preview`, { method: 'POST', body: { text } }),
  import: (courseId: string, titles: string[]) =>
    apiRequest<Lesson[]>(`/courses/${courseId}/lessons/import`, { method: 'POST', body: { titles } }),
  complete: (courseId: string, lessonId: string) =>
    apiRequest<Lesson>(`/courses/${courseId}/lessons/${lessonId}/completion`, { method: 'PUT' }),
  reopen: (courseId: string, lessonId: string) =>
    apiRequest<Lesson>(`/courses/${courseId}/lessons/${lessonId}/completion`, { method: 'DELETE' }),
  writeNote: (courseId: string, lessonId: string, text: string) =>
    apiRequest<Lesson>(`/courses/${courseId}/lessons/${lessonId}/note`, { method: 'PUT', body: { text } }),
}

/** React Query cache keys, in one place so invalidations match the queries. */
export const courseKeys = {
  all: ['courses'] as const,
  detail: (id: string) => ['courses', id] as const,
  lessons: (id: string) => ['courses', id, 'lessons'] as const,
}
