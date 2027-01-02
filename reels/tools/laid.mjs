// A career set-shot stage (Gates, a drill) lays its next set shot once a shot rests. laidAt(poss, movs) is the first frame where,
// with nothing moving, a ball comes back on or jumps more than 15 cm from the frame before (-1 if none): the shot's own final
// layout is the frame before it. poss[k] = {id: [x, y] | null}, movs[k] = anything moving on frame k.
export const laidAt = (poss, movs) => poss.findIndex((q, k) => k > 0 && !movs[k] && Object.keys(q).some((id) => {
  const a = poss[k - 1][id], b = q[id];
  return b && (!a || Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.15);
}));
