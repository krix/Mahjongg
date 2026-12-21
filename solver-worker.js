/* Runs the solvability check off the main thread, so the board never stutters. */
importScripts('rules.js');
onmessage = ({ data: { id, layout, faces, present, ms } }) => {
  const link = Rules.links(Rules.LAYOUTS[layout].tiles);
  postMessage({ id, ...Rules.solve(link, faces, present, ms) });
};
