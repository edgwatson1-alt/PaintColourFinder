// "Show more colours (240 more)", when a paged list (see usePaged) has more to show.
export function ShowMore({ total, paged }) {
  if (total <= paged.limit) return null
  return <button className="show-more" onClick={paged.showMore}>Show more colours ({total - paged.limit} more)</button>
}
