import { renderToStaticMarkup } from "react-dom/server";
import Pagination from "./src/components/admin/Pagination";

function show(page: number, total: number) {
  const html = renderToStaticMarkup(
    <Pagination page={page} totalPages={total} onChange={() => {}} />
  );
  const items = [...html.matchAll(/<button([^>]*)>([^<]*)<\/button>/g)].map((m) => {
    const dis = /disabled/.test(m[1]) ? "(x)" : "";
    const cur = /is-current/.test(m[1]) ? "*" : "";
    return `${cur}${m[2]}${dis}`;
  });
  console.log(`p${page}/${total}:`, items.join(" | "));
}
show(1, 90);
show(10, 90);
show(11, 90);
show(15, 90);
show(90, 90);
show(85, 90);
show(1, 5);
show(1, 1);
