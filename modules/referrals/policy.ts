type Decision = 'accepted' | 'declined' | 'withdrawn'
type RequestRow = {sender:string, recipient:string, status:'pending' | Decision}

// Bind the actor from server identity. Update only WHERE status='pending'.
export function mayDecide(actor:string, row:RequestRow, decision:Decision) {
  if (row.status !== 'pending') return false
  if (decision === 'withdrawn') return actor === row.sender
  return (decision === 'accepted' || decision === 'declined') && actor === row.recipient
}
