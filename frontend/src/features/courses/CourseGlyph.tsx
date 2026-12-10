import { courseGlyph, courseTint } from './presentation'

type CourseGlyphProps = { name: string; color: string; size?: 'md' | 'lg' }

/** The course's tile: its initials on a tint of its color. Decorative, so hidden from screen readers. */
export function CourseGlyph({ name, color, size = 'md' }: CourseGlyphProps) {
  const glyph = courseGlyph(name)
  const box = size === 'lg' ? 'size-14 rounded-[18px] text-lg' : 'size-11 rounded-[14px] text-sm'
  return (
    <span
      aria-hidden="true"
      style={courseTint(color)}
      className={`flex shrink-0 items-center justify-center font-extrabold ${box} ${glyph.length > 2 ? 'text-xs' : ''}`}
    >
      {glyph}
    </span>
  )
}
