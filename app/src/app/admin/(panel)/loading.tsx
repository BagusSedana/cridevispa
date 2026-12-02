/** Shown instantly while the next admin page loads, so menu clicks feel immediate. */
export default function Loading() {
  return (
    <div className="adm-skel" aria-busy="true" aria-label="Memuat">
      <div /><div /><div /><div />
    </div>
  )
}
