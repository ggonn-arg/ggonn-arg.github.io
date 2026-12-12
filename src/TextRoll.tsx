export function TextRoll({ text }: { text: string }) {
  return (
    <span className="text-roll">
      <span className="text-roll-track">
        <span>{text}</span>
        <span aria-hidden="true">{text}</span>
      </span>
    </span>
  )
}
